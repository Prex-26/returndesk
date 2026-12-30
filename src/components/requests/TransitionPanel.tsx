'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { type ReturnStatus, type Resolution, getAllowedTransitions, RESOLUTION_LABELS, STATUS_LABELS } from '@/lib/types'

const RESOLUTION_OPTIONS = Object.keys(RESOLUTION_LABELS) as Resolution[]

const inputCls =
  'w-full rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors min-h-[2.5rem]'

const labelCls = 'block text-xs font-medium text-ink-muted mb-1'

export function TransitionPanel({
  requestId,
  currentStatus,
}: {
  requestId: string
  currentStatus: ReturnStatus
}) {
  const router = useRouter()
  const allowed = getAllowedTransitions(currentStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resolution, setResolution] = useState<Resolution | ''>('')
  const [refundAmount, setRefundAmount] = useState('')

  if (allowed.length === 0) return null

  async function transition(status: ReturnStatus) {
    setError(null)
    if (status === 'APPROVED') {
      if (!resolution) { setError('Select a resolution before approving.'); return }
      if (resolution === 'REFUND' && (!refundAmount || parseFloat(refundAmount) <= 0)) {
        setError('Enter a positive refund amount for Refund resolution.'); return
      }
    }
    setLoading(true)
    try {
      const body: Record<string, unknown> = { status }
      if (status === 'APPROVED' && resolution) {
        body.resolution = resolution
        if (resolution === 'REFUND') body.refundAmount = parseFloat(refundAmount)
      }
      const res = await fetch(`/api/requests/${requestId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        router.refresh()
      } else {
        const data = await res.json().catch(() => null)
        setError(data?.error?.message ?? 'Transition failed.')
      }
    } catch {
      setError('Network error.')
    } finally {
      setLoading(false)
    }
  }

  const needsApproval = allowed.includes('APPROVED')

  return (
    <section className="rounded-card border border-line-soft bg-paper shadow-s p-5">
      <h2 className="mb-4 text-sm font-semibold text-ink">Actions</h2>

      {error && (
        <div role="alert" className="mb-4 rounded-btn bg-danger-bg px-3 py-2.5 text-sm text-danger-strong ring-1 ring-danger/20">
          {error}
        </div>
      )}

      {/* Approval form */}
      {needsApproval && (
        <div className="mb-4 rounded-btn bg-surface p-4">
          <p className="mb-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Approval details</p>
          <div className="space-y-3">
            <div>
              <label htmlFor="resolution" className={labelCls}>Resolution</label>
              <select
                id="resolution"
                value={resolution}
                onChange={(e) => { setResolution(e.target.value as Resolution); setRefundAmount('') }}
                className={inputCls}
              >
                <option value="">Select resolution…</option>
                {RESOLUTION_OPTIONS.map((r) => (
                  <option key={r} value={r}>{RESOLUTION_LABELS[r]}</option>
                ))}
              </select>
            </div>
            {resolution === 'REFUND' && (
              <div>
                <label htmlFor="refundAmount" className={labelCls}>Refund amount (£)</label>
                <input
                  id="refundAmount"
                  type="number"
                  min={0.01}
                  step={0.01}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className={inputCls}
                  placeholder="0.00"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transition buttons */}
      <div className="flex flex-col gap-2">
        {allowed.map((target) => {
          // Choose style per target status
          let cls = ''
          if (target === 'REJECTED') {
            cls = 'border border-[#dc3634]/30 bg-danger-bg text-danger-strong hover:bg-[#ffd5d4]'
          } else if (target === 'APPROVED') {
            cls = 'bg-brand text-ink shadow-cta hover:bg-brand-hover'
          } else if (target === 'COMPLETED') {
            cls = 'bg-ink text-paper hover:opacity-90'
          } else {
            // IN_REVIEW
            cls = 'bg-blue text-white hover:opacity-90'
          }
          return (
            <button
              key={target}
              onClick={() => transition(target)}
              disabled={loading}
              className={`w-full h-10 rounded-btn text-sm font-semibold transition-colors disabled:opacity-50 ${cls}`}
            >
              {loading ? '…' : target === 'IN_REVIEW' ? 'Start review' : `Mark as ${STATUS_LABELS[target]}`}
            </button>
          )
        })}
      </div>
    </section>
  )
}
