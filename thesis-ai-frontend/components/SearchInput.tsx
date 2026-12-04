"use client"

import { type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from "react"
import { Clock3, Loader2, Search, SlidersHorizontal, Square, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { deleteSearchHistory, fetchSearchHistory, type SearchHistoryItem } from "@/lib/api"
import { SEARCH_QUERY_MAX_LENGTH } from "@/lib/constants"
import { SAMPLE_QUERIES } from "@/lib/sample-queries"

interface SearchInputProps {
  query: string
  onQueryChange: (query: string) => void
  loading: boolean
  onStop: () => void
  filtersOpen: boolean
  filtersActive: boolean
  onToggleFilters: () => void
  onHistoryOpen: () => void
  onSearch: (query: string) => void
  authenticated: boolean
}

function relativeTimestamp(timestamp: string): string {
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
  const parsedTimestamp = hasTimezone ? timestamp : `${timestamp}Z`
  const elapsed = Math.max(0, Date.now() - new Date(parsedTimestamp).getTime())
  const minutes = Math.floor(elapsed / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  if (hours < 48) return "Yesterday"
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(parsedTimestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

export function SearchInput({
  query,
  onQueryChange,
  loading,
  onStop,
  filtersOpen,
  filtersActive,
  onToggleFilters,
  onHistoryOpen,
  onSearch,
  authenticated,
}: SearchInputProps) {
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [animatedPlaceholder, setAnimatedPlaceholder] = useState("")
  const [placeholderPhase, setPlaceholderPhase] = useState<"typing" | "holding" | "deleting" | "idle">("idle")
  const [focused, setFocused] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [history, setHistory] = useState<SearchHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const historyControllerRef = useRef<AbortController | null>(null)
  const historyCloseTimeoutRef = useRef<number | null>(null)
  const composingRef = useRef(false)

  useEffect(() => {
    if (focused || query) {
      setAnimatedPlaceholder("")
      setPlaceholderPhase("idle")
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAnimatedPlaceholder(SAMPLE_QUERIES[placeholderIndex])
      setPlaceholderPhase("holding")
      return
    }

    let cancelled = false
    let timer: number | undefined
    const target = SAMPLE_QUERIES[placeholderIndex]
    let position = 0

    setAnimatedPlaceholder("")
    setPlaceholderPhase("typing")

    const typeIn = () => {
      if (cancelled) return
      position += 1
      setAnimatedPlaceholder(target.slice(0, position))
      if (position < target.length) {
        timer = window.setTimeout(typeIn, 38)
      } else {
        setPlaceholderPhase("holding")
        timer = window.setTimeout(deleteOut, 3500)
      }
    }

    const deleteOut = () => {
      if (cancelled) return
      position -= 1
      setPlaceholderPhase("deleting")
      setAnimatedPlaceholder(target.slice(0, position))
      if (position > 0) {
        timer = window.setTimeout(deleteOut, 24)
      } else {
        setPlaceholderIndex((current) => (current + 1) % SAMPLE_QUERIES.length)
      }
    }

    timer = window.setTimeout(typeIn, 38)
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [focused, placeholderIndex, query])

  useEffect(() => () => {
    historyControllerRef.current?.abort()
    if (historyCloseTimeoutRef.current !== null) window.clearTimeout(historyCloseTimeoutRef.current)
  }, [])

  useEffect(() => {
    const focusSearchShortcut = (event: globalThis.KeyboardEvent) => {
      const target = event.target
      const isEditing = target instanceof HTMLElement &&
        (target.isContentEditable || target.closest("input, textarea, select, [contenteditable='true']") !== null)
      if (isEditing) return
      if ((event.key === "k" && (event.ctrlKey || event.metaKey)) || event.key === "/") {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", focusSearchShortcut)
    return () => window.removeEventListener("keydown", focusSearchShortcut)
  }, [])

  useEffect(() => {
    if (!historyOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHistoryOpen(false)
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [historyOpen])

  async function loadHistory() {
    onHistoryOpen()
    setHistoryOpen(true)
    setHistoryError(null)
    if (!authenticated) {
      setHistory([])
      return
    }
    historyControllerRef.current?.abort()
    const controller = new AbortController()
    historyControllerRef.current = controller
    setHistoryLoading(true)
    try {
      setHistory((await fetchSearchHistory(controller.signal)).slice(0, 5))
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setHistoryError("Search history couldn't be loaded.")
      }
    } finally {
      if (historyControllerRef.current === controller) {
        historyControllerRef.current = null
        setHistoryLoading(false)
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!composingRef.current && query.trim()) {
      setHistoryOpen(false)
      onSearch(query.trim().slice(0, SEARCH_QUERY_MAX_LENGTH))
    }
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && (event.nativeEvent.isComposing || composingRef.current)) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  function selectHistoryItem(item: SearchHistoryItem) {
    onQueryChange(item.query.slice(0, SEARCH_QUERY_MAX_LENGTH))
    setHistoryOpen(false)
    onSearch(item.query.trim().slice(0, SEARCH_QUERY_MAX_LENGTH))
  }

  async function removeHistoryItem(event: ReactMouseEvent<HTMLButtonElement>, id: number) {
    event.stopPropagation()
    try {
      await deleteSearchHistory(id)
      setHistory((items) => items.filter((item) => item.id !== id))
    } catch {
      setHistoryError("That search couldn't be removed. Please try again.")
    }
  }

  function toggleHistory() {
    if (historyOpen) {
      setHistoryOpen(false)
      return
    }
    void loadHistory()
  }

  return (
    <div className="relative flex w-full min-w-0 flex-1 flex-col">
      <form onSubmit={handleSubmit} autoComplete="off" className="flex w-full items-center gap-1.5 rounded-full border border-gray-200 bg-white py-1 pl-4 pr-1 shadow-sm transition-shadow focus-within:border-gray-300 focus-within:shadow-md">
        <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
        <label htmlFor="research-query" className="sr-only">Research query</label>
        <div className="relative min-w-0 flex-1">
          {!focused && !query ? <span className={`pointer-events-none absolute inset-y-0 left-0 flex items-center truncate text-sm text-gray-400 transition-opacity duration-300 ${placeholderPhase === "deleting" ? "opacity-60" : "opacity-100"}`} aria-hidden="true"><span className="truncate">{animatedPlaceholder}</span><span className={`ml-0.5 h-4 w-px bg-gray-400 ${placeholderPhase === "holding" ? "animate-pulse" : "opacity-70"}`} /></span> : null}
          <input
            ref={inputRef}
            id="research-query"
            name="research-query"
            autoComplete="off"
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            value={query}
            onChange={(event) => onQueryChange(event.target.value.slice(0, SEARCH_QUERY_MAX_LENGTH))}
            onFocus={() => { setFocused(true); void loadHistory() }}
            onBlur={() => {
              setFocused(false)
              historyCloseTimeoutRef.current = window.setTimeout(() => setHistoryOpen(false), 150)
            }}
            onKeyDown={handleInputKeyDown}
            onCompositionStart={() => { composingRef.current = true }}
            onCompositionEnd={() => { composingRef.current = false }}
            placeholder=""
            className="relative w-full min-w-0 bg-transparent pr-1 text-sm text-gray-900 outline-none"
          />
        </div>
        {!query && !focused ? <span className="hidden shrink-0 items-center gap-1 text-xs text-gray-400 lg:flex" aria-hidden="true"><kbd className="rounded border border-gray-200 px-1 py-0.5 font-sans">Ctrl/⌘ K</kbd><span>or /</span></span> : null}
        {query.length >= SEARCH_QUERY_MAX_LENGTH - 30 ? <span className="shrink-0 text-xs tabular-nums text-amber-700" aria-live="polite">{query.length}/{SEARCH_QUERY_MAX_LENGTH}</span> : null}
        {query ? <Button type="button" variant="ghost" size="icon-sm" aria-label="Clear search query" onClick={() => { onQueryChange(""); inputRef.current?.focus() }}><X className="h-4 w-4 text-gray-500" aria-hidden="true" /></Button> : null}
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Show recent searches" aria-expanded={historyOpen} onMouseDown={(event) => event.preventDefault()} onClick={toggleHistory}>
          <Clock3 className="h-4 w-4 text-gray-500" aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="sm" aria-label="Research filters" aria-expanded={filtersOpen} aria-controls="research-filters" onClick={() => { setHistoryOpen(false); onToggleFilters() }} className="relative px-2">
          <SlidersHorizontal className="h-4 w-4 text-gray-500" aria-hidden="true" />
          <span className="hidden sm:inline">Filters</span>
          {filtersActive ? <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-luxcie-sage ring-2 ring-white" aria-label="Active filters" /> : null}
        </Button>
        {loading ? (
          <Button type="button" onClick={onStop} className="min-h-9 shrink-0 gap-1.5 rounded-full bg-rose-700 px-3 text-white hover:bg-rose-800 sm:px-3.5">
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" /><span>Stop</span>
          </Button>
        ) : (
          <Button type="submit" aria-label="Research" disabled={!query.trim()} className="min-h-9 shrink-0 gap-1.5 rounded-full bg-gray-900 px-3 text-white hover:bg-gray-800 sm:px-3.5">
            <Search className="h-4 w-4 sm:hidden" aria-hidden="true" /><span className="hidden sm:inline">Research</span>
          </Button>
        )}
      </form>

      {!query && !focused ? <p className="mt-1 px-4 text-xs text-gray-500 lg:hidden">Press Ctrl/⌘ K or / to focus search.</p> : null}
      {historyOpen ? <div className="luxcie-pop absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-gray-200 bg-white p-2 shadow-xl" onMouseDown={(event) => event.preventDefault()} role="region" aria-label="Recent searches">
        <div className="flex items-center justify-between px-2 py-1.5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">Recent searches</p>{history.length > 0 ? <span className="text-xs text-gray-500">{history.length} saved</span> : null}</div>
        {historyLoading ? <div className="flex items-center gap-2 px-2 py-4 text-xs text-gray-600" role="status"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />Loading history...</div> : historyError ? <p role="status" className="px-2 py-4 text-xs text-rose-700">{historyError}</p> : history.length > 0 ? history.map((item) => <div key={item.id} className="group flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-gray-50"><button type="button" onClick={() => selectHistoryItem(item)} className="min-w-0 flex-1 text-left"><span className="block truncate text-sm text-gray-700">{item.query}</span><span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500"><Clock3 className="h-3 w-3" aria-hidden="true" />{relativeTimestamp(item.timestamp)}</span></button><button type="button" onClick={(event) => void removeHistoryItem(event, item.id)} aria-label={`Remove ${item.query} from search history`} className="rounded-md p-1.5 text-gray-500 transition hover:bg-rose-50 hover:text-rose-700 group-hover:opacity-100 focus:opacity-100"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button></div>) : <p className="px-2 py-4 text-xs text-gray-500">{authenticated ? "No recent searches yet." : "Sign in to see your recent searches."}</p>}
      </div> : null}
    </div>
  )
}
