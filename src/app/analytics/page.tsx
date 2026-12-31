import { Suspense } from 'react'
import { BarChart3, Inbox, CheckCircle, Archive } from 'lucide-react'
import { AppHeader } from '@/components/AppHeader'
import { DateRangePicker } from '@/components/analytics/DateRangePicker'
import { MetricCard } from '@/components/analytics/MetricCard'
import { StatusBarChart } from '@/components/analytics/StatusBarChart'
import { ReasonDonutChart } from '@/components/analytics/ReasonDonutChart'
import { ActivityLineChart } from '@/components/analytics/ActivityLineChart'
import { getAnalytics, computeDateRange, type RangePreset } from '@/lib/dal/analytics'

export const metadata = { title: 'Analytics — ReturnDesk' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line-soft bg-paper shadow-s overflow-hidden">
      <div className="px-5 py-4 border-b border-line-soft">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw   = await searchParams
  const range = (str(raw.range) ?? 'last30') as RangePreset
  const from  = str(raw.from)
  const to    = str(raw.to)

  const { from: fromDate, to: toDate } = computeDateRange(range, from, to)
  const data = await getAnalytics(fromDate, toDate)

  // The from/to strings to pass to chart click handlers
  const rangeFrom = data.range.from
  const rangeTo   = data.range.to

  return (
    <div className="min-h-screen bg-surface">
      <AppHeader />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Page header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-ink sm:text-2xl">Analytics</h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              {data.range.from} → {data.range.to}
            </p>
          </div>
          {/* DateRangePicker is a client component — wrap in Suspense */}
          <Suspense fallback={<div className="h-9 w-44 animate-pulse rounded-btn bg-[#eaeaea]" />}>
            <DateRangePicker />
          </Suspense>
        </div>

        {/* Summary metric cards */}
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <MetricCard
            label="Total requests"
            value={data.summary.total}
            description="All requests in period"
            icon={BarChart3}
            accent="bg-blue-soft"
          />
          <MetricCard
            label="Open"
            value={data.summary.open}
            description="Awaiting action"
            icon={Inbox}
            accent="bg-blue-soft"
          />
          <MetricCard
            label="Approved"
            value={data.summary.approved}
            description="Resolutions confirmed"
            icon={CheckCircle}
            accent="bg-success-bg"
          />
          <MetricCard
            label="Completed"
            value={data.summary.completed}
            description="Fully closed out"
            icon={Archive}
            accent="bg-[#f0f0f0]"
          />
        </div>

        {/* Status distribution — full width */}
        <div className="mb-6">
          <ChartCard title="Status distribution — click a bar to view matching requests">
            <StatusBarChart
              data={data.statusCounts}
              createdFrom={rangeFrom}
              createdTo={rangeTo}
            />
          </ChartCard>
        </div>

        {/* Reason donut + Activity line — side by side on large screens */}
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Return reasons — click a segment to filter requests">
            <ReasonDonutChart
              data={data.reasonCounts}
              createdFrom={rangeFrom}
              createdTo={rangeTo}
            />
          </ChartCard>

          <ChartCard title="Request activity over time — click a point to see that day's requests">
            <ActivityLineChart data={data.dailyCounts} />
          </ChartCard>
        </div>
      </div>
    </div>
  )
}
