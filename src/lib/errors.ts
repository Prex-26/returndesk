// ---------------------------------------------------------------------------
// HTTP error response helpers
// ---------------------------------------------------------------------------

type ErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'DUPLICATE_REQUEST'
  | 'INVALID_TRANSITION'
  | 'LOCKED'
  | 'INVALID_APPROVAL'
  | 'NOT_REMOVABLE'
  | 'INTERNAL_ERROR'

function makeError(code: ErrorCode, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status })
}

export const ApiErrors = {
  invalidInput: (message: string) =>
    makeError('INVALID_INPUT', message, 400),

  notFound: () =>
    makeError('NOT_FOUND', 'Return request not found.', 404),

  duplicateRequest: () =>
    makeError(
      'DUPLICATE_REQUEST',
      'A live return request already exists for this order and item.',
      409,
    ),

  invalidTransition: (from: string, to: string) =>
    makeError(
      'INVALID_TRANSITION',
      `Cannot transition a ${from} request to ${to}.`,
      409,
    ),

  locked: () =>
    makeError(
      'LOCKED',
      'This request is locked. Customer and item details cannot be edited once it is Approved, Rejected, or Completed.',
      409,
    ),

  invalidApproval: (message: string) =>
    makeError('INVALID_APPROVAL', message, 400),

  notRemovable: () =>
    makeError(
      'NOT_REMOVABLE',
      'Only Open or Rejected requests can be removed.',
      409,
    ),

  internal: () =>
    makeError('INTERNAL_ERROR', 'An unexpected error occurred.', 500),
}

// ---------------------------------------------------------------------------
// Domain errors — thrown by the service layer, caught by route handlers
// ---------------------------------------------------------------------------

export class DuplicateRequestError extends Error {}
export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: string,
    public readonly to: string,
  ) {
    super(`INVALID_TRANSITION: ${from} → ${to}`)
  }
}
export class LockedError extends Error {}
export class InvalidApprovalError extends Error {}
export class NotRemovableError extends Error {}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

/** Returns true when the error is a Prisma unique-constraint violation (P2002). */
export function isPrismaUniqueError(e: unknown): boolean {
  return (
    typeof e === 'object' &&
    e !== null &&
    'code' in e &&
    (e as Record<string, unknown>).code === 'P2002'
  )
}
