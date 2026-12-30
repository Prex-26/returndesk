'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'

export function DeleteButton({ requestId }: { requestId: string }) {
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/requests/${requestId}`, { method: 'DELETE' })
      if (res.status === 204) {
        router.push('/')
      } else {
        const body = await res.json().catch(() => null)
        setError(body?.error?.message ?? 'Could not remove request.')
        setConfirm(false)
      }
    } catch {
      setError('Network error.')
      setConfirm(false)
    } finally {
      setLoading(false)
    }
  }

  if (error) {
    return (
      <div role="alert" className="rounded-btn bg-danger-bg px-3 py-2 text-sm text-danger-strong ring-1 ring-danger/20">
        {error}
      </div>
    )
  }

  if (!confirm) {
    return (
      <button
        onClick={() => setConfirm(true)}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-btn border border-[#dc3634]/30 bg-danger-bg text-sm font-medium text-danger-strong hover:bg-[#ffd5d4] transition-colors"
      >
        <Trash2 className="h-4 w-4" /> Remove
      </button>
    )
  }

  return (
    <div className="inline-flex items-center gap-2 h-9 px-3 rounded-btn border border-[#dc3634]/30 bg-danger-bg">
      <span className="text-sm text-danger-strong font-medium">Remove?</span>
      <button
        onClick={handleDelete}
        disabled={loading}
        className="h-6 px-2.5 rounded-[6px] bg-danger text-white text-xs font-semibold hover:bg-danger-strong disabled:opacity-50 transition-colors"
      >
        {loading ? '…' : 'Yes'}
      </button>
      <button onClick={() => setConfirm(false)} className="text-xs text-ink-muted hover:text-ink transition-colors">
        No
      </button>
    </div>
  )
}
