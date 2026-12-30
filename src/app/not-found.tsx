import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center bg-paper px-4">
      <div className="h-1 w-10 rounded-full bg-brand mb-2" />
      <h1 className="text-5xl font-semibold text-ink">404</h1>
      <p className="text-ink-muted text-sm">That page doesn&apos;t exist.</p>
      <Link href="/" className="mt-2 text-sm text-blue hover:underline underline-offset-2 font-medium">
        ← Back to dashboard
      </Link>
    </div>
  )
}
