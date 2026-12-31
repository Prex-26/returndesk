'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus, BarChart3, Inbox } from 'lucide-react'

const NAV = [
  { href: '/',          label: 'Requests',  icon: Inbox,      match: (p: string) => p === '/' || p.startsWith('/requests') },
  { href: '/analytics', label: 'Analytics', icon: BarChart3,   match: (p: string) => p.startsWith('/analytics') },
]

export function AppHeader() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-20 h-14 bg-paper border-b border-line-soft flex items-center px-4 sm:px-6 shadow-s gap-4 sm:gap-6">
      {/* Brand */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="h-5 w-1.5 rounded-full bg-brand" aria-hidden />
        <span className="font-semibold text-[15px] text-ink tracking-tight">ReturnDesk</span>
      </div>

      {/* Navigation */}
      <nav className="flex items-center gap-1 flex-1" aria-label="Main navigation">
        {NAV.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname)
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand text-ink'
                  : 'text-neutral-800 hover:text-ink hover:bg-surface'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* New request */}
      <Link
        href="/requests/new"
        className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 sm:px-4 rounded-btn bg-brand text-ink text-sm font-semibold shadow-cta hover:bg-brand-hover transition-colors"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">New request</span>
      </Link>
    </header>
  )
}
