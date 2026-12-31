import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { getAnalytics, computeDateRange, type RangePreset } from '@/lib/dal/analytics'
import { ApiErrors } from '@/lib/errors'

const AnalyticsQuerySchema = z.object({
  range: z.enum(['today', 'last7', 'last14', 'last30', 'last90', 'thisMonth', 'lastMonth', 'custom'])
           .optional()
           .default('last30'),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

// GET /api/analytics?range=last30
export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
  const parsed = AnalyticsQuerySchema.safeParse(raw)

  if (!parsed.success) {
    return ApiErrors.invalidInput(parsed.error.issues[0].message)
  }

  const { range, from, to } = parsed.data

  try {
    const { from: fromDate, to: toDate } = computeDateRange(range as RangePreset, from, to)
    const data = await getAnalytics(fromDate, toDate)
    return Response.json(data)
  } catch {
    return ApiErrors.internal()
  }
}
