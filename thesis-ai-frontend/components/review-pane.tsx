"use client"

import { BookOpen, Search } from "lucide-react"
import type { PaperSource } from "@/lib/types"
import type { SearchHistoryItem } from "@/lib/api"
import { SAMPLE_QUERIES } from "@/lib/sample-queries"
import { SaveResearchButton } from "@/components/save-research-button"
import { ReviewMarkdown } from "./review-markdown"
import { ReviewSkeleton } from "./skeletons"

interface ReviewPaneProps {
  review: string
  papers: PaperSource[]
  activeId: string | null
  loading: boolean
  progressStage: string
  coldStart: boolean
  stopped: boolean
  hasSubmittedQuery: boolean
  searchHistory: SearchHistoryItem[]
  searchHistoryLoading: boolean
  searchHistoryError: string | null
  onCite: (id: string) => void
  onSuggestionSelect: (query: string) => void
  saved: boolean
  saving: boolean
  saveDisabled: boolean
  onSave: () => void
}

export function ReviewPane({
  review,
  papers,
  activeId,
  loading,
  progressStage,
  coldStart,
  stopped,
  hasSubmittedQuery,
  searchHistory,
  searchHistoryLoading,
  searchHistoryError,
  onCite,
  onSuggestionSelect,
  saved,
  saving,
  saveDisabled,
  onSave,
}: ReviewPaneProps) {
  return (
    <section aria-label="Literature review" className="flex h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-200 bg-white/80 px-4 py-3 backdrop-blur-md sm:px-8 sm:py-4">
        <BookOpen className="h-4 w-4 text-gray-400" aria-hidden="true" />
        <h2 className="min-w-0 flex-1 text-sm font-semibold text-gray-900">Literature Review</h2>
        <SaveResearchButton saved={saved} saving={saving} disabled={saveDisabled} onSave={onSave} />
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-6 sm:px-8 sm:py-8">
          {loading ? (
            <ReviewSkeleton stage={progressStage} coldStart={coldStart} />
          ) : review.trim() ? (
            <>
              {stopped ? <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">Stopped — partial review retained.</p> : null}
              <ReviewMarkdown review={review} papers={papers} activeId={activeId} onCite={onCite} />
              <p className="mt-10 border-t border-gray-100 pt-4 text-xs text-gray-500">
                Click any citation to highlight its source on the right.
              </p>
            </>
          ) : !hasSubmittedQuery ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Start with a research question</h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600">Search a topic, explore a cited review, then verify every claim against its source.</p>
              </div>
              <ol className="grid gap-2 sm:grid-cols-3">
                {[
                  "Search a topic",
                  "Read the cited review",
                  "Click citations to verify sources",
                ].map((step, index) => (
                  <li key={step} className="flex items-start gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5 text-xs leading-relaxed text-gray-700">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-luxcie-sage-soft text-xs font-semibold text-luxcie-ink">{index + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
              {searchHistoryLoading ? (
                <p role="status" className="text-xs text-gray-500">Loading your recent searches...</p>
              ) : searchHistoryError ? (
                <p role="status" className="text-xs text-rose-700">{searchHistoryError}</p>
              ) : searchHistory.length > 0 ? (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold text-gray-700">Your recent searches</h4>
                  <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
                    {searchHistory.slice(0, 5).map((item) => (
                      <li key={item.id}>
                        <button type="button" onClick={() => onSuggestionSelect(item.query)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-gray-700 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-luxcie-sage">
                          <Search className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{item.query}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div>
                <h4 className="mb-2 text-xs font-semibold text-gray-700">Try an example topic</h4>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_QUERIES.map((query) => (
                    <button
                      key={query}
                      type="button"
                      onClick={() => onSuggestionSelect(query)}
                      className="rounded-full border border-luxcie-sage/25 bg-luxcie-sage-soft px-3 py-2 text-xs font-medium text-luxcie-ink transition hover:border-luxcie-sage/50 hover:bg-luxcie-sage/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage"
                    >
                      {query}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              {stopped ? <p role="status" className="mb-3 text-xs font-medium text-amber-800">Search stopped.</p> : null}
              <p className="text-sm font-medium text-gray-900">No review generated</p>
              <p className="mt-1 text-xs text-gray-600">Try a different research question to find sources and generate a review.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
