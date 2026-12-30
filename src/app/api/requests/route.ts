import { type NextRequest } from 'next/server'
import { createRequest, listRequests } from '@/lib/dal/requests'
import {
  CreateRequestSchema,
  ListRequestsSchema,
  formatZodError,
} from '@/lib/validation'
import { ApiErrors, DuplicateRequestError } from '@/lib/errors'

// GET /api/requests
export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
  const parsed = ListRequestsSchema.safeParse(raw)
  if (!parsed.success) {
    return ApiErrors.invalidInput(formatZodError(parsed.error))
  }

  try {
    const result = await listRequests(parsed.data)
    return Response.json(result)
  } catch {
    return ApiErrors.internal()
  }
}

// POST /api/requests
export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return ApiErrors.invalidInput('Request body must be valid JSON.')
  }

  const parsed = CreateRequestSchema.safeParse(body)
  if (!parsed.success) {
    return ApiErrors.invalidInput(formatZodError(parsed.error))
  }

  try {
    const created = await createRequest(parsed.data)
    return Response.json(created, { status: 201 })
  } catch (e) {
    if (e instanceof DuplicateRequestError) return ApiErrors.duplicateRequest()
    console.error('[POST /api/requests]', e)
    return ApiErrors.internal()
  }
}
