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

  return (
    <div className="flex items-center justify-between gap-4 pt-2 text-sm text-gray-600">
      <span className="text-gray-500">
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="rounded-md p-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Page number buttons — show at most 7 */}
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
          .reduce<(number | 'gap')[]>((acc, p, i, arr) => {
            if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('gap')
            acc.push(p)
            return acc
          }, [])
          .map((p, i) =>
            p === 'gap' ? (
              <span key={`gap-${i}`} className="px-1">…</span>
            ) : (
              <button
                key={p}
                onClick={() => goTo(p as number)}
                className={`min-w-[2rem] rounded-md px-2 py-1 text-sm font-medium ${
                  p === page
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                {p}
              </button>
            ),
          )}

        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="rounded-md p-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
