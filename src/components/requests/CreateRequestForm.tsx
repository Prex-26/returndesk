'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { REASON_LABELS, type ReturnReason } from '@/lib/types'

const REASONS = Object.keys(REASON_LABELS) as ReturnReason[]

const inputCls =
  'w-full rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder-neutral-700 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors min-h-[2.5rem]'

const labelCls = 'block text-xs font-medium text-ink-muted mb-1'

export function CreateRequestForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    orderNumber: '',
    orderItemId: '',
    itemName: '',
    quantity: '1',
    reason: '' as ReturnReason | '',
    issueDescription: '',
  })

  function set(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.customerEmail.trim()) { setError('Email is required.'); return }
    if (!form.customerPhone.trim()) { setError('Phone number is required.'); return }
    if (!form.reason) { setError('Please select a return reason.'); return }
    const qty = parseInt(form.quantity, 10)
    if (!qty || qty < 1) { setError('Quantity must be a positive whole number.'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.customerName,
          customerEmail: form.customerEmail,
          customerPhone: form.customerPhone,
          issueDescription: form.issueDescription || undefined,
          orderNumber: form.orderNumber,
          orderItemId: form.orderItemId,
          itemName: form.itemName,
          quantity: qty,
          reason: form.reason,
        }),
      })
      if (res.status === 201) {
        const data = await res.json()
        router.push(`/requests/${data.id}`)
      } else {
        const body = await res.json().catch(() => null)
        setError(body?.error?.message ?? 'Failed to create request. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error && (
        <div role="alert" className="rounded-btn bg-danger-bg px-4 py-3 text-sm text-danger-strong ring-1 ring-danger/20">
          {error}
        </div>
      )}

      {/* Customer information */}
      <fieldset className="rounded-card border border-line-soft bg-paper p-5 shadow-s">
        <legend className="mb-4 text-sm font-semibold text-ink">Customer information</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="customerName" className={labelCls}>
              Full name <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="customerName" required value={form.customerName} onChange={(e) => set('customerName', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="customerEmail" className={labelCls}>
              Email <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="customerEmail" type="email" required value={form.customerEmail} onChange={(e) => set('customerEmail', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="customerPhone" className={labelCls}>
              Phone <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="customerPhone" type="tel" required value={form.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} className={inputCls} />
          </div>
        </div>
      </fieldset>

      {/* Order details */}
      <fieldset className="rounded-card border border-line-soft bg-paper p-5 shadow-s">
        <legend className="mb-4 text-sm font-semibold text-ink">Order details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="orderNumber" className={labelCls}>
              Order number <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="orderNumber" required value={form.orderNumber} onChange={(e) => set('orderNumber', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="orderItemId" className={labelCls}>
              Order item ID <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="orderItemId" required value={form.orderItemId} onChange={(e) => set('orderItemId', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="itemName" className={labelCls}>
              Item name <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="itemName" required value={form.itemName} onChange={(e) => set('itemName', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="quantity" className={labelCls}>
              Quantity <span aria-hidden className="text-danger">*</span>
            </label>
            <input id="quantity" required type="number" min={1} step={1} value={form.quantity} onChange={(e) => set('quantity', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="reason" className={labelCls}>
              Return reason <span aria-hidden className="text-danger">*</span>
            </label>
            <select id="reason" required value={form.reason} onChange={(e) => set('reason', e.target.value)} className={inputCls}>
              <option value="">Select a reason</option>
              {REASONS.map((r) => <option key={r} value={r}>{REASON_LABELS[r]}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

      {/* Issue description */}
      <fieldset className="rounded-card border border-line-soft bg-paper p-5 shadow-s">
        <legend className="mb-3 text-sm font-semibold text-ink">Issue description</legend>
        <div>
          <label htmlFor="issueDescription" className={labelCls}>
            Describe the issue — what happened, evidence provided, etc.
          </label>
          <textarea
            id="issueDescription"
            rows={4}
            value={form.issueDescription}
            onChange={(e) => set('issueDescription', e.target.value)}
            placeholder="e.g. Customer received a cracked item. Photos shared over email confirm visible damage on the base."
            className="w-full rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder-neutral-700 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors resize-none"
          />
        </div>
      </fieldset>

      <div className="flex items-center justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="h-10 px-4 rounded-btn border border-line bg-paper text-sm font-medium text-ink hover:bg-surface transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="h-10 px-5 rounded-btn bg-brand text-ink text-sm font-semibold shadow-cta hover:bg-brand-hover disabled:opacity-50 transition-colors"
        >
          {loading ? 'Creating…' : 'Create request'}
        </button>
      </div>
    </form>
  )
}
