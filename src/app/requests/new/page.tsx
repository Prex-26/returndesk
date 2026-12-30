import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { CreateRequestForm } from '@/components/requests/CreateRequestForm'

export const metadata = { title: 'New Return Request — ReturnDesk' }

export default function NewRequestPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Mini header */}
      <header className="sticky top-0 z-10 h-14 bg-paper border-b border-line-soft flex items-center px-4 sm:px-6 shadow-s">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1.5 rounded-full bg-brand" aria-hidden />
          <span className="font-semibold text-[15px] text-ink tracking-tight">ReturnDesk</span>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/" className="mb-5 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink transition-colors">
          <ChevronLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="mb-6 text-xl font-semibold text-ink">New return request</h1>
        <CreateRequestForm />
      </div>
    </div>
  )
}
