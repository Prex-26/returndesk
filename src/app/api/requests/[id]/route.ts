import { type NextRequest } from 'next/server'
import { findById, updateRequest, softDeleteRequest } from '@/lib/dal/requests'
import { UpdateRequestSchema, formatZodError } from '@/lib/validation'
import { ApiErrors, LockedError, NotRemovableError } from '@/lib/errors'
import { assertEditable, assertDeletable } from '@/lib/services/requests'

type Ctx = { params: Promise<{ id: string }> }

// GET /api/requests/[id]
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  try {
    const req = await findById(id)
    if (!req) return ApiErrors.notFound()
    return Response.json(req)
  } catch {
    return ApiErrors.internal()
  }
}

// PATCH /api/requests/[id]
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return ApiErrors.invalidInput('Request body must be valid JSON.')
  }

  const parsed = UpdateRequestSchema.safeParse(body)
  if (!parsed.success) {
    return ApiErrors.invalidInput(formatZodError(parsed.error))
  }

  try {
    const existing = await findById(id)
    if (!existing) return ApiErrors.notFound()
    assertEditable(existing.status)
    const updated = await updateRequest(id, parsed.data)
    return Response.json(updated)
  } catch (e) {
    if (e instanceof LockedError) return ApiErrors.locked()
    console.error('[PATCH /api/requests/:id]', e)
    return ApiErrors.internal()
  }
}

// DELETE /api/requests/[id]
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  try {
    const existing = await findById(id)
    if (!existing) return ApiErrors.notFound()
    assertDeletable(existing.status)
    await softDeleteRequest(id)
    return new Response(null, { status: 204 })
  } catch (e) {
    if (e instanceof NotRemovableError) return ApiErrors.notRemovable()
    console.error('[DELETE /api/requests/:id]', e)
    return ApiErrors.internal()
  }
}
