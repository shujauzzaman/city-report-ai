// Grey placeholder blocks shown while data loads
export function Skeleton({ className = '' }) {
  return <div className={`bg-gray-100 rounded-md animate-pulse ${className}`} />
}

export function ComplaintCardSkeleton({ count = 3 }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="card p-4 flex gap-4">
      <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2 py-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
    </div>
  ))
}
