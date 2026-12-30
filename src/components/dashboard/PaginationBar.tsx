'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type PaginationMeta } from '@/lib/types'

export function PaginationBar({ pagination }: { pagination: PaginationMeta }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { page, totalPages, total, pageSize } = pagination

  function goTo(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  if (total === 0) return null

  const chevronClass =
    'rounded-btn h-9 w-9 inline-flex items-center justify-center hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 transition-colors border border-line'

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
    .reduce<(number | 'gap')[]>((acc, p, i, arr) => {
      if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('gap')
      acc.push(p)
      return acc
    }, [])

  return (
    <div className="flex items-center justify-between gap-4 pt-2 text-sm">
      <span className="text-xs text-ink-muted tabular-nums">{from}–{to} of {total}</span>

      {/* Full numbers on sm+ */}
      <div className="hidden sm:flex items-center gap-1">
        <button onClick={() => goTo(page - 1)} disabled={page <= 1} aria-label="Previous page" className={chevronClass}>
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pageNumbers.map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-neutral-700 text-xs">…</span>
          ) : (
            <button
              key={p}
              onClick={() => goTo(p as number)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
              className={`min-w-[2.25rem] h-9 rounded-btn px-2 text-sm font-medium transition-colors ${
                p === page
                  ? 'bg-brand text-ink shadow-cta'
                  : 'text-ink hover:bg-surface border border-transparent hover:border-line'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button onClick={() => goTo(page + 1)} disabled={page >= totalPages} aria-label="Next page" className={chevronClass}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Compact on mobile */}
      <div className="sm:hidden flex items-center gap-2">
        <button onClick={() => goTo(page - 1)} disabled={page <= 1} aria-label="Previous page" className={chevronClass}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm text-ink tabular-nums font-medium">{page} / {totalPages}</span>
        <button onClick={() => goTo(page + 1)} disabled={page >= totalPages} aria-label="Next page" className={chevronClass}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
