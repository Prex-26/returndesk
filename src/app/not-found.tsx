import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-4xl font-bold text-gray-900">404</h1>
      <p className="text-gray-600">That page doesn&apos;t exist.</p>
      <Link href="/" className="text-sm text-blue-600 hover:underline">← Back to dashboard</Link>
    </div>
  )
}
