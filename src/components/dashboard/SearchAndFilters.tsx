'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Search, X, CalendarDays } from 'lucide-react'
import { type ReturnStatus, type ReturnReason, STATUS_LABELS, REASON_LABELS } from '@/lib/types'

const ALL_STATUSES = Object.keys(STATUS_LABELS) as ReturnStatus[]
const ALL_REASONS = Object.keys(REASON_LABELS) as ReturnReason[]

const inputBase =
  'rounded-btn border border-line bg-paper text-sm text-ink placeholder-neutral-700 shadow-s focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors min-h-[2.5rem]'

export function SearchAndFilters({
  initialQ,
  initialStatus,
  initialReason,
  initialCreatedFrom,
  initialCreatedTo,
}: {
  initialQ?: string
  initialStatus?: string
  initialReason?: string
  initialCreatedFrom?: string
  initialCreatedTo?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [q, setQ] = useState(initialQ ?? '')

  useEffect(() => {
    const timer = setTimeout(() => {
      const p = new URLSearchParams(searchParams.toString())
      if (q) p.set('q', q)
      else p.delete('q')
      p.set('page', '1')
      router.push(`${pathname}?${p.toString()}`)
    }, 400)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function setFilter(key: string, value: string) {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value)
    else p.delete(key)
    p.set('page', '1')
    router.push(`${pathname}?${p.toString()}`)
  }

  function clearAll() {
    setQ('')
    router.push(pathname)
  }

  function clearDateFilter() {
    const p = new URLSearchParams(searchParams.toString())
    p.delete('createdFrom')
    p.delete('createdTo')
    p.set('page', '1')
    router.push(`${pathname}?${p.toString()}`)
  }

  const hasFilters = q || initialStatus || initialReason
  const hasDateFilter = initialCreatedFrom || initialCreatedTo

  return (
    <div className="space-y-2">
      {/* Date range banner — shown when arriving via analytics drill-through */}
      {hasDateFilter && (
        <div className="flex items-center gap-2 rounded-btn bg-blue-soft px-3 py-2 text-xs text-[#4674ad]">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span>
            Filtering by created date:&nbsp;
            <strong>{initialCreatedFrom}</strong>
            {initialCreatedTo && initialCreatedTo !== initialCreatedFrom && (
              <> → <strong>{initialCreatedTo}</strong></>
            )}
          </span>
          <button onClick={clearDateFilter} className="ml-auto text-xs hover:text-ink" title="Remove date filter">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative w-full lg:w-auto lg:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-700" />
          <input
            type="text"
            placeholder="Search customer, order or reference…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={`w-full pl-9 pr-4 py-2.5 ${inputBase}`}
          />
        </div>

        <select
          value={initialStatus ?? ''}
          onChange={(e) => setFilter('status', e.target.value)}
          className={`px-3 py-2.5 min-w-[9rem] ${inputBase}`}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>

        <select
          value={initialReason ?? ''}
          onChange={(e) => setFilter('reason', e.target.value)}
          className={`px-3 py-2.5 min-w-[9rem] ${inputBase}`}
          aria-label="Filter by reason"
        >
          <option value="">All reasons</option>
          {ALL_REASONS.map((r) => (
            <option key={r} value={r}>{REASON_LABELS[r]}</option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={clearAll}
            className="inline-flex shrink-0 items-center gap-1.5 h-10 px-3 rounded-btn border border-line bg-paper text-sm text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline text-xs font-medium">Clear</span>
          </button>
        )}
      </div>
    </div>
  )
}
