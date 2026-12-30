'use client'
import Link from 'next/link'
import { type SerializedRequestSummary, formatDate } from '@/lib/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ReasonBadge } from '@/components/ui/ReasonBadge'

export function RequestsTable({ requests }: { requests: SerializedRequestSummary[] }) {
  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 py-16 text-center">
        <p className="text-sm text-gray-500">No return requests found.</p>
        <p className="mt-1 text-xs text-gray-400">Try adjusting your search or filters.</p>
      </div>
    )
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {['Reference', 'Customer', 'Order', 'Item', 'Reason', 'Status', 'Created'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {requests.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-700">
                  <Link href={`/requests/${r.id}`} className="text-blue-600 hover:underline">
                    {r.reference}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-900">{r.customerName}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-600">{r.orderNumber}</td>
                <td className="max-w-[200px] truncate px-4 py-3 text-gray-600">{r.itemName}</td>
                <td className="px-4 py-3"><ReasonBadge reason={r.reason} /></td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-3">
        {requests.map((r) => (
          <Link key={r.id} href={`/requests/${r.id}`} className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-300 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-xs text-gray-500">{r.reference}</span>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-1 font-medium text-gray-900">{r.customerName}</p>
            <p className="mt-0.5 truncate text-sm text-gray-600">{r.itemName}</p>
            <div className="mt-2 flex items-center gap-2">
              <ReasonBadge reason={r.reason} />
              <span className="text-xs text-gray-400">{r.orderNumber} · {formatDate(r.createdAt)}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
