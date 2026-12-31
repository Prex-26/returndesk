'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { type SerializedNote, formatDateTime } from '@/lib/types'
import { StatusBadge } from '@/components/ui/StatusBadge'

export function NotesPanel({ requestId, notes }: { requestId: string; notes: SerializedNote[] }) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(`/api/requests/${requestId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: content.trim() }),
      })
      if (res.ok) {
        setContent('')
        router.refresh()
      } else {
        const body = await res.json().catch(() => null)
        setError(body?.error?.message ?? 'Failed to add note.')
      }
    } catch {
      setError('Network error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-ink">Notes</h2>

      {notes.length === 0 ? (
        <p className="mb-4 text-sm text-ink-muted">No notes yet.</p>
      ) : (
        <ol className="mb-4 space-y-2">
          {notes.map((note) => (
            <li key={note.id} className="rounded-btn bg-surface px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-xs text-neutral-800">{formatDateTime(note.createdAt)}</span>
                {note.statusAtCreation && (
                  <StatusBadge status={note.statusAtCreation} />
                )}
              </div>
              <p className="text-sm text-ink whitespace-pre-wrap">{note.content}</p>
            </li>
          ))}
        </ol>
      )}

      {error && (
        <div role="alert" className="mb-3 rounded-btn bg-danger-bg px-3 py-2 text-sm text-danger-strong ring-1 ring-danger/20">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Add a note…"
          className="flex-1 rounded-input border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder-neutral-700 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink/10 transition-colors min-h-[2.5rem]"
          aria-label="Note content"
        />
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="h-10 px-4 rounded-btn bg-brand text-ink text-sm font-semibold shadow-cta hover:bg-brand-hover disabled:opacity-40 transition-colors"
        >
          {loading ? '…' : 'Add'}
        </button>
      </form>
    </section>
  )
}
