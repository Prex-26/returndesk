import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { findById } from '@/lib/dal/requests'
import { AppHeader } from '@/components/AppHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ReasonBadge } from '@/components/ui/ReasonBadge'
import { NotesPanel } from '@/components/requests/NotesPanel'
import { TransitionPanel } from '@/components/requests/TransitionPanel'
import { EditRequestPanel } from '@/components/requests/EditRequestPanel'
import { DeleteButton } from '@/components/requests/DeleteButton'
import {
  type SerializedRequest,
  RESOLUTION_LABELS,
  formatDate,
  formatDateTime,
  isEditable,
  isDeletable,
  getAllowedTransitions,
} from '@/lib/types'

type Ctx = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Ctx) {
  const { id } = await params
  const req = await findById(id)
  return { title: req ? `${req.reference} — ReturnDesk` : 'Request — ReturnDesk' }
}

export default async function RequestDetailPage({ params }: Ctx) {
  const { id } = await params
  const req = await findById(id)
  if (!req) notFound()

  const serialized: SerializedRequest = {
    ...req,
    createdAt: req.createdAt instanceof Date ? req.createdAt.toISOString() : String(req.createdAt),
    updatedAt: req.updatedAt instanceof Date ? req.updatedAt.toISOString() : String(req.updatedAt),
    deletedAt: req.deletedAt
      ? req.deletedAt instanceof Date ? req.deletedAt.toISOString() : String(req.deletedAt)
      : null,
    notes: req.notes.map((n) => ({
      ...n,
      createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : String(n.createdAt),
    })),
  }

  const editable = isEditable(serialized.status)
  const deletable = isDeletable(serialized.status)
  const hasActions = getAllowedTransitions(serialized.status).length > 0

  return (
    <div className="min-h-screen bg-surface">
      <AppHeader />

      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back link */}
        <Link href="/" className="mb-5 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink transition-colors">
          <ChevronLeft className="h-4 w-4" /> Dashboard
        </Link>

        {/* Page header */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-xl font-bold text-ink">{req.reference}</h1>
              <StatusBadge status={serialized.status} />
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Created {formatDateTime(serialized.createdAt)}
              {serialized.updatedAt !== serialized.createdAt && (
                <> · Updated {formatDate(serialized.updatedAt)}</>
              )}
            </p>
          </div>
          {deletable && <DeleteButton requestId={id} />}
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Left — details + notes. When there are no actions the right column
              is absent, so expand to fill the full grid width. */}
          <div className={`space-y-5 ${hasActions ? 'md:col-span-2' : 'md:col-span-3'}`}>
            {editable ? (
              <EditRequestPanel request={serialized} />
            ) : (
              <div className="rounded-card border border-line-soft bg-paper shadow-s">
                <div className="px-5 py-4 border-b border-line-soft">
                  <h2 className="text-sm font-semibold text-ink">Request details</h2>
                </div>
                <dl className="divide-y divide-line-soft text-sm">
                  {([
                    ['Customer', req.customerName],
                    ['Email', req.customerEmail ?? '—'],
                    ['Phone', req.customerPhone ?? '—'],
                    ['Order', req.orderNumber],
                    ['Item ID', req.orderItemId],
                    ['Item name', req.itemName],
                    ['Quantity', req.quantity],
                  ] as [string, string | number][]).map(([label, value]) => (
                    <div key={label} className="flex px-5 py-2.5 gap-4">
                      <dt className="w-24 flex-shrink-0 text-xs text-neutral-800 pt-0.5">{label}</dt>
                      <dd className="text-ink">{value}</dd>
                    </div>
                  ))}
                  <div className="flex px-5 py-2.5 gap-4">
                    <dt className="w-24 flex-shrink-0 text-xs text-neutral-800 pt-0.5">Reason</dt>
                    <dd><ReasonBadge reason={serialized.reason} /></dd>
                  </div>
                </dl>
                {/* Issue description — shown when present */}
                {serialized.issueDescription && (
                  <div className="border-t border-line-soft px-5 py-4">
                    <p className="text-xs text-neutral-800 mb-1.5 font-medium">Issue description</p>
                    <p className="text-sm text-ink whitespace-pre-wrap">{serialized.issueDescription}</p>
                  </div>
                )}
              </div>
            )}

            {/* Resolution banner */}
            {serialized.resolution && (
              <div className="rounded-btn border border-[#d8ffd9] bg-success-bg px-4 py-3 text-sm">
                <p className="font-medium text-success-strong">
                  Resolution: {RESOLUTION_LABELS[serialized.resolution]}
                  {serialized.refundAmount != null && (
                    <span className="ml-2 font-semibold">
                      £{serialized.refundAmount.toFixed(2)}
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Notes */}
            <div className="rounded-card border border-line-soft bg-paper shadow-s p-5">
              <NotesPanel requestId={id} notes={serialized.notes} />
            </div>
          </div>

          {/* Right — transitions (omitted for terminal states so the left column fills the grid) */}
          {hasActions && (
            <div>
              <TransitionPanel requestId={id} currentStatus={serialized.status} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
