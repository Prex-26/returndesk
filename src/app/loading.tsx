export default function Loading() {
  return (
    <div className="min-h-screen bg-paper">
      {/* Header skeleton */}
      <div className="h-14 bg-paper border-b border-line-soft flex items-center justify-between px-6">
        <div className="h-4 w-28 animate-pulse rounded-full bg-[#eaeaea]" />
        <div className="h-9 w-24 animate-pulse rounded-btn bg-[#eaeaea]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 h-10 w-full animate-pulse rounded-btn bg-[#eaeaea]" />
        <div className="rounded-card border border-line-soft overflow-hidden">
          <div className="h-11 bg-surface" />
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 border-t border-line-soft flex items-center px-4" style={{ opacity: 1 - i * 0.08 }}>
              <div className="h-3 w-20 animate-pulse rounded-full bg-[#eaeaea]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
