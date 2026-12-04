// Loading placeholders shown instantly while a page's data loads.
// Shapes match the real pages so nothing jumps when the content arrives.

function Block({ className = '' }: { className?: string }) {
  return <div className={`rounded-lg bg-[#E9EDF4] motion-safe:animate-pulse ${className}`} />
}

function Busy({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

export function StageListSkeleton() {
  return (
    <Busy label="Loading list…">
      <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-5xl">
        <Block className="h-7 w-40 mb-2" />
        <Block className="h-4 w-72 mb-6" />
        <Block className="h-11 w-full rounded-xl mb-4" />
        <div className="bg-white rounded-2xl border border-[#E5E9F2] divide-y divide-[#EEF1F6]">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <Block className="w-7 h-7 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Block className="h-4 w-40" />
                <Block className="h-3 w-64" />
              </div>
              <Block className="h-8 w-28 hidden sm:block" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  )
}

export function DashboardSkeleton() {
  return (
    <Busy label="Loading dashboard…">
      <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-6xl">
        <Block className="h-7 w-40 mb-2" />
        <Block className="h-4 w-64 mb-6" />
        <Block className="h-11 w-96 max-w-full rounded-xl mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E5E9F2] p-5 space-y-3">
              <Block className="h-4 w-24" />
              <Block className="h-8 w-12" />
              <Block className="h-3 w-28" />
            </div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E5E9F2] p-6">
              <Block className="h-5 w-36 mb-6" />
              <Block className="h-7 w-full mb-4" />
              <Block className="h-20 w-full" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  )
}

export function PageSkeleton() {
  return (
    <Busy label="Loading…">
      <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-4xl">
        <Block className="h-3 w-32 mb-5" />
        <Block className="h-7 w-48 mb-2" />
        <Block className="h-4 w-80 max-w-full mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E5E9F2] p-6 space-y-3">
              <Block className="h-5 w-40" />
              <Block className="h-4 w-full" />
              <Block className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  )
}
