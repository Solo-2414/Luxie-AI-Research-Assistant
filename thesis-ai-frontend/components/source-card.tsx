"use client"

import { forwardRef } from "react"
import { ExternalLink, Quote } from "lucide-react"
import type { PaperSource } from "@/lib/types"
import { RECENT_YEARS } from "@/lib/constants"
import { formatAuthors } from "@/lib/citations"
import { cn } from "@/lib/utils"

interface SourceCardProps {
  paper: PaperSource
  index: number
  active: boolean
  referenceCount: number
  currentYear: number
  onCite: () => void
  onShowCitingPapers: () => void
}

export const SourceCard = forwardRef<HTMLElement, SourceCardProps>(function SourceCard(
  { paper, index, active, referenceCount, currentYear, onCite, onShowCitingPapers },
  ref,
) {
  const sourceBadgeClass = {
    "Semantic Scholar": "border-blue-200 bg-blue-100 text-blue-800",
    OpenAlex: "border-emerald-200 bg-emerald-100 text-emerald-800",
    arXiv: "border-red-200 bg-red-100 text-red-800",
  }[paper.source ?? ""] ?? "border-gray-200 bg-gray-100 text-gray-700"

  return (
    <article
      ref={ref}
      aria-current={active ? "true" : undefined}
      className={cn(
        "luxcie-fade-up scroll-mt-4 rounded-xl border bg-white p-4 transition-all duration-200 hover:-translate-y-0.5",
        active
          ? "border-luxcie-sage/50 shadow-sm ring-2 ring-luxcie-sage/15"
          : "border-gray-200 hover:border-gray-400 hover:shadow-sm",
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-gray-100 text-[0.7rem] font-semibold text-gray-500">
          {index + 1}
        </span>
        <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[0.7rem] font-medium text-gray-600">
          {paper.year ?? "n.d."}
        </span>
        <span className={cn("max-w-full truncate rounded-full border px-2 py-0.5 text-[0.7rem] font-medium", sourceBadgeClass)} title={paper.source ?? "Unknown source"}>
          {paper.source ?? "Unknown source"}
        </span>
        <span className={cn(
          "rounded-full border px-2 py-0.5 text-[0.7rem] font-medium",
          paper.year !== null && paper.year >= currentYear - RECENT_YEARS
            ? "border-green-200 bg-green-50 text-green-700"
            : "border-gray-200 bg-gray-100 text-gray-500",
        )}>
          {paper.year === null ? "Year unknown" : paper.year >= currentYear - RECENT_YEARS ? `Last ${RECENT_YEARS} yrs` : "Older"}
        </span>
        {paper.field ? (
          <span className="rounded-full border border-luxcie-sage/20 bg-luxcie-sage-soft px-2 py-0.5 text-[0.7rem] font-medium text-luxcie-ink">
            {paper.field}
          </span>
        ) : null}
      </div>

      <h3 className="mt-3 break-words text-pretty text-sm font-semibold leading-snug text-gray-900">{paper.title}</h3>
      <p className="mt-1 break-words text-xs text-gray-500">{formatAuthors(paper.authors)}</p>

      <p className="mt-3 break-words text-sm leading-relaxed text-gray-600">{paper.summary}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-gray-50 px-2 text-xs text-gray-500">
          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          {`Cited ${referenceCount}× in review`}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onShowCitingPapers} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-luxcie-sage/25 bg-luxcie-sage-soft px-2.5 text-xs font-medium text-luxcie-ink transition-colors hover:border-luxcie-sage/50 hover:bg-luxcie-sage/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage">
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
            {`Cited by ${paper.citationCount ?? 0} papers`}
          </button>
          <button type="button" onClick={onCite} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-gray-200 px-2.5 text-xs font-medium text-gray-700 transition-colors hover:border-luxcie-sage/50 hover:text-luxcie-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage">
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
            Cite
          </button>
          {paper.url ? (
            <a
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-luxcie-sage transition-colors hover:bg-luxcie-sage-soft hover:text-luxcie-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-1"
            >
              View paper
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : <span className="text-xs text-gray-400">No link available</span>}
        </div>
      </div>
    </article>
  )
})
