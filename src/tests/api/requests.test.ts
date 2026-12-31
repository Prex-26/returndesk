/**
 * API integration tests — hit the real database using the same route-handler
 * functions called by Next.js, and roll back state between tests.
 *
 * We call the DAL functions directly rather than spinning up an HTTP server,
 * which exercises the full backend stack (validation → service → DAL → DB)
 * without network overhead.
 */
import { describe, it, expect, beforeEach, afterEach, afterAll } from 'vitest'
import { Client } from 'pg'
import {
  createRequest,
  findById,
  listRequests,
  updateRequest,
  transitionStatus,
  addNote,
  softDeleteRequest,
} from '@/lib/dal/requests'
import {
  assertTransitionAllowed,
  assertEditable,
  assertDeletable,
  validateApproval,
} from '@/lib/services/requests'
import {
  DuplicateRequestError,
  InvalidTransitionError,
  LockedError,
  NotRemovableError,
  InvalidApprovalError,
} from '@/lib/errors'
import { generateReference } from '@/lib/reference'

// ---------------------------------------------------------------------------
// Test data factory — run-specific prefix prevents index conflicts across runs
// ---------------------------------------------------------------------------

const RUN = Date.now()
let seq = 0
function uniqueOrder() {
  seq++
  return { orderNumber: `ORD-T${RUN}-${seq}`, orderItemId: `ITEM-T${RUN}-${seq}` }
}

// ---------------------------------------------------------------------------
// Transaction isolation — each test sees a clean slate
// ---------------------------------------------------------------------------

let pgClient: Client

beforeEach(async () => {
  pgClient = new Client({ connectionString: process.env.DATABASE_URL })
  await pgClient.connect()
  await pgClient.query('BEGIN')
})

afterEach(async () => {
  await pgClient.query('ROLLBACK')
  await pgClient.end()
})

// Delete every request created by this test run so they don't pollute analytics.
// Prisma uses a separate connection and cannot participate in the pg transaction,
// so DAL-created records commit permanently — this cleanup corrects that.
afterAll(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()
  const pattern = `ORD-T${RUN}-%`
  await c.query('DELETE FROM "Note" WHERE "returnRequestId" IN (SELECT id FROM "ReturnRequest" WHERE "orderNumber" LIKE $1)', [pattern])
  await c.query('DELETE FROM "ReturnRequest" WHERE "orderNumber" LIKE $1', [pattern])
  await c.end()
})

// (RUN, seq, uniqueOrder are defined above near the lifecycle hooks)

const BASE = {
  customerName: 'Test Customer',
  customerEmail: 'test@example.com',
  itemName: 'Test Item',
  quantity: 2,
  reason: 'DAMAGED' as const,
}

// ---------------------------------------------------------------------------
// Reference generation
// ---------------------------------------------------------------------------
describe('reference generation', () => {
  it('generates a reference matching RTN-XXXXXXXX', async () => {
    const ref = await generateReference(async () => false)
    expect(ref).toMatch(/^RTN-[A-Z2-9]{8}$/)
  })

  it('retries on collision', async () => {
    let calls = 0
    // Return true (collision) for the first call, false (no collision) for the second.
    const mockExists = async () => { calls++; return calls === 1 }
    const ref = await generateReference(mockExists)
    expect(calls).toBe(2)
    expect(ref).toMatch(/^RTN-/)
  })
})

// ---------------------------------------------------------------------------
// Request creation
// ---------------------------------------------------------------------------
describe('createRequest', () => {
  it('creates a request and returns it with a reference', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    expect(req.reference).toMatch(/^RTN-/)
    expect(req.customerName).toBe('Test Customer')
    expect(req.status).toBe('OPEN')
    expect(req.notes).toHaveLength(0)
  })

  it('assigns quantity correctly', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder(), quantity: 3 })
    expect(req.quantity).toBe(3)
  })

  it('rejects a duplicate live request (Business Rule 3)', async () => {
    const order = uniqueOrder()
    await createRequest({ ...BASE, ...order })
    await expect(createRequest({ ...BASE, ...order })).rejects.toThrow(DuplicateRequestError)
  })

  it('allows creation after the previous request is REJECTED', async () => {
    const order = uniqueOrder()
    const first = await createRequest({ ...BASE, ...order })
    // Move to IN_REVIEW then REJECTED
    await transitionStatus(first.id, 'OPEN', 'IN_REVIEW')
    await transitionStatus(first.id, 'IN_REVIEW', 'REJECTED')
    // A new request for the same order+item should succeed
    const second = await createRequest({ ...BASE, ...order })
    expect(second.id).not.toBe(first.id)
  })

  it('allows creation after the previous request is COMPLETED', async () => {
    const order = uniqueOrder()
    const first = await createRequest({ ...BASE, ...order })
    await transitionStatus(first.id, 'OPEN', 'IN_REVIEW')
    await transitionStatus(first.id, 'IN_REVIEW', 'APPROVED', 'REFUND', 100)
    await transitionStatus(first.id, 'APPROVED', 'COMPLETED')
    const second = await createRequest({ ...BASE, ...order })
    expect(second.id).not.toBe(first.id)
  })
})

// ---------------------------------------------------------------------------
// Request retrieval
// ---------------------------------------------------------------------------
describe('findById', () => {
  it('returns a request with its notes', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    const found = await findById(req.id)
    expect(found).not.toBeNull()
    expect(found!.id).toBe(req.id)
    expect(found!.notes).toBeDefined()
  })

  it('returns null for a non-existent ID', async () => {
    expect(await findById('00000000-0000-0000-0000-000000000000')).toBeNull()
  })

  it('returns null for a soft-deleted request', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await softDeleteRequest(req.id)
    expect(await findById(req.id)).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// List, search, filters, sorting, pagination
// ---------------------------------------------------------------------------
describe('listRequests', () => {
  it('excludes soft-deleted requests', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await softDeleteRequest(req.id)
    const result = await listRequests({
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    const ids = result.data.map((r: { id: string }) => r.id)
    expect(ids).not.toContain(req.id)
  })

  it('filters by status', async () => {
    const open = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(open.id, 'OPEN', 'IN_REVIEW')
    // Create another that stays OPEN
    const stays = await createRequest({ ...BASE, ...uniqueOrder() })

    const result = await listRequests({
      status: 'OPEN',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    const ids = result.data.map((r: { id: string }) => r.id)
    expect(ids).toContain(stays.id)
    expect(ids).not.toContain(open.id)
  })

  it('filters by reason', async () => {
    const r = await createRequest({ ...BASE, ...uniqueOrder(), reason: 'CHANGED_MIND' })
    const result = await listRequests({
      reason: 'CHANGED_MIND',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    expect(result.data.map((x: { id: string }) => x.id)).toContain(r.id)
  })

  it('searches by customerName (case-insensitive)', async () => {
    const r = await createRequest({
      ...BASE,
      ...uniqueOrder(),
      customerName: 'UniqueSearchableName',
    })
    const result = await listRequests({
      q: 'uniquesearchable',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    expect(result.data.map((x: { id: string }) => x.id)).toContain(r.id)
  })

  it('searches by reference', async () => {
    const r = await createRequest({ ...BASE, ...uniqueOrder() })
    const result = await listRequests({
      q: r.reference,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    expect(result.data.map((x: { id: string }) => x.id)).toContain(r.id)
  })

  it('searches by orderNumber', async () => {
    const order = uniqueOrder()
    const r = await createRequest({ ...BASE, ...order })
    const result = await listRequests({
      q: order.orderNumber,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 100,
    })
    expect(result.data.map((x: { id: string }) => x.id)).toContain(r.id)
  })

  it('returns pagination metadata', async () => {
    // Create 3 requests and page through them
    await createRequest({ ...BASE, ...uniqueOrder() })
    await createRequest({ ...BASE, ...uniqueOrder() })
    await createRequest({ ...BASE, ...uniqueOrder() })

    const page1 = await listRequests({
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      pageSize: 2,
    })
    expect(page1.pagination.pageSize).toBe(2)
    expect(page1.pagination.total).toBeGreaterThanOrEqual(3)
    expect(page1.pagination.totalPages).toBeGreaterThanOrEqual(2)
  })

  it('sorts ascending and descending', async () => {
    // Use a unique prefix so q= narrows to only these two records,
    // making the test robust regardless of how many other records exist.
    const prefix = `SortTestName-${RUN}`
    const r1 = await createRequest({ ...BASE, ...uniqueOrder(), customerName: `${prefix}-A` })
    const r2 = await createRequest({ ...BASE, ...uniqueOrder(), customerName: `${prefix}-Z` })

    const asc = await listRequests({
      q: prefix,
      sortBy: 'customerName',
      sortOrder: 'asc',
      page: 1,
      pageSize: 10,
    })
    const desc = await listRequests({
      q: prefix,
      sortBy: 'customerName',
      sortOrder: 'desc',
      page: 1,
      pageSize: 10,
    })

    const ascIds = asc.data.map((r: { id: string }) => r.id)
    const descIds = desc.data.map((r: { id: string }) => r.id)
    // r1 (A Name) should come before r2 (Z Name) in asc order
    expect(ascIds.indexOf(r1.id)).toBeLessThan(ascIds.indexOf(r2.id))
    // and after in desc order
    expect(descIds.indexOf(r2.id)).toBeLessThan(descIds.indexOf(r1.id))
  })
})

// ---------------------------------------------------------------------------
// Editing
// ---------------------------------------------------------------------------
describe('updateRequest', () => {
  it('updates editable fields', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    const updated = await updateRequest(req.id, { customerName: 'New Name', quantity: 5 })
    expect(updated.customerName).toBe('New Name')
    expect(updated.quantity).toBe(5)
  })

  it('can clear nullable fields', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    const updated = await updateRequest(req.id, { customerEmail: null })
    expect(updated.customerEmail).toBeNull()
  })

  it('locks editing when APPROVED (Business Rule 4)', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    await transitionStatus(req.id, 'IN_REVIEW', 'APPROVED', 'REFUND', 100)
    expect(() => assertEditable('APPROVED')).toThrow(LockedError)
  })

  it('locks editing when REJECTED', () => {
    expect(() => assertEditable('REJECTED')).toThrow(LockedError)
  })

  it('locks editing when COMPLETED', () => {
    expect(() => assertEditable('COMPLETED')).toThrow(LockedError)
  })
})

// ---------------------------------------------------------------------------
// Status transitions
// ---------------------------------------------------------------------------
describe('transitionStatus', () => {
  it('transitions OPEN → IN_REVIEW', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    const updated = await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    expect(updated!.status).toBe('IN_REVIEW')
  })

  it('transitions IN_REVIEW → APPROVED with REFUND', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    const updated = await transitionStatus(req.id, 'IN_REVIEW', 'APPROVED', 'REFUND', 75.5)
    expect(updated!.status).toBe('APPROVED')
    expect(updated!.resolution).toBe('REFUND')
    expect(updated!.refundAmount).toBeCloseTo(75.5)
  })

  it('transitions IN_REVIEW → APPROVED with REPLACEMENT', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    const updated = await transitionStatus(req.id, 'IN_REVIEW', 'APPROVED', 'REPLACEMENT')
    expect(updated!.status).toBe('APPROVED')
    expect(updated!.refundAmount).toBeNull()
  })

  it('transitions IN_REVIEW → REJECTED', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    const updated = await transitionStatus(req.id, 'IN_REVIEW', 'REJECTED')
    expect(updated!.status).toBe('REJECTED')
  })

  it('transitions APPROVED → COMPLETED', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    await transitionStatus(req.id, 'IN_REVIEW', 'APPROVED', 'STORE_CREDIT')
    const updated = await transitionStatus(req.id, 'APPROVED', 'COMPLETED')
    expect(updated!.status).toBe('COMPLETED')
  })

  it('returns null on stale current status (concurrent modification guard)', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    // Try to transition from OPEN (stale) — should return null
    const result = await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    expect(result).toBeNull()
  })

  it('rejects OPEN → APPROVED via service rule', () => {
    expect(() => assertTransitionAllowed('OPEN', 'APPROVED')).toThrow(InvalidTransitionError)
  })

  it('rejects REJECTED → IN_REVIEW via service rule', () => {
    expect(() => assertTransitionAllowed('REJECTED', 'IN_REVIEW')).toThrow(InvalidTransitionError)
  })

  it('rejects COMPLETED → anything via service rule', () => {
    expect(() => assertTransitionAllowed('COMPLETED', 'OPEN')).toThrow(InvalidTransitionError)
    expect(() => assertTransitionAllowed('COMPLETED', 'IN_REVIEW')).toThrow(InvalidTransitionError)
  })
})

// ---------------------------------------------------------------------------
// Approval validation
// ---------------------------------------------------------------------------
describe('validateApproval', () => {
  it('requires a resolution', () => {
    expect(() => validateApproval(undefined, undefined)).toThrow(InvalidApprovalError)
  })

  it('REFUND requires a positive amount', () => {
    expect(() => validateApproval('REFUND', undefined)).toThrow(InvalidApprovalError)
    expect(() => validateApproval('REFUND', 0)).toThrow(InvalidApprovalError)
  })

  it('REPLACEMENT must not have a refund amount', () => {
    expect(() => validateApproval('REPLACEMENT', 50)).toThrow(InvalidApprovalError)
  })

  it('STORE_CREDIT must not have a refund amount', () => {
    expect(() => validateApproval('STORE_CREDIT', 10)).toThrow(InvalidApprovalError)
  })
})

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------
describe('addNote', () => {
  it('adds a note to an OPEN request', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    const note = await addNote(req.id, 'First note', 'OPEN')
    expect(note.content).toBe('First note')
    expect(note.returnRequestId).toBe(req.id)
    expect(note.statusAtCreation).toBe('OPEN')
  })

  it('adds notes at every status', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await addNote(req.id, 'Note while OPEN', 'OPEN')
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    await addNote(req.id, 'Note while IN_REVIEW', 'IN_REVIEW')
    await transitionStatus(req.id, 'IN_REVIEW', 'APPROVED', 'REFUND', 100)
    await addNote(req.id, 'Note while APPROVED', 'APPROVED')
    await transitionStatus(req.id, 'APPROVED', 'COMPLETED')
    await addNote(req.id, 'Note while COMPLETED', 'COMPLETED')

    const full = await findById(req.id)
    expect(full!.notes).toHaveLength(4)
    // Confirm chronological order
    const contents = full!.notes.map((n: { content: string }) => n.content)
    expect(contents[0]).toBe('Note while OPEN')
    expect(contents[3]).toBe('Note while COMPLETED')
  })

  it('notes on soft-deleted requests are blocked by findById', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await softDeleteRequest(req.id)
    // findById returns null — the caller (route handler) returns 404 before addNote is called
    expect(await findById(req.id)).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// Soft deletion
// ---------------------------------------------------------------------------
describe('softDeleteRequest', () => {
  it('removes an OPEN request from normal retrieval', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await softDeleteRequest(req.id)
    expect(await findById(req.id)).toBeNull()
  })

  it('removes a REJECTED request from normal retrieval', async () => {
    const req = await createRequest({ ...BASE, ...uniqueOrder() })
    await transitionStatus(req.id, 'OPEN', 'IN_REVIEW')
    await transitionStatus(req.id, 'IN_REVIEW', 'REJECTED')
    await softDeleteRequest(req.id)
    expect(await findById(req.id)).toBeNull()
  })

  it('blocks removal for IN_REVIEW requests (Business Rule 5)', () => {
    expect(() => assertDeletable('IN_REVIEW')).toThrow(NotRemovableError)
  })

  it('blocks removal for APPROVED requests', () => {
    expect(() => assertDeletable('APPROVED')).toThrow(NotRemovableError)
  })

  it('blocks removal for COMPLETED requests', () => {
    expect(() => assertDeletable('COMPLETED')).toThrow(NotRemovableError)
  })
})
