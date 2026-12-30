/**
 * Service-layer unit tests — no database required.
 * Tests the five business rules as pure logic.
 */
import { describe, it, expect } from 'vitest'
import {
  assertTransitionAllowed,
  validateApproval,
  assertEditable,
  assertDeletable,
  isEditable,
  isDeletable,
} from '@/lib/services/requests'
import {
  InvalidTransitionError,
  LockedError,
  InvalidApprovalError,
  NotRemovableError,
} from '@/lib/errors'

// ---------------------------------------------------------------------------
// Business Rule 1 — Status flow
// ---------------------------------------------------------------------------
describe('status transitions', () => {
  it.each([
    ['OPEN', 'IN_REVIEW'],
    ['IN_REVIEW', 'APPROVED'],
    ['IN_REVIEW', 'REJECTED'],
    ['APPROVED', 'COMPLETED'],
  ] as const)('allows %s → %s', (from, to) => {
    expect(() => assertTransitionAllowed(from, to)).not.toThrow()
  })

  it.each([
    ['OPEN', 'APPROVED'],
    ['OPEN', 'REJECTED'],
    ['OPEN', 'COMPLETED'],
    ['IN_REVIEW', 'OPEN'],
    ['IN_REVIEW', 'COMPLETED'],
    ['APPROVED', 'OPEN'],
    ['APPROVED', 'IN_REVIEW'],
    ['APPROVED', 'REJECTED'],
    ['REJECTED', 'OPEN'],
    ['REJECTED', 'IN_REVIEW'],
    ['REJECTED', 'APPROVED'],
    ['REJECTED', 'COMPLETED'],
    ['COMPLETED', 'OPEN'],
    ['COMPLETED', 'IN_REVIEW'],
    ['COMPLETED', 'APPROVED'],
    ['COMPLETED', 'REJECTED'],
  ] as const)('rejects %s → %s', (from, to) => {
    expect(() => assertTransitionAllowed(from, to)).toThrow(InvalidTransitionError)
  })
})

// ---------------------------------------------------------------------------
// Business Rule 2 — Approval needs a resolution
// ---------------------------------------------------------------------------
describe('approval validation', () => {
  it('passes for REFUND with a positive amount', () => {
    expect(() => validateApproval('REFUND', 50)).not.toThrow()
  })

  it('passes for REPLACEMENT with no refund amount', () => {
    expect(() => validateApproval('REPLACEMENT', undefined)).not.toThrow()
  })

  it('passes for STORE_CREDIT with no refund amount', () => {
    expect(() => validateApproval('STORE_CREDIT', undefined)).not.toThrow()
  })

  it('rejects approval with no resolution', () => {
    expect(() => validateApproval(undefined, undefined)).toThrow(InvalidApprovalError)
  })

  it('rejects REFUND with no refund amount', () => {
    expect(() => validateApproval('REFUND', undefined)).toThrow(InvalidApprovalError)
  })

  it('rejects REFUND with zero refund amount', () => {
    expect(() => validateApproval('REFUND', 0)).toThrow(InvalidApprovalError)
  })

  it('rejects REFUND with a negative refund amount', () => {
    expect(() => validateApproval('REFUND', -5)).toThrow(InvalidApprovalError)
  })

  it('rejects REPLACEMENT with a refund amount set', () => {
    expect(() => validateApproval('REPLACEMENT', 50)).toThrow(InvalidApprovalError)
  })

  it('rejects STORE_CREDIT with a refund amount set', () => {
    expect(() => validateApproval('STORE_CREDIT', 50)).toThrow(InvalidApprovalError)
  })
})

// ---------------------------------------------------------------------------
// Business Rule 4 — Locked once decided
// ---------------------------------------------------------------------------
describe('edit eligibility', () => {
  it.each(['OPEN', 'IN_REVIEW'] as const)('allows editing when %s', (status) => {
    expect(isEditable(status)).toBe(true)
    expect(() => assertEditable(status)).not.toThrow()
  })

  it.each(['APPROVED', 'REJECTED', 'COMPLETED'] as const)(
    'locks editing when %s',
    (status) => {
      expect(isEditable(status)).toBe(false)
      expect(() => assertEditable(status)).toThrow(LockedError)
    },
  )
})

// ---------------------------------------------------------------------------
// Business Rule 5 — Removal eligibility
// ---------------------------------------------------------------------------
describe('removal eligibility', () => {
  it.each(['OPEN', 'REJECTED'] as const)('allows removal when %s', (status) => {
    expect(isDeletable(status)).toBe(true)
    expect(() => assertDeletable(status)).not.toThrow()
  })

  it.each(['IN_REVIEW', 'APPROVED', 'COMPLETED'] as const)(
    'blocks removal when %s',
    (status) => {
      expect(isDeletable(status)).toBe(false)
      expect(() => assertDeletable(status)).toThrow(NotRemovableError)
    },
  )
})
