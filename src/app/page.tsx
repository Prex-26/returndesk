import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Suspense } from 'react'
import { listRequests } from '@/lib/dal/requests'
import { ListRequestsSchema } from '@/lib/validation'
import { RequestsTable } from '@/components/dashboard/RequestsTable'
import { SearchAndFilters } from '@/components/dashboard/SearchAndFilters'
import { PaginationBar } from '@/components/dashboard/PaginationBar'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams
  const parsed = ListRequestsSchema.safeParse({
    q: str(raw.q),
    status: str(raw.status),
    reason: str(raw.reason),
    sortBy: str(raw.sortBy),
    sortOrder: str(raw.sortOrder),
    page: str(raw.page),
    pageSize: str(raw.pageSize) ?? '20',
  })
  const query = parsed.success ? parsed.data : ListRequestsSchema.parse({})
  const result = await listRequests(query)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">ReturnDesk</h1>
        <Link
          href="/requests/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" /> New request
        </Link>
      </div>

      {/* Filters — wrapped in Suspense because useSearchParams() requires it */}
      <div className="mb-4">
        <Suspense>
          <SearchAndFilters
            initialQ={str(raw.q)}
            initialStatus={str(raw.status)}
            initialReason={str(raw.reason)}
          />
        </Suspense>
      </div>

      {/* Table / cards */}
      <RequestsTable requests={result.data as never} />

      {/* Pagination */}
      <div className="mt-4">
        <Suspense>
          <PaginationBar pagination={result.pagination} />
        </Suspense>
      </div>
    </div>
  )
}
