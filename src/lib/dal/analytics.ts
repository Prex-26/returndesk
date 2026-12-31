/**
 * Analytics data access layer.
 * All queries exclude soft-deleted records and are parameterised to prevent SQL injection.
 */
import { prisma } from '@/lib/db'
import { type ReturnStatus, type ReturnReason } from '@/generated/prisma/client'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface StatusCount  { status: ReturnStatus; count: number }
export interface ReasonCount  { reason: ReturnReason; count: number }
export interface DailyCount   { date: string; count: number }  // date = YYYY-MM-DD

export interface AnalyticsData {
  summary: { total: number; open: number; approved: number; completed: number }
  statusCounts: StatusCount[]
  reasonCounts: ReasonCount[]
  dailyCounts: DailyCount[]
  range: { from: string; to: string }
}

// ---------------------------------------------------------------------------
// Date range helpers
// ---------------------------------------------------------------------------

export type RangePreset =
  | 'today' | 'last7' | 'last14' | 'last30' | 'last90'
  | 'thisMonth' | 'lastMonth' | 'custom'

export function computeDateRange(
  range: RangePreset,
  customFrom?: string,
  customTo?: string,
): { from: Date; to: Date } {
  const now   = new Date()
  const y     = now.getUTCFullYear()
  const mo    = now.getUTCMonth()
  const d     = now.getUTCDate()
  const start = (offsetDays: number) => new Date(Date.UTC(y, mo, d - offsetDays))
  const endOfToday = new Date(Date.UTC(y, mo, d, 23, 59, 59, 999))

  switch (range) {
    case 'today':     return { from: start(0), to: endOfToday }
    case 'last7':     return { from: start(6), to: endOfToday }
    case 'last14':    return { from: start(13), to: endOfToday }
    case 'last30':    return { from: start(29), to: endOfToday }
    case 'last90':    return { from: start(89), to: endOfToday }
    case 'thisMonth': return { from: new Date(Date.UTC(y, mo, 1)), to: endOfToday }
    case 'lastMonth': {
      const lm = mo === 0 ? 11 : mo - 1
      const ly = mo === 0 ? y - 1 : y
      const lastDay = new Date(Date.UTC(y, mo, 0)).getUTCDate()
      return {
        from: new Date(Date.UTC(ly, lm, 1)),
        to:   new Date(Date.UTC(ly, lm, lastDay, 23, 59, 59, 999)),
      }
    }
    case 'custom':
      if (customFrom && customTo) {
        return {
          from: new Date(customFrom + 'T00:00:00.000Z'),
          to:   new Date(customTo   + 'T23:59:59.999Z'),
        }
      }
      return { from: start(29), to: endOfToday }  // fallback
    default:
      return { from: start(29), to: endOfToday }
  }
}

function toISODate(d: Date): string {
  return d.toISOString().split('T')[0]
}

/** Generates every YYYY-MM-DD string between from and to (inclusive). */
function allDates(from: Date, to: Date): string[] {
  const dates: string[] = []
  const cur = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()))
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()))
  while (cur <= end) {
    dates.push(toISODate(cur))
    cur.setUTCDate(cur.getUTCDate() + 1)
  }
  return dates
}

// ---------------------------------------------------------------------------
// All statuses and reasons (for zero-filling)
// ---------------------------------------------------------------------------

const ALL_STATUSES: ReturnStatus[] = ['OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED']
const ALL_REASONS: ReturnReason[]  = ['DAMAGED', 'WRONG_ITEM', 'SIZE_ISSUE', 'NOT_AS_DESCRIBED', 'CHANGED_MIND']

// ---------------------------------------------------------------------------
// Main query
// ---------------------------------------------------------------------------

export async function getAnalytics(from: Date, to: Date): Promise<AnalyticsData> {
  const baseWhere = {
    deletedAt: null,
    createdAt: { gte: from, lte: to },
  }

  const [statusGroups, reasonGroups, dailyRows] = await Promise.all([
    prisma.returnRequest.groupBy({
      by: ['status'],
      where: baseWhere,
      _count: { id: true },
    }),
    prisma.returnRequest.groupBy({
      by: ['reason'],
      where: baseWhere,
      _count: { id: true },
    }),
    // Raw SQL — Prisma groupBy cannot truncate timestamps to dates
    prisma.$queryRaw<{ date: Date; count: bigint }[]>`
      SELECT
        DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC')::date AS date,
        COUNT(*) AS count
      FROM "ReturnRequest"
      WHERE "deletedAt" IS NULL
        AND "createdAt" >= ${from}
        AND "createdAt" <= ${to}
      GROUP BY 1
      ORDER BY 1
    `,
  ])

  // Fill zeros for every status
  const statusMap = new Map(statusGroups.map(g => [g.status, g._count.id]))
  const statusCounts: StatusCount[] = ALL_STATUSES.map(s => ({
    status: s,
    count: statusMap.get(s) ?? 0,
  }))

  // Fill zeros for every reason
  const reasonMap = new Map(reasonGroups.map(g => [g.reason, g._count.id]))
  const reasonCounts: ReasonCount[] = ALL_REASONS.map(r => ({
    reason: r,
    count: reasonMap.get(r) ?? 0,
  }))

  // Fill zeros for every date in the range
  const dailyMap = new Map(
    dailyRows.map(r => [toISODate(new Date(r.date)), Number(r.count)]),
  )
  const dailyCounts: DailyCount[] = allDates(from, to).map(date => ({
    date,
    count: dailyMap.get(date) ?? 0,
  }))

  // Summary derived from status counts — no extra DB round-trip
  const total    = statusCounts.reduce((s, c) => s + c.count, 0)
  const open     = statusMap.get('OPEN')      ?? 0
  const approved = statusMap.get('APPROVED')  ?? 0
  const completed = statusMap.get('COMPLETED') ?? 0

  return {
    summary: { total, open, approved, completed },
    statusCounts,
    reasonCounts,
    dailyCounts,
    range: { from: toISODate(from), to: toISODate(to) },
  }
}
