"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { X } from "lucide-react"
import type { LuxcieResearchResponse } from "@/lib/types"
import { fetchSavedItem, fetchSearchHistory, saveResearch, streamResearch, ResearchApiError, type SearchHistoryItem } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import { AuthModal } from "@/components/AuthModal"
import { TransitionLink } from "@/components/TransitionLink"
import { countReferences } from "@/lib/citations"
import { formatCitation, formatBibliography, type CitationStyle, type ExportAction } from "@/lib/format-citation"
import { ResearchHeader, type ResearchFilters } from "@/components/research-header"
import { ReviewPane } from "@/components/review-pane"
import { ReviewMarkdown } from "@/components/review-markdown"
import { SourcesPane } from "@/components/sources-pane"
import { ExportFooter } from "@/components/export-footer"
import { SkeletonLoader } from "@/components/SkeletonLoader"
import { Pagination } from "@/components/Pagination"
import { getResearchErrorMessage } from "@/lib/errors"
import { DEFAULT_RESULT_LIMIT, RECENT_YEARS, SEARCH_QUERY_MAX_LENGTH } from "@/lib/constants"
import { APP_NAME } from "@/lib/config"
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar"

const EMPTY_RESPONSE: LuxcieResearchResponse = { review: "", papers: [] }
const GUEST_SEARCH_LIMIT = 3
type ActiveTab = "review" | "sources"

function areFiltersEqual(left: ResearchFilters, right: ResearchFilters): boolean {
  return left.limit === right.limit &&
    left.startYear === right.startYear &&
    left.endYear === right.endYear &&
    left.sortRecent === right.sortRecent
}

function buildExportText(data: LuxcieResearchResponse, style?: CitationStyle): string {
  if (style === "BibTeX") return formatBibliography(data.papers, style)
  const sources = data.papers.map((paper, index) => style
    ? `${index + 1}. ${formatCitation(paper, style)}`
    : `${index + 1}. ${formatCitation(paper, "APA")}\n\n${paper.summary}`
  ).join("\n\n")
  return style ? `# ${style} citations\n\n${sources}` : `# Literature Review\n\n${data.review}\n\n## Sources\n\n${sources}`
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.style.position = "fixed"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand("copy")
  textarea.remove()
  if (!copied) throw new Error("Clipboard access is unavailable")
}

export default function ResearchPage() {
  const currentYear = new Date().getFullYear()
  const defaultFilters: ResearchFilters = {
    limit: DEFAULT_RESULT_LIMIT,
    startYear: currentYear - RECENT_YEARS,
    endYear: null,
    sortRecent: false,
  }
  const [queryInput, setQueryInput] = useState("")
  const [resultQuery, setResultQuery] = useState("")
  const [data, setData] = useState<LuxcieResearchResponse>(EMPTY_RESPONSE)
  const [reviewText, setReviewText] = useState("")
  const [loading, setLoading] = useState(false)
  const [researchPending, setResearchPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ActiveTab>("review")
  const [filters, setFilters] = useState<ResearchFilters>(defaultFilters)
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([])
  const [searchHistoryLoading, setSearchHistoryLoading] = useState(true)
  const [searchHistoryError, setSearchHistoryError] = useState<string | null>(null)
  const [stopped, setStopped] = useState(false)
  const [progressStage, setProgressStage] = useState("searching")
  const [coldStart, setColdStart] = useState(false)
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [guestSearches, setGuestSearches] = useState(0)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMessage, setAuthModalMessage] = useState<string | undefined>()
  const [savedResultId, setSavedResultId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [lastSearch, setLastSearch] = useState<{ query: string; filters: ResearchFilters } | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const firstEventTimerRef = useRef<number | null>(null)
  const receivedPapersRef = useRef(false)
  const exportStatusTimeoutRef = useRef<number | null>(null)
  const saveInProgressRef = useRef(false)
  const resultVersionRef = useRef(0)
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  useEffect(() => () => {
    if (exportStatusTimeoutRef.current !== null) window.clearTimeout(exportStatusTimeoutRef.current)
    if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
  }, [])

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    const raw = localStorage.getItem("luxcie_guest_searches")
    try {
      const saved = raw ? JSON.parse(raw) as { date?: string; count?: number } : null
      const count = saved?.date === today && typeof saved.count === "number" ? saved.count : 0
      setGuestSearches(Math.min(Math.max(count, 0), GUEST_SEARCH_LIMIT))
      localStorage.setItem("luxcie_guest_searches", JSON.stringify({ date: today, count }))
    } catch {
      setGuestSearches(0)
      localStorage.setItem("luxcie_guest_searches", JSON.stringify({ date: today, count: 0 }))
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setSearchHistory([])
      setSearchHistoryError(null)
      setSearchHistoryLoading(false)
      return
    }
    const controller = new AbortController()
    setSearchHistoryError(null)
    setSearchHistoryLoading(true)
    void fetchSearchHistory(controller.signal).then((history) => {
      setSearchHistory(history.slice(0, 5))
    }).catch((historyError: unknown) => {
      if (!(historyError instanceof DOMException && historyError.name === "AbortError")) {
        setSearchHistoryError("Your search history couldn't be loaded.")
      }
    }).finally(() => {
      if (!controller.signal.aborted) setSearchHistoryLoading(false)
    })
    return () => controller.abort()
  }, [authLoading, user])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const savedId = params.get("saved")
    const initialQuery = params.get("q")?.trim()
    if (savedId) {
      if (authLoading) return
      if (!user) {
        router.replace("/login")
        return
      }
      const id = Number(savedId)
      if (!Number.isSafeInteger(id) || id < 1) {
        setError("That saved research item could not be found.")
        return
      }
      let cancelled = false
      const requestVersion = ++resultVersionRef.current
      setLoading(true)
      setError(null)
      void fetchSavedItem(id).then((item) => {
        if (cancelled || resultVersionRef.current !== requestVersion) return
        setQueryInput(item.query)
        setResultQuery(item.query)
        setData({ review: item.reviewText, papers: item.papers })
        setReviewText(item.reviewText)
        setLastSearch(null)
        setSavedResultId(item.id)
        setPage(1)
        setTotalPages(1)
        setActiveId(null)
        setActiveTab("review")
        window.history.replaceState(null, "", window.location.pathname)
      }).catch((loadError: unknown) => {
        if (!cancelled && resultVersionRef.current === requestVersion) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load saved research")
        }
      }).finally(() => {
        if (!cancelled && resultVersionRef.current === requestVersion) setLoading(false)
      })
      return () => { cancelled = true }
    }
    if (!initialQuery) return
    setQueryInput(initialQuery)
    window.history.replaceState(null, "", window.location.pathname)
  }, [authLoading, router, user])

  const openAuthModal = useCallback((message?: string) => {
    setAuthModalMessage(message)
    setAuthModalOpen(true)
  }, [])

  const referenceCounts = useMemo(() => countReferences(data.review, data.papers), [data.review, data.papers])

  const handleCitation = useCallback((id: string) => {
    setActiveId(id)
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches) {
      setActiveTab("sources")
    }
  }, [])

  const handleResearch = useCallback(async (query: string, filters: ResearchFilters, requestedPage = 1) => {
    const trimmed = query.trim().slice(0, SEARCH_QUERY_MAX_LENGTH)
    if (!trimmed) {
      return
    }
    if (
      (filters.startYear !== null && (!Number.isInteger(filters.startYear) || filters.startYear < 1900 || filters.startYear > currentYear)) ||
      (filters.endYear !== null && (!Number.isInteger(filters.endYear) || filters.endYear < 1900 || filters.endYear > currentYear)) ||
      (filters.startYear !== null && filters.endYear !== null && filters.startYear > filters.endYear)
    ) {
      setError(`Choose years from 1900 to ${currentYear}, with From no later than To.`)
      return
    }
    if (!user && !authLoading && guestSearches >= GUEST_SEARCH_LIMIT) {
      openAuthModal("You've reached today's guest limit! Sign up for free to keep researching.")
      return
    }
    setLoading(true)
    if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
    resultVersionRef.current += 1
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    firstEventTimerRef.current = window.setTimeout(() => setColdStart(true), 8000)
    receivedPapersRef.current = false
    setResearchPending(true)
    setError(null)
    setStopped(false)
    setColdStart(false)
    setProgressStage("searching")
    setFallbackMessage(null)
    setResultQuery(trimmed)
    setSavedResultId(null)
    setSaveError(null)
    setSavedNotice(false)
    setActiveId(null)
    setActiveTab("review")
    setReviewText("")
    setData(EMPTY_RESPONSE)
    setPage(requestedPage)
    setLastSearch({ query: trimmed, filters })
    try {
      await streamResearch(
        trimmed,
        filters,
        {
          onPapers: (result) => {
            if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
            firstEventTimerRef.current = null
            setColdStart(false)
            setProgressStage("writing")
            receivedPapersRef.current = true
            setLoading(false)
            setData((current) => ({
              ...current,
              papers: result.papers,
              fallbackMessage: result.fallbackMessage,
              isGuest: result.isGuest,
              totalResults: result.totalResults,
              page: result.page,
              limit: result.limit,
              totalPages: result.totalPages,
              sourceBreakdown: result.sourceBreakdown,
            }))
            setPage(result.page ?? requestedPage)
            setTotalPages(result.totalPages ?? 1)
            setFallbackMessage(result.fallbackMessage ?? null)
            if (result.isGuest && requestedPage === 1) {
              const nextCount = Math.min(guestSearches + 1, GUEST_SEARCH_LIMIT)
              const today = new Date().toISOString().slice(0, 10)
              localStorage.setItem("luxcie_guest_searches", JSON.stringify({ date: today, count: nextCount }))
              setGuestSearches(nextCount)
            }
          },
          onText: (text) => {
            if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
            firstEventTimerRef.current = null
            setColdStart(false)
            setProgressStage("writing")
            setReviewText((currentText) => {
              const nextText = currentText + text
              setData((current) => ({ ...current, review: nextText }))
              return nextText
            })
          },
          onStatus: (stage) => {
            if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
            firstEventTimerRef.current = null
            setColdStart(false)
            setProgressStage(stage)
          },
          onFirstEvent: () => {
            if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
            firstEventTimerRef.current = null
            setColdStart(false)
          },
        },
        controller.signal,
        requestedPage,
      )
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
      if (err instanceof ResearchApiError && err.status === 429 && !user) {
        openAuthModal("You've reached today's guest limit! Sign up for free to keep researching.")
        return
      }
      setError(getResearchErrorMessage(err, receivedPapersRef.current))
    } finally {
      if (firstEventTimerRef.current !== null) window.clearTimeout(firstEventTimerRef.current)
      firstEventTimerRef.current = null
      if (abortRef.current === controller) {
        abortRef.current = null
        setResearchPending(false)
        setLoading(false)
      }
    }
  }, [authLoading, currentYear, guestSearches, openAuthModal, user])

  const stopResearch = useCallback(() => {
    if (!abortRef.current) return
    setStopped(true)
    abortRef.current.abort()
  }, [])

  const handleSuggestedSearch = useCallback((query: string) => {
    setQueryInput(query)
    void handleResearch(query, filters)
  }, [filters, handleResearch])

  const handlePageChange = useCallback((nextPage: number) => {
    if (!lastSearch || nextPage < 1 || nextPage > totalPages || nextPage === page) return
    void handleResearch(lastSearch.query, lastSearch.filters, nextPage)
  }, [handleResearch, lastSearch, page, totalPages])

  const handleExport = useCallback(async (format: ExportAction) => {
    if (!user) {
      openAuthModal("Sign in or create a free account to export your research.")
      return
    }
    try {
      if (format === "copy") {
        await copyText(buildExportText(data))
        setExportStatus("Review copied")
      } else if (format === "bibtex-download") {
        const url = URL.createObjectURL(new Blob([formatBibliography(data.papers, "BibTeX")], { type: "application/x-bibtex;charset=utf-8" }))
        const link = document.createElement("a")
        link.href = url
        link.download = "luxcie-citations.bib"
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 0)
        setExportStatus("BibTeX downloaded")
      } else if (format === "markdown") {
        const url = URL.createObjectURL(new Blob([buildExportText(data)], { type: "text/markdown" }))
        const link = document.createElement("a")
        link.href = url
        link.download = `${APP_NAME.split(" ")[0].toLowerCase()}-literature-review.md`
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
        setExportStatus("Markdown downloaded")
      } else if (format === "print") {
        window.print()
      } else if (format === "APA" || format === "MLA" || format === "Chicago" || format === "BibTeX") {
        await copyText(buildExportText(data, format))
        setExportStatus(`${format} citations copied`)
      } else {
        window.print()
      }
      if (exportStatusTimeoutRef.current !== null) window.clearTimeout(exportStatusTimeoutRef.current)
      exportStatusTimeoutRef.current = window.setTimeout(() => setExportStatus(null), 2400)
    } catch (exportError) {
      setExportStatus(exportError instanceof Error ? exportError.message : "Export failed")
      if (exportStatusTimeoutRef.current !== null) window.clearTimeout(exportStatusTimeoutRef.current)
      exportStatusTimeoutRef.current = window.setTimeout(() => setExportStatus(null), 2400)
    }
  }, [data, openAuthModal, user])

  const handleSave = useCallback(async () => {
    if (authLoading) return
    if (!user) {
      openAuthModal("Create a free account to save your research.")
      return
    }
    if (loading || researchPending || data.papers.length === 0 || !data.review.trim() || savedResultId !== null || saveInProgressRef.current) return
    saveInProgressRef.current = true
    setSaving(true)
    setSaveError(null)
    const savedVersion = resultVersionRef.current
    try {
      const saved = await saveResearch({
        query: resultQuery,
        reviewText: data.review,
        papers: data.papers,
      })
      if (resultVersionRef.current === savedVersion) setSavedResultId(saved.id)
      setSavedNotice(true)
    } catch (saveFailure) {
      if (resultVersionRef.current === savedVersion) {
        setSaveError(saveFailure instanceof Error ? `${saveFailure.message}. Try again.` : "Unable to save research. Try again.")
      }
    } finally {
      saveInProgressRef.current = false
      setSaving(false)
    }
  }, [authLoading, data, loading, openAuthModal, researchPending, resultQuery, savedResultId, user])

  return (
    <div className="research-page luxcie-fade-in flex min-h-screen h-dvh flex-col overflow-hidden bg-white md:flex-row">
      <WorkspaceSidebar />
      <div className="workspace-content flex min-h-0 min-w-0 flex-1 flex-col">
      <ResearchHeader
        query={queryInput}
        onQueryChange={setQueryInput}
        loading={researchPending}
        onStop={stopResearch}
        guestSearchesLeft={user ? null : Math.max(GUEST_SEARCH_LIMIT - guestSearches, 0)}
        filters={filters}
        onFiltersChange={setFilters}
        filtersChangedSinceSearch={Boolean(lastSearch && !areFiltersEqual(filters, lastSearch.filters))}
        hasSearch={lastSearch !== null}
        onApplyFilters={() => { if (lastSearch) void handleResearch(lastSearch.query, filters) }}
        onResetFilters={() => setFilters(defaultFilters)}
        onResearch={handleResearch}
        authenticated={Boolean(user)}
      />
      {error ? <div role="alert" className="luxcie-fade-in flex flex-wrap items-center justify-center gap-3 border-b border-red-100 bg-red-50 px-4 py-2 text-center text-sm text-red-800">
        <span>{error}</span>
        {lastSearch ? <button type="button" onClick={() => void handleResearch(lastSearch.query, filters, page)} className="rounded px-2 py-1 text-xs font-semibold underline underline-offset-2 hover:text-red-950">Try again</button> : null}
        <button type="button" onClick={() => setError(null)} aria-label="Dismiss error" className="rounded px-2 py-1 text-xs font-semibold underline underline-offset-2 hover:text-red-950">Dismiss</button>
      </div> : null}
      {saveError ? <div role="alert" className="border-b border-red-100 bg-red-50 px-6 py-2 text-center text-sm text-red-700">{saveError}</div> : null}
      <nav aria-label="Research result sections" className="sticky top-24 z-20 flex border-b border-gray-200 bg-white/95 p-2 backdrop-blur-md sm:hidden">
        <button type="button" onClick={() => setActiveTab("review")} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${activeTab === "review" ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"}`}>Literature Review</button>
        <button type="button" onClick={() => setActiveTab("sources")} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${activeTab === "sources" ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"}`}>Sources ({data.papers.length})</button>
      </nav>
      <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-24 md:pb-0 lg:overflow-hidden">
        {loading ? <SkeletonLoader activeTab={activeTab} progressStage={progressStage} coldStart={coldStart} /> : (
          <>
          <div key={activeTab} className="luxcie-fade-in sm:hidden">
            {activeTab === "review" ? (
              <div className="min-h-0">
                {fallbackMessage ? <div role="status" className="luxcie-pop mx-4 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">{fallbackMessage}</div> : null}
                <ReviewPane review={data.review} papers={data.papers} activeId={activeId} loading={Boolean(researchPending && lastSearch && !reviewText.trim() && !error)} progressStage={progressStage} coldStart={coldStart} stopped={stopped} hasSubmittedQuery={lastSearch !== null} searchHistory={searchHistory} searchHistoryLoading={searchHistoryLoading} searchHistoryError={searchHistoryError} onCite={handleCitation} onSuggestionSelect={handleSuggestedSearch} saved={savedResultId !== null} saving={saving} saveDisabled={authLoading || loading || researchPending || data.papers.length === 0 || !data.review.trim()} onSave={handleSave} />
              </div>
            ) : (
              <SourcesPane papers={data.papers} referenceCounts={referenceCounts} activeId={activeId} loading={false} />
            )}
          </div>
          <div className="hidden min-h-0 flex-1 auto-rows-[minmax(28rem,auto)] grid-cols-1 md:grid md:grid-rows-1 md:overflow-hidden md:grid-cols-[1.1fr_0.9fr]">
            <div className="min-h-0 border-gray-200 lg:border-r">
              {fallbackMessage ? <div role="status" className="luxcie-pop mx-8 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">{fallbackMessage}</div> : null}
              <ReviewPane
                review={data.review}
                papers={data.papers}
                activeId={activeId}
                loading={Boolean(researchPending && lastSearch && !reviewText.trim() && !error)}
                progressStage={progressStage}
                coldStart={coldStart}
                stopped={stopped}
                hasSubmittedQuery={lastSearch !== null}
                searchHistory={searchHistory}
                searchHistoryLoading={searchHistoryLoading}
                searchHistoryError={searchHistoryError}
                onCite={handleCitation}
                onSuggestionSelect={handleSuggestedSearch}
                saved={savedResultId !== null}
                saving={saving}
                saveDisabled={authLoading || loading || researchPending || data.papers.length === 0 || !data.review.trim()}
                onSave={handleSave}
              />
            </div>
            <div className="min-h-0 border-t border-gray-200 lg:border-t-0">
              <SourcesPane papers={data.papers} referenceCounts={referenceCounts} activeId={activeId} loading={false} />
            </div>
          </div>
          </>
        )}
      </main>
      <article className="print-document" aria-label="Printable literature review">
        <h1>Literature review</h1>
        {resultQuery ? <p className="print-query">{resultQuery}</p> : null}
        <ReviewMarkdown review={data.review} papers={data.papers} activeId={null} onCite={() => undefined} />
        <h2>Sources</h2>
        <ol>
          {data.papers.map((paper, index) => <li key={paper.paperId ?? `${paper.title}-${paper.year}-${index}`}>{formatCitation(paper, "APA")}</li>)}
        </ol>
      </article>
      <Pagination page={page} totalPages={totalPages} disabled={loading || !lastSearch} onPageChange={handlePageChange} />
      <ExportFooter paperCount={data.papers.length} status={exportStatus} disabled={loading || data.papers.length === 0} saveDisabled={authLoading || loading || researchPending || data.papers.length === 0 || !data.review.trim()} onExport={handleExport} authenticated={Boolean(user)} saved={savedResultId !== null} saving={saving} onSave={handleSave} />
      {savedNotice ? <div role="status" className="fixed bottom-16 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-xl">
        Saved to your library
        <TransitionLink href="/library" className="underline underline-offset-2">View library</TransitionLink>
        <button type="button" onClick={() => setSavedNotice(false)} className="ml-1 rounded px-1 text-white/70 hover:text-white" aria-label="Dismiss save confirmation"><X className="h-4 w-4" aria-hidden="true" /></button>
      </div> : null}
      <AuthModal open={authModalOpen} message={authModalMessage} onClose={() => setAuthModalOpen(false)} />
      </div>
    </div>
  )
}
