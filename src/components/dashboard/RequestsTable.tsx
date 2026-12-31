'use client'
import Link from 'next/link'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ChevronRight, ArrowDown, ArrowUp } from 'lucide-react'
import { type SerializedRequestSummary, REASON_LABELS, formatRelativeDate } from '@/lib/types'
import { StatusBadge } from '@/components/ui/StatusBadge'

export function RequestsTable({ requests }: { requests: SerializedRequestSummary[] }) {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()

  const sortBy    = searchParams.get('sortBy')    ?? 'createdAt'
  const sortOrder = searchParams.get('sortOrder') ?? 'desc'

  function toggleSort() {
    const p = new URLSearchParams(searchParams.toString())
    p.set('sortBy', 'createdAt')
    p.set('sortOrder', sortOrder === 'desc' ? 'asc' : 'desc')
    p.set('page', '1')
    router.push(`${pathname}?${p}`)
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-line py-20 text-center bg-paper">
        <p className="text-sm text-ink-muted">No return requests found.</p>
        <p className="mt-1 text-xs text-neutral-700">Try adjusting your search or filters.</p>
      </div>
    )
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto rounded-card border border-line-soft bg-paper shadow-s">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-line-soft">
              <th className="px-5 py-3 text-left text-xs font-medium text-neutral-800 w-32">Reference</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-neutral-800 w-36">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-neutral-800">Customer</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-neutral-800">Order</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-neutral-800">Item</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-neutral-800">Reason</th>
              {/* Raised — the only sortable header */}
              <th className="px-4 py-3 text-left w-36">
                <button
                  onClick={toggleSort}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-blue transition-colors"
                >
                  Raised
                  {sortBy === 'createdAt' ? (
                    sortOrder === 'desc'
                      ? <ArrowDown className="h-3.5 w-3.5" />
                      : <ArrowUp className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDown className="h-3.5 w-3.5 opacity-30" />
                  )}
                </button>
              </th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {requests.map((r) => {
              const { relative, absolute } = formatRelativeDate(r.createdAt)
              return (
                <tr
                  key={r.id}
                  className="hover:bg-[#fffdf0] transition-colors cursor-pointer"
                  onClick={() => router.push(`/requests/${r.id}`)}
                >
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/requests/${r.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-xs font-medium text-blue hover:underline underline-offset-2"
                    >
                      {r.reference}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3.5 font-medium text-ink">{r.customerName}</td>
                  <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">{r.orderNumber}</td>
                  <td className="px-4 py-3.5 text-ink-muted max-w-[200px] truncate">{r.itemName}</td>
                  <td className="px-4 py-3.5 text-ink-muted">{REASON_LABELS[r.reason]}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="block text-sm font-semibold text-ink">{relative}</span>
                    <span className="block text-xs text-neutral-800">{absolute}</span>
                  </td>
                  <td className="pr-4 text-neutral-700">
                    <ChevronRight className="h-4 w-4" />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-2">
        {requests.map((r) => {
          const { relative, absolute: absTime } = formatRelativeDate(r.createdAt)
          return (
            <Link
              key={r.id}
              href={`/requests/${r.id}`}
              className="flex items-center gap-3 rounded-card border border-line-soft bg-paper p-4 shadow-s hover:border-brand transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-xs text-neutral-800">{r.reference}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="font-semibold text-sm text-ink">{r.customerName}</p>
                <p className="text-sm text-ink-muted truncate mt-0.5">{r.itemName}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-neutral-800">{REASON_LABELS[r.reason]}</span>
                  <span className="text-xs text-neutral-700">· {r.orderNumber}</span>
                  <span className="text-xs text-neutral-700">· {relative}, {absTime}</span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-neutral-700 flex-shrink-0" />
            </Link>
          )
        })}
      </div>
    </>
  )
}
