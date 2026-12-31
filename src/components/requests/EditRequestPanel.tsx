'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { type SerializedRequest, type ReturnReason, REASON_LABELS } from '@/lib/types'
import { Pencil, X } from 'lucide-react'

const REASONS = Object.keys(REASON_LABELS) as ReturnReason[]

const inputCls =
  'w-full rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder-neutral-700 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors min-h-[2.5rem]'

const labelCls = 'block text-xs font-medium text-ink-muted mb-1'

export function EditRequestPanel({ request }: { request: SerializedRequest }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    customerName: request.customerName,
    customerEmail: request.customerEmail ?? '',
    customerPhone: request.customerPhone ?? '',
    orderNumber: request.orderNumber,
    orderItemId: request.orderItemId,
    itemName: request.itemName,
    quantity: String(request.quantity),
    reason: request.reason,
    issueDescription: request.issueDescription ?? '',
  })

  function set(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const qty = parseInt(form.quantity, 10)
    if (!qty || qty < 1) { setError('Quantity must be a positive whole number.'); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.customerName || undefined,
          customerEmail: form.customerEmail || null,
          customerPhone: form.customerPhone || null,
          orderNumber: form.orderNumber || undefined,
          orderItemId: form.orderItemId || undefined,
          itemName: form.itemName || undefined,
          quantity: qty,
          reason: form.reason,
          issueDescription: form.issueDescription || null,
        }),
      })
      if (res.ok) {
        setOpen(false)
        router.refresh()
      } else {
        const body = await res.json().catch(() => null)
        setError(body?.error?.message ?? 'Failed to update request.')
      }
    } catch {
      setError('Network error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-card border border-line-soft bg-paper shadow-s">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
        <h2 className="text-sm font-semibold text-ink">Request details</h2>
        {!open ? (
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs font-medium text-blue hover:text-[#1d4d8a] transition-colors">
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        ) : (
          <button onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors">
            <X className="h-3.5 w-3.5" /> Cancel
          </button>
        )}
      </div>

      {!open ? (
        <>
        <dl className="divide-y divide-line-soft text-sm">
          {[
            ['Customer', request.customerName],
            ['Email', request.customerEmail ?? '—'],
            ['Phone', request.customerPhone ?? '—'],
            ['Order', request.orderNumber],
            ['Item ID', request.orderItemId],
            ['Item name', request.itemName],
            ['Quantity', request.quantity],
            ['Reason', REASON_LABELS[request.reason]],
          ].map(([label, value]) => (
            <div key={String(label)} className="flex px-5 py-2.5 gap-4">
              <dt className="w-24 flex-shrink-0 text-xs text-neutral-800 pt-0.5">{label}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {/* Issue description — shown below the fields when present */}
        {request.issueDescription && (
          <div className="border-t border-line-soft px-5 py-4">
            <p className="text-xs font-medium text-neutral-800 mb-1.5">Issue description</p>
            <p className="text-sm text-ink whitespace-pre-wrap">{request.issueDescription}</p>
          </div>
        )}
        </>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div role="alert" className="rounded-btn bg-danger-bg px-4 py-3 text-sm text-danger-strong ring-1 ring-danger/20">
              {error}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['customerName', 'Full name', 'text'],
              ['customerEmail', 'Email', 'email'],
              ['customerPhone', 'Phone', 'tel'],
              ['orderNumber', 'Order number', 'text'],
              ['orderItemId', 'Order item ID', 'text'],
              ['itemName', 'Item name', 'text'],
              ['quantity', 'Quantity', 'number'],
            ] as [keyof typeof form, string, string][]).map(([field, label, type]) => (
              <div key={field}>
                <label htmlFor={field} className={labelCls}>{label}</label>
                <input
                  id={field}
                  type={type}
                  value={form[field]}
                  onChange={(e) => set(field, e.target.value)}
                  min={field === 'quantity' ? 1 : undefined}
                  className={inputCls}
                />
              </div>
            ))}
            <div>
              <label htmlFor="reason-edit" className={labelCls}>Reason</label>
              <select id="reason-edit" value={form.reason} onChange={(e) => set('reason', e.target.value)} className={inputCls}>
                {REASONS.map((r) => <option key={r} value={r}>{REASON_LABELS[r]}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="issueDescription-edit" className={labelCls}>Issue description</label>
              <textarea
                id="issueDescription-edit"
                rows={3}
                value={form.issueDescription}
                onChange={(e) => set('issueDescription', e.target.value)}
                className="w-full rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder-neutral-700 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-10 px-4 rounded-btn border border-line bg-paper text-sm font-medium text-ink hover:bg-surface transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-4 rounded-btn bg-brand text-ink text-sm font-semibold shadow-cta hover:bg-brand-hover disabled:opacity-50 transition-colors"
            >
              {loading ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
