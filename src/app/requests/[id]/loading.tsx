export default function Loading() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="h-14 bg-paper border-b border-line-soft" />
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 h-4 w-24 animate-pulse rounded-full bg-[#eaeaea]" />
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="h-7 w-44 animate-pulse rounded-btn bg-[#eaeaea]" />
            <div className="mt-2 h-3 w-32 animate-pulse rounded-full bg-[#eaeaea]" />
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-5 md:col-span-2">
            <div className="h-56 animate-pulse rounded-card bg-[#eaeaea]" />
            <div className="h-32 animate-pulse rounded-card bg-[#eaeaea]" />
          </div>
          <div className="h-32 animate-pulse rounded-card bg-[#eaeaea]" />
        </div>
      </div>
    </div>
  )
}
