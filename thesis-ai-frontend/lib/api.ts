import type { LuxcieResearchResponse, PaperSource } from "./types"

import { API_BASE_URL, APP_NAME } from "./config"
const RESEARCH_URL = `${API_BASE_URL}/api/research`

export class ResearchApiError extends Error {
  status: number
  isReviewFailure: boolean

  constructor(message: string, status: number, isReviewFailure = false) {
    super(message)
    this.name = "ResearchApiError"
    this.status = status
    this.isReviewFailure = isReviewFailure
  }
}

export interface SearchHistoryItem {
  id: number
  query: string
  results_count: number
  timestamp: string
}

export interface SavedResearchSummary {
  id: number
  query: string
  createdAt: string
  paperCount: number
  reviewExcerpt: string
}

export interface SavedResearchItem extends SavedResearchSummary {
  reviewText: string
  papers: PaperSource[]
}

interface BackendPaper {
  paper_id?: string | null
  title?: string
  authors?: string[]
  summary?: string
  year?: number | null
  url?: string | null
  citation_count?: number | null
  source?: string | null
  venue?: string | null
}

interface BackendSavedResearchSummary {
  id: number
  query: string
  created_at: string
  paper_count: number
  review_excerpt: string
}

interface BackendSavedResearchItem extends BackendSavedResearchSummary {
  review_text: string
  papers: BackendPaper[]
}

interface BackendResearchResponse {
  review?: string
  papers?: BackendPaper[]
  fallback_message?: string | null
  is_guest?: boolean
  total_results?: number
  page?: number
  limit?: number
  total_pages?: number
  source_breakdown?: Record<string, number>
}

interface ResearchStreamEvent {
  type?: string
  stage?: string
  phase?: string
  papers?: BackendPaper[]
  fallback_message?: string | null
  is_guest?: boolean
  text?: string
  message?: string
  total_results?: number
  page?: number
  limit?: number
  total_pages?: number
  source_breakdown?: Record<string, number>
}

function errorMessageForStatus(status: number): string {
  if (status === 429) return "Too many requests, please wait a moment."
  if (status >= 500) return "Something went wrong on our side."
  if (status === 401 || status === 403) return "Please sign in to continue."
  if (status === 404) return "We couldn't find that item."
  return "Please check your request and try again."
}

export function mapPaper(paper: BackendPaper): PaperSource {
  return {
    paperId: paper.paper_id ?? undefined,
    title: paper.title?.trim() || "Untitled paper",
    authors: Array.isArray(paper.authors) ? paper.authors.filter(Boolean) : [],
    year: paper.year ?? null,
    citationCount: paper.citation_count ?? null,
    summary: paper.summary?.trim() || "No abstract available.",
    url: paper.url ?? undefined,
    source: paper.source ?? undefined,
    venue: paper.venue ?? undefined,
  }
}

export async function fetchCitingPapers(paperId: string, source: string, signal?: AbortSignal): Promise<PaperSource[]> {
  const params = new URLSearchParams({ paper_id: paperId })
  params.set("source", source)
  const response = await fetch(`${API_BASE_URL}/api/citations?${params.toString()}`, { credentials: "include", signal })
  if (!response.ok) throw new ResearchApiError("Unable to load citing papers", response.status)
  const papers = (await response.json()) as BackendPaper[]
  return papers.map(mapPaper)
}

export async function fetchSearchHistory(signal?: AbortSignal): Promise<SearchHistoryItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/history`, {
    credentials: "include",
    signal,
  })
  if (!response.ok) throw new ResearchApiError("Unable to load search history", response.status)
  return (await response.json()) as SearchHistoryItem[]
}

export async function deleteSearchHistory(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/history/${id}`, {
    method: "DELETE",
    credentials: "include",
  })
  if (!response.ok) throw new ResearchApiError("Unable to delete search history item", response.status)
}

function mapSavedResearchSummary(item: BackendSavedResearchSummary): SavedResearchSummary {
  return {
    id: item.id,
    query: item.query,
    createdAt: item.created_at,
    paperCount: item.paper_count,
    reviewExcerpt: item.review_excerpt,
  }
}

function mapSavedResearchItem(item: BackendSavedResearchItem): SavedResearchItem {
  return {
    ...mapSavedResearchSummary(item),
    reviewText: item.review_text,
    papers: item.papers.map(mapPaper),
  }
}

async function savedResearchFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, credentials: "include" })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ResearchApiError(`Can't reach ${APP_NAME} right now. Check your connection and try again.`, 0)
  }
}

export async function saveResearch(
  payload: { query: string; reviewText: string; papers: PaperSource[] },
): Promise<SavedResearchItem> {
  const response = await savedResearchFetch(`${API_BASE_URL}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: payload.query,
      review_text: payload.reviewText,
      papers: payload.papers.map((paper) => ({
        paper_id: paper.paperId,
        title: paper.title,
        authors: paper.authors,
        summary: paper.summary,
        year: paper.year,
        url: paper.url,
        citation_count: paper.citationCount,
        source: paper.source,
        venue: paper.venue,
      })),
    }),
  })
  if (!response.ok) throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
  return mapSavedResearchItem((await response.json()) as BackendSavedResearchItem)
}

export async function fetchSavedList(): Promise<SavedResearchSummary[]> {
  const response = await savedResearchFetch(`${API_BASE_URL}/api/saved`)
  if (!response.ok) throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
  return ((await response.json()) as BackendSavedResearchSummary[]).map(mapSavedResearchSummary)
}

export async function fetchSavedItem(id: number): Promise<SavedResearchItem> {
  const response = await savedResearchFetch(`${API_BASE_URL}/api/saved/${id}`)
  if (!response.ok) throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
  return mapSavedResearchItem((await response.json()) as BackendSavedResearchItem)
}

export async function deleteSavedItem(id: number): Promise<void> {
  const response = await savedResearchFetch(`${API_BASE_URL}/api/saved/${id}`, { method: "DELETE" })
  if (!response.ok) throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
}

export function mapResearchResponse(payload: BackendResearchResponse): LuxcieResearchResponse {
  return {
    review: payload.review ?? "",
    papers: (payload.papers ?? []).map(mapPaper),
    fallbackMessage: payload.fallback_message ?? null,
    isGuest: payload.is_guest ?? false,
    totalResults: payload.total_results,
    page: payload.page,
    limit: payload.limit,
    totalPages: payload.total_pages,
    sourceBreakdown: payload.source_breakdown,
  }
}

export async function fetchResearch(
  query: string,
  filters: { limit: number; startYear: number | null; endYear: number | null; sortRecent: boolean } = {
    limit: 8,
    startYear: null,
    endYear: null,
    sortRecent: false,
  },
  signal?: AbortSignal,
  page = 1,
): Promise<LuxcieResearchResponse> {
  let response: Response
  try {
    response = await fetch(`${RESEARCH_URL}?page=${page}&limit=${filters.limit}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        query,
        limit: filters.limit,
        start_year: filters.startYear,
        end_year: filters.endYear,
        sort_by_recent: filters.sortRecent,
      }),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ResearchApiError(`Can't reach ${APP_NAME} right now. Check your connection and try again.`, 0)
  }

  if (!response.ok) {
    throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
  }

  return mapResearchResponse((await response.json().catch(() => null) ?? {}) as BackendResearchResponse)
}

export async function streamResearch(
  query: string,
  filters: { limit: number; startYear: number | null; endYear: number | null; sortRecent: boolean },
  callbacks: {
    onPapers: (response: LuxcieResearchResponse) => void
    onText: (text: string) => void
    onStatus?: (stage: string) => void
    onFirstEvent?: () => void
  },
  signal?: AbortSignal,
  page = 1,
): Promise<void> {
  let response: Response
  try {
    response = await fetch(`${RESEARCH_URL}?page=${page}&limit=${filters.limit}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      credentials: "include",
      body: JSON.stringify({
        query,
        limit: filters.limit,
        start_year: filters.startYear,
        end_year: filters.endYear,
        sort_by_recent: filters.sortRecent,
      }),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ResearchApiError(`Can't reach ${APP_NAME} right now. Check your connection and try again.`, 0)
  }

  if (!response.ok) {
    throw new ResearchApiError(errorMessageForStatus(response.status), response.status)
  }
  if (!response.body) throw new ResearchApiError("Research stream is unavailable", 0)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  const handleEvent = (rawEvent: string) => {
    const dataLine = rawEvent.split("\n").find((line) => line.startsWith("data: "))
    if (!dataLine) return
    const event = JSON.parse(dataLine.slice(6)) as ResearchStreamEvent
    callbacks.onFirstEvent?.()
    if (event.type === "papers") {
      callbacks.onPapers(mapResearchResponse(event))
    } else if (event.type === "text" && event.text) {
      callbacks.onText(event.text)
    } else if (event.type === "status" && event.stage) {
      callbacks.onStatus?.(event.stage)
    } else if (event.type === "error") {
      throw new ResearchApiError(
        event.message ?? "Something went wrong on our side.",
        502,
        event.phase === "review",
      )
    }
  }

  while (true) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })
    const events = buffer.split("\n\n")
    buffer = events.pop() ?? ""
    for (const event of events) handleEvent(event)
    if (done) break
  }
  if (buffer.trim()) handleEvent(buffer)
}
