function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-gray-100 ${className}`} />
}

export function ResearchProgress({ stage, coldStart }: { stage: string; coldStart: boolean }) {
  const message = stage === "writing"
    ? "Writing your review..."
    : stage === "ranking"
      ? "Organizing the most relevant papers..."
      : "Searching OpenAlex, arXiv and Semantic Scholar..."
  return (
    <div className="space-y-1">
      <p>{message}</p>
      {coldStart ? <p className="font-normal text-gray-500">The server may be waking up, this can take up to 30 seconds on the first search.</p> : null}
    </div>
  )
}

export function ReviewSkeleton({ stage = "writing", coldStart = false }: { stage?: string; coldStart?: boolean }) {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-label="Generating literature review">
      <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-luxcie-sage" aria-hidden="true" />
        <ResearchProgress stage={stage} coldStart={coldStart} />
      </div>
      <div className="space-y-8" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Bar className="h-5 w-40" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SourceCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4" aria-hidden="true">
      <div className="flex gap-1.5">
        <Bar className="h-5 w-5" />
        <Bar className="h-5 w-12" />
        <Bar className="h-5 w-20" />
      </div>
      <Bar className="mt-3 h-4 w-full" />
      <Bar className="mt-2 h-4 w-2/3" />
      <Bar className="mt-4 h-3 w-full" />
      <Bar className="mt-2 h-3 w-5/6" />
    </div>
  )
}
