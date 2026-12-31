'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { type ReturnStatus, STATUS_LABELS } from '@/lib/types'

interface Props {
  total: number
  byStatus: { status: string; count: number }[]
}

export function StatusTabs({ total, byStatus }: Props) {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()
  const active      = searchParams.get('status') ?? ''

  function pick(status: string) {
    const p = new URLSearchParams(searchParams.toString())
    if (status) p.set('status', status)
    else p.delete('status')
    p.set('page', '1')
    router.push(`${pathname}?${p}`)
  }

  const tabs = [
    { value: '', label: 'All', count: total },
    ...byStatus.map(s => ({
      value: s.status,
      label: STATUS_LABELS[s.status as ReturnStatus] ?? s.status,
      count: s.count,
    })),
  ]

  return (
    <div className="flex items-end gap-0 overflow-x-auto scrollbar-none border-b border-line-soft">
      {tabs.map(tab => {
        const isActive = active === tab.value
        return (
          <button
            key={tab.value}
            onClick={() => pick(tab.value)}
            className={`relative flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors
              ${isActive
                ? 'text-ink border-b-2 border-brand'
                : 'text-neutral-800 hover:text-ink border-b-2 border-transparent'
              }`}
          >
            {tab.label}
            <span
              className={`inline-flex items-center justify-center rounded-full text-xs px-1.5 min-w-[1.25rem] h-5 font-medium tabular-nums
                ${isActive ? 'bg-brand text-ink' : 'bg-surface-2 text-neutral-800'}`}
            >
              {tab.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
