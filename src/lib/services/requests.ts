import { type ReturnStatus, type Resolution } from '@/generated/prisma/client'
import {
  InvalidTransitionError,
  LockedError,
  InvalidApprovalError,
  NotRemovableError,
} from '@/lib/errors'

// ---------------------------------------------------------------------------
// Status machine
// ---------------------------------------------------------------------------

const ALLOWED_TRANSITIONS: Partial<Record<ReturnStatus, ReturnStatus[]>> = {
  OPEN: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['COMPLETED'],
  // REJECTED and COMPLETED are terminal — no outgoing transitions
}

/** Throws InvalidTransitionError if the transition is not permitted. */
export function assertTransitionAllowed(from: ReturnStatus, to: ReturnStatus): void {
  const allowed = ALLOWED_TRANSITIONS[from] ?? []
  if (!allowed.includes(to)) {
    throw new InvalidTransitionError(from, to)
  }
}

// ---------------------------------------------------------------------------
// Approval validation
// ---------------------------------------------------------------------------

/**
 * Validates resolution + refundAmount when transitioning to APPROVED.
 * Throws InvalidApprovalError with a user-readable message if invalid.
 */
export function validateApproval(
  resolution: Resolution | undefined | null,
  refundAmount: number | undefined | null,
): void {
  if (!resolution) {
    throw new InvalidApprovalError(
      'A resolution is required when approving a request.',
    )
  }

  if (resolution === 'REFUND') {
    if (!refundAmount || refundAmount <= 0) {
      throw new InvalidApprovalError(
        'A positive refund amount is required when the resolution is Refund.',
      )
    }
  } else {
    // REPLACEMENT or STORE_CREDIT — refund amount must not be set
    if (refundAmount != null) {
      throw new InvalidApprovalError(
        'Refund amount must not be set when the resolution is Replacement or Store Credit.',
      )
    }
  }
}

// ---------------------------------------------------------------------------
// Edit and removal eligibility
// ---------------------------------------------------------------------------

/** Returns true when customer and item details may still be changed. */
export function isEditable(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'IN_REVIEW'
}

/** Throws LockedError if the request can no longer be edited. */
export function assertEditable(status: ReturnStatus): void {
  if (!isEditable(status)) throw new LockedError()
}

/** Returns true when soft deletion is permitted. */
export function isDeletable(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'REJECTED'
}

/** Throws NotRemovableError if the request cannot be soft-deleted. */
export function assertDeletable(status: ReturnStatus): void {
  if (!isDeletable(status)) throw new NotRemovableError()
}
