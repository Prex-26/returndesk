'use client'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Dot,
} from 'recharts'
import { useRouter } from 'next/navigation'
import { type DailyCount } from '@/lib/dal/analytics'

interface Props { data: DailyCount[] }

function pickLabels(dates: string[], maxLabels = 10): Set<string> {
  if (dates.length <= maxLabels) return new Set(dates)
  const step = Math.ceil(dates.length / maxLabels)
  return new Set(dates.filter((_, i) => i % step === 0 || i === dates.length - 1))
}

export function ActivityLineChart({ data }: Props) {
  const router = useRouter()
  const visibleLabels = pickLabels(data.map(d => d.date))

  // LineChart onClick fires with the chart state; extract the first active payload
  function handleClick(state: unknown) {
    const s = state as { activePayload?: { payload?: DailyCount }[] }
    const date = s?.activePayload?.[0]?.payload?.date
    if (!date) return
    router.push(`/?createdFrom=${date}&createdTo=${date}`)
  }

  if (data.every(d => d.count === 0)) {
    return <div className="flex h-[260px] items-center justify-center text-sm text-ink-muted">No requests in this period.</div>
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart
        data={data}
        margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
        onClick={handleClick}
        style={{ cursor: 'pointer' }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#eaeaea" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: '#9d9d9d' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={v => visibleLabels.has(v as string) ? (v as string).slice(5) : ''}
          interval={0}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#9d9d9d' }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          width={28}
        />
        <Tooltip
          labelFormatter={label => `Date: ${label}`}
          formatter={value => [Number(value ?? 0), 'Requests']}
          contentStyle={{ borderRadius: 8, border: '1px solid #eaeaea', fontSize: 12 }}
        />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#307fe2"
          strokeWidth={2}
          dot={<Dot r={3} fill="#307fe2" />}
          activeDot={{ r: 5, fill: '#ffd100', stroke: '#307fe2', strokeWidth: 2, style: { cursor: 'pointer' } }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
