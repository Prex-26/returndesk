'use client'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useRouter } from 'next/navigation'
import { type ReasonCount } from '@/lib/dal/analytics'
import { REASON_LABELS, type ReturnReason } from '@/lib/types'

const COLORS: Record<ReturnReason, string> = {
  DAMAGED:          '#dc3634',
  WRONG_ITEM:       '#307fe2',
  SIZE_ISSUE:       '#e07a1f',
  NOT_AS_DESCRIBED: '#9d4fff',
  CHANGED_MIND:     '#159616',
}

interface Props { data: ReasonCount[]; createdFrom?: string; createdTo?: string }

export function ReasonDonutChart({ data, createdFrom, createdTo }: Props) {
  const router = useRouter()
  const total = data.reduce((s, d) => s + d.count, 0)

  const chartData = data
    .filter(d => d.count > 0)
    .map(d => ({
      ...d,
      name: REASON_LABELS[d.reason],
      pct: total > 0 ? ((d.count / total) * 100).toFixed(1) : '0.0',
    }))

  function handleClick(entry: unknown) {
    const e = entry as ReasonCount
    if (!e?.reason) return
    const p = new URLSearchParams({ reason: e.reason })
    if (createdFrom) p.set('createdFrom', createdFrom)
    if (createdTo)   p.set('createdTo',   createdTo)
    router.push(`/?${p}`)
  }

  if (total === 0) {
    return <div className="flex h-[300px] items-center justify-center text-sm text-ink-muted">No requests in this period.</div>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="name"
          cx="50%"
          cy="45%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          onClick={handleClick}
          style={{ cursor: 'pointer' }}
        >
          {chartData.map(entry => (
            <Cell key={entry.reason} fill={COLORS[entry.reason]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, _name, item) => {
            const pct = (item?.payload as { pct?: string })?.pct ?? '0'
            return [`${Number(value ?? 0)} (${pct}%)`, 'Requests']
          }}
          contentStyle={{ borderRadius: 8, border: '1px solid #eaeaea', fontSize: 12 }}
        />
        <Legend
          formatter={(value) => <span style={{ fontSize: 12, color: '#131313' }}>{value}</span>}
          wrapperStyle={{ paddingTop: 8 }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
