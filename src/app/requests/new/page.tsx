import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { CreateRequestForm } from '@/components/requests/CreateRequestForm'
import { AppHeader } from '@/components/AppHeader'

export const metadata = { title: 'New Return Request — ReturnDesk' }

export default function NewRequestPage() {
  return (
    <div className="min-h-screen bg-surface">
      <AppHeader />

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
