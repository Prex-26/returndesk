'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type PaginationMeta } from '@/lib/types'

export function PaginationBar({ pagination }: { pagination: PaginationMeta }) {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()
  const { page, totalPages, total, pageSize } = pagination

  function goTo(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params}`)
  }

  if (total === 0) return null

  const from = (page - 1) * pageSize + 1
  const to   = Math.min(page * pageSize, total)

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
    .reduce<(number | 'gap')[]>((acc, p, i, arr) => {
      if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('gap')
      acc.push(p)
      return acc
    }, [])

  const navBtn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-btn border border-line bg-paper text-sm font-medium text-ink hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-s'

  return (
    <div className="flex items-center justify-between pt-4 gap-4 flex-wrap">
      {/* Count */}
      <span className="text-sm text-ink-muted tabular-nums">
        {from}–{to} of {total} request{total !== 1 ? 's' : ''}
      </span>

      {/* Full page nav on sm+ */}
      <div className="hidden sm:flex items-center gap-1.5">
        <button onClick={() => goTo(page - 1)} disabled={page <= 1} className={navBtn} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>

        {pageNumbers.map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-sm text-neutral-700">…</span>
          ) : (
            <button
              key={p}
              onClick={() => goTo(p as number)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
              className={`min-w-[2.25rem] h-9 rounded-btn text-sm font-medium tabular-nums transition-colors ${
                p === page
                  ? 'bg-ink text-paper shadow-s'
                  : 'border border-line bg-paper text-ink hover:bg-surface shadow-s'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button onClick={() => goTo(page + 1)} disabled={page >= totalPages} className={navBtn} aria-label="Next page">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Compact on mobile */}
      <div className="sm:hidden flex items-center gap-2">
        <button onClick={() => goTo(page - 1)} disabled={page <= 1} className={navBtn}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm text-ink tabular-nums font-medium">{page} / {totalPages}</span>
        <button onClick={() => goTo(page + 1)} disabled={page >= totalPages} className={navBtn}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
