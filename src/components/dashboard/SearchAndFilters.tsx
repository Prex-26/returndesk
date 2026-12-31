'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Search, X, CalendarDays } from 'lucide-react'
import { type ReturnReason, REASON_LABELS } from '@/lib/types'

const ALL_REASONS = Object.keys(REASON_LABELS) as ReturnReason[]

export function SearchAndFilters({
  initialQ,
  initialReason,
  initialCreatedFrom,
  initialCreatedTo,
}: {
  initialQ?: string
  initialReason?: string
  initialCreatedFrom?: string
  initialCreatedTo?: string
}) {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()
  const [q, setQ]   = useState(initialQ ?? '')

  // Debounce search — does not fire on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      const p = new URLSearchParams(searchParams.toString())
      if (q) p.set('q', q); else p.delete('q')
      p.set('page', '1')
      router.push(`${pathname}?${p}`)
    }, 400)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function setReason(value: string) {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set('reason', value); else p.delete('reason')
    p.set('page', '1')
    router.push(`${pathname}?${p}`)
  }

  function clearDateFilter() {
    const p = new URLSearchParams(searchParams.toString())
    p.delete('createdFrom'); p.delete('createdTo'); p.set('page', '1')
    router.push(`${pathname}?${p}`)
  }

  return (
    <div className="space-y-2">
      {/* Date range banner — shown when arriving via analytics drill-through */}
      {(initialCreatedFrom || initialCreatedTo) && (
        <div className="flex items-center gap-2 rounded-btn bg-blue-soft px-3 py-2 text-xs text-[#4674ad]">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span>
            Filtering by date:&nbsp;
            <strong>{initialCreatedFrom}</strong>
            {initialCreatedTo && initialCreatedTo !== initialCreatedFrom && (
              <> → <strong>{initialCreatedTo}</strong></>
            )}
          </span>
          <button onClick={clearDateFilter} className="ml-auto hover:text-ink" title="Remove date filter">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search + reason on one row */}
      <div className="flex items-center gap-3">
        {/* Search — grows to fill space */}
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-700" />
          <input
            type="text"
            placeholder="Search by customer, order or reference"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full h-11 rounded-btn border border-line bg-paper pl-10 pr-4 text-sm text-ink placeholder-neutral-700 shadow-s focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors"
          />
        </div>

        {/* Reason filter — fixed width */}
        <select
          value={initialReason ?? ''}
          onChange={(e) => setReason(e.target.value)}
          className="h-11 min-w-[10rem] rounded-btn border border-line bg-paper px-3 text-sm text-ink shadow-s focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors"
          aria-label="Filter by reason"
        >
          <option value="">All reasons</option>
          {ALL_REASONS.map((r) => (
            <option key={r} value={r}>{REASON_LABELS[r]}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
