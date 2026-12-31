import { Suspense } from 'react'
import { listRequests, getStatusCounts } from '@/lib/dal/requests'
import { ListRequestsSchema } from '@/lib/validation'
import { AppHeader } from '@/components/AppHeader'
import { StatusTabs } from '@/components/dashboard/StatusTabs'
import { RequestsTable } from '@/components/dashboard/RequestsTable'
import { SearchAndFilters } from '@/components/dashboard/SearchAndFilters'
import { PaginationBar } from '@/components/dashboard/PaginationBar'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}

function TableSkeleton() {
  return (
    <div className="rounded-card border border-line-soft bg-paper overflow-hidden shadow-s">
      <div className="h-11 bg-surface border-b border-line-soft" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 border-b border-line-soft px-5 flex items-center gap-4" style={{ opacity: 1 - i * 0.08 }}>
          <div className="h-3 w-24 animate-pulse rounded-full bg-[#eaeaea]" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-[#eaeaea]" />
          <div className="h-3 w-28 animate-pulse rounded-full bg-[#eaeaea]" />
        </div>
      ))}
    </div>
  )
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams

  const parsed = ListRequestsSchema.safeParse({
    q:           str(raw.q),
    status:      str(raw.status),
    reason:      str(raw.reason),
    sortBy:      str(raw.sortBy),
    sortOrder:   str(raw.sortOrder),
    page:        str(raw.page),
    pageSize:    str(raw.pageSize) ?? '20',
    createdFrom: str(raw.createdFrom),
    createdTo:   str(raw.createdTo),
  })
  const query = parsed.success ? parsed.data : ListRequestsSchema.parse({})

  // Run the list query and status counts in parallel
  const [result, statusCounts] = await Promise.all([
    listRequests(query),
    getStatusCounts(),
  ])

  return (
    <div className="min-h-screen bg-[#f8f8f8]">
      <AppHeader />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Page title */}
        <h1 className="text-2xl font-bold text-ink mb-4">Return requests</h1>

        {/* Status tabs */}
        <div className="bg-paper rounded-t-card border border-line-soft border-b-0 px-2">
          <Suspense>
            <StatusTabs total={statusCounts.total} byStatus={statusCounts.byStatus} />
          </Suspense>
        </div>

        {/* Search + reason filter */}
        <div className="bg-paper border-x border-line-soft px-4 py-3">
          <Suspense>
            <SearchAndFilters
              initialQ={str(raw.q)}
              initialReason={str(raw.reason)}
              initialCreatedFrom={str(raw.createdFrom)}
              initialCreatedTo={str(raw.createdTo)}
            />
          </Suspense>
        </div>

        {/* Table */}
        <Suspense fallback={<TableSkeleton />}>
          <RequestsTable requests={result.data as never} />
        </Suspense>

        {/* Pagination */}
        <div className="mt-2 bg-paper rounded-b-card border border-t-0 border-line-soft px-4 py-3">
          <Suspense>
            <PaginationBar pagination={result.pagination} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
