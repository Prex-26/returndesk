/**
 * Serialised shapes that cross the API boundary.
 * Dates are ISO strings because JSON.stringify converts Date → string.
 * Used by both server components (after DAL fetch) and client components
 * (after fetch()). Keep in sync with the DAL serialiser in dal/requests.ts.
 */

export type ReturnStatus = 'OPEN' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'COMPLETED'
export type ReturnReason = 'DAMAGED' | 'WRONG_ITEM' | 'SIZE_ISSUE' | 'NOT_AS_DESCRIBED' | 'CHANGED_MIND'
export type Resolution = 'REFUND' | 'REPLACEMENT' | 'STORE_CREDIT'

export type SerializedNote = {
  id: string
  content: string
  createdAt: string
  returnRequestId: string
  statusAtCreation: ReturnStatus | null
}

export type SerializedRequest = {
  id: string
  reference: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  orderNumber: string
  orderItemId: string
  itemName: string
  quantity: number
  reason: ReturnReason
  status: ReturnStatus
  resolution: Resolution | null
  refundAmount: number | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  notes: SerializedNote[]
}

/** List-view shape — no notes embedded */
export type SerializedRequestSummary = Omit<SerializedRequest, 'notes'>

export type PaginationMeta = {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type PaginatedRequests = {
  data: SerializedRequestSummary[]
  pagination: PaginationMeta
}

/** Error response from any API endpoint */
export type ApiErrorBody = {
  error: { code: string; message: string }
}

// ---------------------------------------------------------------------------
// Display helpers
// ---------------------------------------------------------------------------

export const STATUS_LABELS: Record<ReturnStatus, string> = {
  OPEN: 'Open',
  IN_REVIEW: 'In Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
}

export const REASON_LABELS: Record<ReturnReason, string> = {
  DAMAGED: 'Damaged',
  WRONG_ITEM: 'Wrong Item',
  SIZE_ISSUE: 'Size Issue',
  NOT_AS_DESCRIBED: 'Not As Described',
  CHANGED_MIND: 'Changed Mind',
}

export const RESOLUTION_LABELS: Record<Resolution, string> = {
  REFUND: 'Refund',
  REPLACEMENT: 'Replacement',
  STORE_CREDIT: 'Store Credit',
}

export function isEditable(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'IN_REVIEW'
}

export function isDeletable(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'REJECTED'
}

/** Returns the Next.js App Router transition targets for a given status. */
export function getAllowedTransitions(status: ReturnStatus): ReturnStatus[] {
  const map: Partial<Record<ReturnStatus, ReturnStatus[]>> = {
    OPEN: ['IN_REVIEW'],
    IN_REVIEW: ['APPROVED', 'REJECTED'],
    APPROVED: ['COMPLETED'],
  }
  return map[status] ?? []
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
