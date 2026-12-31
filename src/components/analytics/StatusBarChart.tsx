'use client'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import { useRouter } from 'next/navigation'
import { type StatusCount } from '@/lib/dal/analytics'
import { STATUS_LABELS, type ReturnStatus } from '@/lib/types'

const COLORS: Record<ReturnStatus, string> = {
  OPEN:       '#307fe2',
  IN_REVIEW:  '#e07a1f',
  APPROVED:   '#159616',
  REJECTED:   '#dc3634',
  COMPLETED:  '#636363',
}

interface Props {
  data: StatusCount[]
  createdFrom?: string
  createdTo?: string
}

export function StatusBarChart({ data, createdFrom, createdTo }: Props) {
  const router = useRouter()

  const chartData = data.map(d => ({ ...d, label: STATUS_LABELS[d.status] }))

  function handleClick(entry: unknown) {
    const e = entry as StatusCount
    if (!e?.status) return
    const p = new URLSearchParams({ status: e.status })
    if (createdFrom) p.set('createdFrom', createdFrom)
    if (createdTo)   p.set('createdTo',   createdTo)
    router.push(`/?${p}`)
  }

  if (data.every(d => d.count === 0)) {
    return <div className="flex h-[260px] items-center justify-center text-sm text-ink-muted">No requests in this period.</div>
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eaeaea" />
        <XAxis type="number" tick={{ fontSize: 11, fill: '#9d9d9d' }} axisLine={false} tickLine={false} />
        <YAxis
          type="category" dataKey="label" width={80}
          tick={{ fontSize: 12, fill: '#131313' }} axisLine={false} tickLine={false}
        />
        <Tooltip
          cursor={{ fill: 'rgba(0,0,0,0.04)' }}
          formatter={(value) => [Number(value ?? 0), 'Requests']}
          contentStyle={{ borderRadius: 8, border: '1px solid #eaeaea', fontSize: 12 }}
        />
        <Bar dataKey="count" radius={[0, 4, 4, 0]} style={{ cursor: 'pointer' }} onClick={handleClick}>
          {chartData.map(entry => (
            <Cell key={entry.status} fill={COLORS[entry.status]} />
          ))}
          <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: '#636363', fontVariantNumeric: 'tabular-nums' }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
