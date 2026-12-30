'use client'
import Link from 'next/link'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react'
import { type SerializedRequestSummary, formatDate } from '@/lib/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ReasonBadge } from '@/components/ui/ReasonBadge'

type SortField =
  | 'reference'
  | 'customerName'
  | 'orderNumber'
  | 'itemName'
  | 'reason'
  | 'status'
  | 'createdAt'

const COLUMNS: { label: string; field: SortField }[] = [
  { label: 'Reference',  field: 'reference' },
  { label: 'Customer',   field: 'customerName' },
  { label: 'Order',      field: 'orderNumber' },
  { label: 'Item',       field: 'itemName' },
  { label: 'Reason',     field: 'reason' },
  { label: 'Status',     field: 'status' },
  { label: 'Created',    field: 'createdAt' },
]

export function RequestsTable({ requests }: { requests: SerializedRequestSummary[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const sortOrder = searchParams.get('sortOrder') ?? 'desc'

  function handleSort(field: SortField) {
    const p = new URLSearchParams(searchParams.toString())
    if (sortBy === field) {
      p.set('sortOrder', sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      p.set('sortBy', field)
      p.set('sortOrder', 'desc')
    }
    p.set('page', '1')
    router.push(`${pathname}?${p.toString()}`)
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-line py-16 text-center bg-paper">
        <p className="text-sm text-ink-muted">No return requests found.</p>
        <p className="mt-1 text-xs text-neutral-700">Try adjusting your search or filters.</p>
      </div>
    )
  }

  return (
    <>
      {/* Desktop / tablet table */}
      <div className="hidden sm:block overflow-x-auto rounded-card border border-line-soft bg-paper shadow-s">
        <table className="min-w-full divide-y divide-line-soft text-sm">
          <thead className="bg-surface">
            <tr>
              {COLUMNS.map(({ label, field }) => {
                const isActive = sortBy === field
                return (
                  <th
                    key={field}
                    className="px-4 py-3 text-left"
                    aria-sort={isActive ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      onClick={() => handleSort(field)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide transition-colors ${
                        isActive ? 'text-[#b39200]' : 'text-neutral-800 hover:text-ink'
                      }`}
                    >
                      {label}
                      {isActive ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-25" />
                      )}
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {requests.map((r) => (
              <tr key={r.id} className="hover:bg-surface transition-colors">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-caption">
                  <Link href={`/requests/${r.id}`} className="text-blue hover:underline underline-offset-2 font-medium">
                    {r.reference}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink max-w-[180px] truncate">{r.customerName}</td>
                <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{r.orderNumber}</td>
                <td className="max-w-[200px] truncate px-4 py-3 text-ink-muted">{r.itemName}</td>
                <td className="px-4 py-3"><ReasonBadge reason={r.reason} /></td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="whitespace-nowrap px-4 py-3 text-neutral-800 text-xs">{formatDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-2">
        {requests.map((r) => (
          <Link
            key={r.id}
            href={`/requests/${r.id}`}
            className="block rounded-card border border-line-soft bg-paper p-4 shadow-s hover:border-brand transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-xs text-neutral-800">{r.reference}</span>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-1.5 font-semibold text-ink text-sm">{r.customerName}</p>
            <p className="mt-0.5 truncate text-sm text-ink-muted">{r.itemName}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <ReasonBadge reason={r.reason} />
              <span className="text-xs text-neutral-800">{r.orderNumber} · {formatDate(r.createdAt)}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
