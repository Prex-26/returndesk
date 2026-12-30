'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { type ReturnStatus, type ReturnReason, STATUS_LABELS, REASON_LABELS } from '@/lib/types'

const ALL_STATUSES = Object.keys(STATUS_LABELS) as ReturnStatus[]
const ALL_REASONS = Object.keys(REASON_LABELS) as ReturnReason[]

export function SearchAndFilters({
  initialQ,
  initialStatus,
  initialReason,
}: {
  initialQ?: string
  initialStatus?: string
  initialReason?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [q, setQ] = useState(initialQ ?? '')

  // Debounce search updates to the URL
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

  const hasFilters = q || initialStatus || initialReason

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {/* Search */}
      <div className="relative flex-1 min-w-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search customer, order or reference…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Status filter */}
      <select
        value={initialStatus ?? ''}
        onChange={(e) => setFilter('status', e.target.value)}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {ALL_STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
        ))}
      </select>

      {/* Reason filter */}
      <select
        value={initialReason ?? ''}
        onChange={(e) => setFilter('reason', e.target.value)}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
          title="Clear all filters"
        >
          <X className="h-4 w-4" /> Clear
        </button>
      )}
    </div>
  )
}
