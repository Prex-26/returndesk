'use client'
import { useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { CalendarDays, ChevronDown, RefreshCw } from 'lucide-react'
import { type RangePreset } from '@/lib/dal/analytics'

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: 'today',     label: 'Today' },
  { value: 'last7',     label: 'Last 7 days' },
  { value: 'last14',    label: 'Last 14 days' },
  { value: 'last30',    label: 'Last 30 days' },
  { value: 'last90',    label: 'Last 90 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'custom',    label: 'Custom range' },
]

export function DateRangePicker() {
  const router   = useRouter()
  const pathname = usePathname()
  const params   = useSearchParams()

  const currentRange = (params.get('range') ?? 'last30') as RangePreset
  const currentFrom  = params.get('from') ?? ''
  const currentTo    = params.get('to')   ?? ''

  const [open, setOpen]       = useState(false)
  const [customFrom, setFrom] = useState(currentFrom)
  const [customTo,   setTo]   = useState(currentTo)
  const [showCustom, setShowCustom] = useState(currentRange === 'custom')

  const currentLabel = PRESETS.find(p => p.value === currentRange)?.label ?? 'Last 30 days'
  const displayLabel =
    currentRange === 'custom' && currentFrom && currentTo
      ? `${currentFrom} → ${currentTo}`
      : currentLabel

  function pick(range: RangePreset) {
    if (range === 'custom') {
      setShowCustom(true)
      return
    }
    setShowCustom(false)
    setOpen(false)
    const p = new URLSearchParams({ range })
    router.push(`${pathname}?${p}`)
  }

  function applyCustom() {
    if (!customFrom || !customTo || customFrom > customTo) return
    setOpen(false)
    const p = new URLSearchParams({ range: 'custom', from: customFrom, to: customTo })
    router.push(`${pathname}?${p}`)
  }

  return (
    <div className="flex items-center gap-2">
      {/* Refresh */}
      <button
        onClick={() => router.refresh()}
        className="h-9 w-9 inline-flex items-center justify-center rounded-btn border border-line bg-paper text-ink-muted hover:text-ink hover:bg-surface transition-colors"
        title="Refresh data"
        aria-label="Refresh analytics"
      >
        <RefreshCw className="h-4 w-4" />
      </button>

      {/* Range picker */}
      <div className="relative">
        <button
          onClick={() => setOpen(o => !o)}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-btn border border-line bg-paper text-sm text-ink hover:bg-surface transition-colors shadow-s"
        >
          <CalendarDays className="h-4 w-4 text-ink-muted" />
          <span className="max-w-[180px] truncate">{displayLabel}</span>
          <ChevronDown className={`h-3.5 w-3.5 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />

            {/* Dropdown */}
            <div className="absolute right-0 top-full mt-1 z-20 w-56 rounded-card border border-line-soft bg-paper shadow-m overflow-hidden">
              {PRESETS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => pick(value)}
                  className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                    currentRange === value && value !== 'custom'
                      ? 'bg-brand text-ink font-medium'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  {label}
                </button>
              ))}

              {/* Custom date inputs */}
              {showCustom && (
                <div className="border-t border-line-soft p-3 space-y-2">
                  <div>
                    <label className="block text-xs text-ink-muted mb-1">From</label>
                    <input
                      type="date"
                      value={customFrom}
                      onChange={e => setFrom(e.target.value)}
                      max={customTo || undefined}
                      className="w-full rounded-btn border border-line px-2 py-1.5 text-sm text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-muted mb-1">To</label>
                    <input
                      type="date"
                      value={customTo}
                      onChange={e => setTo(e.target.value)}
                      min={customFrom || undefined}
                      className="w-full rounded-btn border border-line px-2 py-1.5 text-sm text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                  <button
                    onClick={applyCustom}
                    disabled={!customFrom || !customTo || customFrom > customTo}
                    className="w-full h-8 rounded-btn bg-brand text-ink text-sm font-semibold hover:bg-brand-hover disabled:opacity-40 transition-colors"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
