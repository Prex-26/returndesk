export default function Loading() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="h-14 bg-paper border-b border-line-soft" />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="h-7 w-32 animate-pulse rounded-btn bg-[#eaeaea]" />
          <div className="h-9 w-44 animate-pulse rounded-btn bg-[#eaeaea]" />
        </div>
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 animate-pulse rounded-card bg-[#eaeaea]" />)}
        </div>
        <div className="mb-6 h-72 animate-pulse rounded-card bg-[#eaeaea]" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-card bg-[#eaeaea]" />
          <div className="h-72 animate-pulse rounded-card bg-[#eaeaea]" />
        </div>
      </div>
    </div>
  )
}
