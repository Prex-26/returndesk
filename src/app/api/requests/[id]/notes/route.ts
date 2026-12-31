import { type NextRequest } from 'next/server'
import { findById, addNote } from '@/lib/dal/requests'
import { AddNoteSchema, formatZodError } from '@/lib/validation'
import { ApiErrors } from '@/lib/errors'

type Ctx = { params: Promise<{ id: string }> }

// POST /api/requests/[id]/notes
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return ApiErrors.invalidInput('Request body must be valid JSON.')
  }

  const parsed = AddNoteSchema.safeParse(body)
  if (!parsed.success) {
    return ApiErrors.invalidInput(formatZodError(parsed.error))
  }

  try {
    // Notes may be added in every status, but not to soft-deleted requests.
    const existing = await findById(id)
    if (!existing) return ApiErrors.notFound()

    const note = await addNote(id, parsed.data.content, existing.status)
    return Response.json(note, { status: 201 })
  } catch {
    return ApiErrors.internal()
  }
}
