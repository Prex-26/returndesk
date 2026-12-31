/**
 * Data access layer — all Prisma queries live here.
 * No business-rule assertions; that is the service layer's job.
 */
import { prisma } from '@/lib/db'
import { type Prisma, type ReturnStatus, type Resolution } from '@/generated/prisma/client'
import { type CreateRequestInput, type UpdateRequestInput, type ListRequestsQuery } from '@/lib/validation'
import { generateToken } from '@/lib/reference'
import { DuplicateRequestError, isPrismaUniqueError } from '@/lib/errors'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RequestWithNotes = Prisma.ReturnRequestGetPayload<{
  include: { notes: true }
}>

export type RequestSummary = Prisma.ReturnRequestGetPayload<{
  include: { notes: false }
}>

export type PaginationMeta = {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

// ---------------------------------------------------------------------------
// Serialisation
// ---------------------------------------------------------------------------
// Prisma's Decimal type does not JSON-serialise to a plain number.
// All query results are normalised here before being returned to callers.

function serializeRequest(req: RequestSummary) {
  return {
    ...req,
    refundAmount: req.refundAmount !== null ? Number(req.refundAmount) : null,
  }
}

function serializeWithNotes(req: RequestWithNotes) {
  return { ...serializeRequest(req), notes: req.notes }
}

// ---------------------------------------------------------------------------
// Status counts for dashboard tabs
// ---------------------------------------------------------------------------

export async function getStatusCounts() {
  // Single groupBy — total is derived from the sum, no extra count(*) needed.
  const groups = await prisma.returnRequest.groupBy({
    by: ['status'],
    where: { deletedAt: null },
    _count: { id: true },
  })
  const countMap = new Map(groups.map(g => [g.status as string, g._count.id]))
  const total = groups.reduce((sum, g) => sum + g._count.id, 0)
  const ALL_STATUSES = ['OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED'] as const
  return {
    total,
    byStatus: ALL_STATUSES.map(s => ({ status: s, count: countMap.get(s) ?? 0 })),
  }
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/** Returns the full request with notes, or null if not found / soft-deleted. */
export async function findById(id: string) {
  const req = await prisma.returnRequest.findFirst({
    where: { id, deletedAt: null },
    include: { notes: { orderBy: { createdAt: 'asc' } } },
  })
  return req ? serializeWithNotes(req) : null
}

/** Paginated list with optional search, status/reason filters, and sorting.
 *  All filtering and ordering is executed in PostgreSQL. */
export async function listRequests(query: ListRequestsQuery) {
  const { q, status, reason, sortBy, sortOrder, page, pageSize, createdFrom, createdTo } = query

  // Build optional createdAt filter — used by analytics drill-through links
  const createdAtFilter: Prisma.DateTimeFilter = {}
  if (createdFrom) createdAtFilter.gte = new Date(createdFrom + 'T00:00:00.000Z')
  if (createdTo) createdAtFilter.lte = new Date(createdTo + 'T23:59:59.999Z')

  const where: Prisma.ReturnRequestWhereInput = {
    deletedAt: null,
    ...(status && { status }),
    ...(reason && { reason }),
    ...(Object.keys(createdAtFilter).length > 0 && { createdAt: createdAtFilter }),
    ...(q && {
      OR: [
        { customerName: { contains: q, mode: 'insensitive' } },
        { customerEmail: { contains: q, mode: 'insensitive' } },
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { reference: { contains: q, mode: 'insensitive' } },
      ],
    }),
  }

  const orderBy = { [sortBy]: sortOrder } as Prisma.ReturnRequestOrderByWithRelationInput

  const [requests, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.returnRequest.count({ where }),
  ])

  return {
    data: requests.map(serializeRequest),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    } satisfies PaginationMeta,
  }
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createRequest(input: CreateRequestInput) {
  // Try to INSERT directly — no pre-check round-trip needed.
  // On P2002 we distinguish which constraint fired:
  //   "ReturnRequest_reference_key" → reference collision (astronomically rare) → retry
  //   "ReturnRequest_live_order_item_key" → duplicate live request → surface to caller
  for (let attempt = 0; attempt < 10; attempt++) {
    const reference = generateToken()
    try {
      const created = await prisma.returnRequest.create({
        data: {
          reference,
          customerName: input.customerName,
          customerEmail: input.customerEmail ?? null,
          customerPhone: input.customerPhone ?? null,
          orderNumber: input.orderNumber,
          orderItemId: input.orderItemId,
          itemName: input.itemName,
          quantity: input.quantity,
          reason: input.reason,
          issueDescription: input.issueDescription ?? null,
        },
        include: { notes: true },
      })
      return serializeWithNotes(created)
    } catch (e) {
      if (isPrismaUniqueError(e)) {
        const target = String((e as { meta?: { target?: unknown } }).meta?.target ?? '')
        if (target.includes('reference')) continue   // reference clash → retry with new token
        throw new DuplicateRequestError()             // live-request clash → caller returns 409
      }
      throw e
    }
  }
  throw new Error('Failed to generate a unique reference after 10 attempts.')
}

// ---------------------------------------------------------------------------
// Edit
// ---------------------------------------------------------------------------

/** Updates only the fields present in input. Caller must assert editability first. */
export async function updateRequest(id: string, input: UpdateRequestInput) {
  const data: Prisma.ReturnRequestUpdateInput = {}
  if (input.customerName !== undefined) data.customerName = input.customerName
  if ('customerEmail' in input) data.customerEmail = input.customerEmail ?? null
  if ('customerPhone' in input) data.customerPhone = input.customerPhone ?? null
  if (input.orderNumber !== undefined) data.orderNumber = input.orderNumber
  if (input.orderItemId !== undefined) data.orderItemId = input.orderItemId
  if (input.itemName !== undefined) data.itemName = input.itemName
  if (input.quantity !== undefined) data.quantity = input.quantity
  if (input.reason !== undefined) data.reason = input.reason
  if ('issueDescription' in input) data.issueDescription = input.issueDescription ?? null

  const updated = await prisma.returnRequest.update({
    where: { id },
    data,
    include: { notes: { orderBy: { createdAt: 'asc' } } },
  })
  return serializeWithNotes(updated)
}

// ---------------------------------------------------------------------------
// Status transition
// ---------------------------------------------------------------------------

/**
 * Atomically transitions a request to a new status only if its current status
 * matches currentStatus. Returns the updated request, or null if the update
 * did not apply (concurrent modification or record missing).
 */
export async function transitionStatus(
  id: string,
  currentStatus: ReturnStatus,
  newStatus: ReturnStatus,
  resolution?: Resolution,
  refundAmount?: number,
) {
  const data: Prisma.ReturnRequestUpdateInput = { status: newStatus }
  if (newStatus === 'APPROVED') {
    data.resolution = resolution
    data.refundAmount = refundAmount != null ? refundAmount : null
  }

  // Using updateMany with the current status as a guard prevents a race where
  // two concurrent transitions both read the same state but only one should win.
  const result = await prisma.returnRequest.updateMany({
    where: { id, status: currentStatus, deletedAt: null },
    data,
  })

  if (result.count === 0) return null
  return findById(id)
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export async function addNote(returnRequestId: string, content: string, statusAtCreation: ReturnStatus) {
  return prisma.note.create({
    data: { returnRequestId, content, statusAtCreation },
  })
}

// ---------------------------------------------------------------------------
// Soft deletion
// ---------------------------------------------------------------------------

export async function softDeleteRequest(id: string) {
  await prisma.returnRequest.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}
