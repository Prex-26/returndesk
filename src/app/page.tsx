import { Suspense } from 'react'
import { listRequests } from '@/lib/dal/requests'
import { ListRequestsSchema } from '@/lib/validation'
import { AppHeader } from '@/components/AppHeader'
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
        <div key={i} className="h-12 border-b border-line-soft px-4 flex items-center" style={{ opacity: 1 - i * 0.08 }}>
          <div className="h-3 w-24 animate-pulse rounded-full bg-[#eaeaea]" />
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
  const result = await listRequests(query)

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Suspense>
            <SearchAndFilters
              initialQ={str(raw.q)}
              initialStatus={str(raw.status)}
              initialReason={str(raw.reason)}
              initialCreatedFrom={str(raw.createdFrom)}
              initialCreatedTo={str(raw.createdTo)}
            />
          </Suspense>
        </div>

        <Suspense fallback={<TableSkeleton />}>
          <RequestsTable requests={result.data as never} />
        </Suspense>

        <div className="mt-4">
          <Suspense>
            <PaginationBar pagination={result.pagination} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
