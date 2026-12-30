import { type NextRequest } from 'next/server'
import { findById, transitionStatus } from '@/lib/dal/requests'
import { TransitionSchema, formatZodError } from '@/lib/validation'
import { ApiErrors, InvalidTransitionError, InvalidApprovalError } from '@/lib/errors'
import { assertTransitionAllowed, validateApproval } from '@/lib/services/requests'

type Ctx = { params: Promise<{ id: string }> }

// POST /api/requests/[id]/transition
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return ApiErrors.invalidInput('Request body must be valid JSON.')
  }

  const parsed = TransitionSchema.safeParse(body)
  if (!parsed.success) {
    return ApiErrors.invalidInput(formatZodError(parsed.error))
  }

  const { status: newStatus, resolution, refundAmount } = parsed.data

  try {
    const existing = await findById(id)
    if (!existing) return ApiErrors.notFound()

    // 1. Validate the transition is allowed by the state machine.
    assertTransitionAllowed(existing.status, newStatus)

    // 2. If approving, validate resolution + refundAmount combination.
    if (newStatus === 'APPROVED') {
      validateApproval(resolution, refundAmount)
    }

    // 3. Apply the transition atomically.
    const updated = await transitionStatus(
      id,
      existing.status,
      newStatus,
      resolution,
      refundAmount,
    )

    // If the atomic update applied 0 rows, the status changed concurrently.
    if (!updated) {
      return ApiErrors.invalidTransition(existing.status, newStatus)
    }

    return Response.json(updated)
  } catch (e) {
    if (e instanceof InvalidTransitionError)
      return ApiErrors.invalidTransition(e.from, e.to)
    if (e instanceof InvalidApprovalError)
      return ApiErrors.invalidApproval(e.message)
    console.error('[POST /api/requests/:id/transition]', e)
    return ApiErrors.internal()
  }
}
