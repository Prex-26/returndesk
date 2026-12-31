import { type LucideIcon } from 'lucide-react'

export function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  accent,
}: {
  label: string
  value: number
  description: string
  icon: LucideIcon
  accent?: string
}) {
  return (
    <div className="rounded-card border border-line-soft bg-paper p-5 shadow-s flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-neutral-800">{label}</span>
        <span className={`h-8 w-8 rounded-badge flex items-center justify-center ${accent ?? 'bg-surface'}`}>
          <Icon className="h-4 w-4 text-ink-muted" />
        </span>
      </div>
      <div>
        <p className="text-3xl font-bold text-ink tabular-nums">{value.toLocaleString()}</p>
        <p className="mt-1 text-xs text-ink-muted">{description}</p>
      </div>
    </div>
  )
}
