"use client"

import { useEffect, useRef, useState } from "react"
import { TransitionLink } from "@/components/TransitionLink"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/SearchInput"
import { ThemeToggle } from "@/components/ThemeToggle"
import { DEFAULT_RESULT_LIMIT, RECENT_YEARS } from "@/lib/constants"
import { APP_NAME } from "@/lib/config"

interface ResearchHeaderProps {
  query: string
  onQueryChange: (query: string) => void
  loading: boolean
  onStop: () => void
  guestSearchesLeft: number | null
  filters: ResearchFilters
  onFiltersChange: (filters: ResearchFilters) => void
  filtersChangedSinceSearch: boolean
  hasSearch: boolean
  onApplyFilters: () => void
  onResetFilters: () => void
  onResearch: (query: string, filters: ResearchFilters) => void
  authenticated: boolean
}

export interface ResearchFilters {
  limit: number
  startYear: number | null
  endYear: number | null
  sortRecent: boolean
}

export function ResearchHeader({
  query,
  onQueryChange,
  loading,
  onStop,
  guestSearchesLeft,
  filters,
  onFiltersChange,
  filtersChangedSinceSearch,
  hasSearch,
  onApplyFilters,
  onResetFilters,
  onResearch,
  authenticated,
}: ResearchHeaderProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersRef = useRef<HTMLDivElement>(null)
  const currentYear = new Date().getFullYear()
  const defaultStartYear = currentYear - RECENT_YEARS
  const yearRangeIsInvalid = Boolean(
    (filters.startYear !== null && (!Number.isInteger(filters.startYear) || filters.startYear < 1900 || filters.startYear > currentYear)) ||
    (filters.endYear !== null && (!Number.isInteger(filters.endYear) || filters.endYear < 1900 || filters.endYear > currentYear)) ||
    (filters.startYear !== null && filters.endYear !== null && filters.startYear > filters.endYear),
  )

  useEffect(() => {
    if (!filtersOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!filtersRef.current?.contains(event.target as Node)) setFiltersOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false)
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [filtersOpen])

  const changeFilter = <K extends keyof ResearchFilters>(key: K, value: ResearchFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const handleSearch = (searchQuery: string) => {
    onResearch(searchQuery, filters)
  }

  const yearLabel = filters.startYear === defaultStartYear && filters.endYear === null
    ? `Last ${RECENT_YEARS} years`
    : filters.startYear !== null && filters.endYear !== null
      ? `${filters.startYear}–${filters.endYear}`
      : filters.startYear !== null
        ? `From ${filters.startYear}`
        : filters.endYear !== null
          ? `Through ${filters.endYear}`
          : null
  const hasNonDefaultFilters = filters.limit !== DEFAULT_RESULT_LIMIT ||
    filters.startYear !== defaultStartYear ||
    filters.endYear !== null ||
    filters.sortRecent

  return (
    <header className="luxcie-fade-in sticky top-0 z-30 border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-3 py-3 sm:flex-row sm:justify-center sm:items-start sm:gap-4 sm:px-6 lg:px-8">
        <TransitionLink href="/landing" aria-label={`Go to ${APP_NAME} home`} className="group flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2 sm:mt-1">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900">
            <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-luxcie-ink transition-colors group-hover:text-luxcie-sage">{APP_NAME}</span>
        </TransitionLink>
        {authenticated ? <TransitionLink href="/library" className="shrink-0 rounded-lg px-2 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 sm:mt-1 sm:px-3">Library</TransitionLink> : null}
        <ThemeToggle className="sm:mt-1" />

        <div ref={filtersRef} className="relative flex w-full min-w-0 max-w-3xl flex-1 flex-col">
          <SearchInput
            query={query}
            onQueryChange={onQueryChange}
            loading={loading}
            onStop={onStop}
            filtersOpen={filtersOpen}
            filtersActive={hasNonDefaultFilters}
            onToggleFilters={() => setFiltersOpen((open) => !open)}
            onSearch={handleSearch}
            authenticated={authenticated}
          />
          {guestSearchesLeft !== null ? (
            <div aria-live="polite" className="mt-1.5 flex items-center justify-center gap-2 text-xs text-gray-500 sm:justify-start sm:pl-4">
              <span className={`h-1.5 w-1.5 rounded-full ${guestSearchesLeft === 0 ? "bg-rose-400" : "bg-emerald-400"}`} aria-hidden="true" />
              <span>Free searches</span>
              <span className="font-semibold text-gray-700">{guestSearchesLeft} of 3 left</span>
            </div>
          ) : null}
          {yearLabel || filters.limit !== DEFAULT_RESULT_LIMIT || filters.sortRecent ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1 sm:pl-4" aria-label="Active search filters">
              {yearLabel ? (
                <button type="button" onClick={() => onFiltersChange({ ...filters, startYear: null, endYear: null })} className="inline-flex items-center gap-1 rounded-full border border-luxcie-sage/25 bg-luxcie-sage-soft px-2.5 py-1 text-xs font-medium text-luxcie-ink hover:bg-luxcie-sage/15" aria-label={`Remove year filter: ${yearLabel}`}>
                  {yearLabel}<span aria-hidden="true">×</span>
                </button>
              ) : null}
              {filters.limit !== DEFAULT_RESULT_LIMIT ? (
                <button type="button" onClick={() => changeFilter("limit", DEFAULT_RESULT_LIMIT)} className="inline-flex items-center gap-1 rounded-full border border-luxcie-sage/25 bg-luxcie-sage-soft px-2.5 py-1 text-xs font-medium text-luxcie-ink hover:bg-luxcie-sage/15" aria-label={`Remove results limit: ${filters.limit} results`}>
                  {filters.limit} results<span aria-hidden="true">×</span>
                </button>
              ) : null}
              {filters.sortRecent ? (
                <button type="button" onClick={() => changeFilter("sortRecent", false)} className="inline-flex items-center gap-1 rounded-full border border-luxcie-sage/25 bg-luxcie-sage-soft px-2.5 py-1 text-xs font-medium text-luxcie-ink hover:bg-luxcie-sage/15" aria-label="Remove newest-first sort">
                  Newest<span aria-hidden="true">×</span>
                </button>
              ) : null}
              {hasNonDefaultFilters ? <button type="button" onClick={onResetFilters} className="rounded px-1 py-1 text-xs font-medium text-gray-600 underline underline-offset-2 hover:text-gray-900">Reset filters</button> : null}
            </div>
          ) : null}
          {filtersOpen ? (
            <div id="research-filters" role="group" aria-label="Research filters" className="luxcie-pop absolute right-0 top-11 z-40 flex max-h-[calc(100dvh-6rem)] w-[min(34rem,calc(100vw-1.5rem))] flex-col gap-3 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-700 shadow-xl sm:right-1 sm:top-12">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 font-medium">Results
                  <select value={filters.limit} onChange={(event) => changeFilter("limit", Number(event.target.value))} className="rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700">
                    {[4, 8, 12, 20].map((limit) => <option key={limit} value={limit}>{limit}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-2 font-medium">Sort
                  <select value={filters.sortRecent ? "recent" : "relevant"} onChange={(event) => changeFilter("sortRecent", event.target.value === "recent")} className="max-w-48 rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700">
                    <option value="relevant">Most relevant</option>
                    <option value="recent">Newest first</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <span className="w-full font-medium text-gray-600">Publication years</span>
                <label className="flex items-center gap-2">From
                  <input aria-label="From year" type="number" min={1900} max={currentYear} step={1} value={filters.startYear ?? ""} onChange={(event) => changeFilter("startYear", event.target.value ? Number(event.target.value) : null)} placeholder="Any" className="w-24 rounded-md border border-gray-200 px-2 py-1.5 text-xs text-gray-900" />
                </label>
                <label className="flex items-center gap-2">To
                  <input aria-label="To year" type="number" min={1900} max={currentYear} step={1} value={filters.endYear ?? ""} onChange={(event) => changeFilter("endYear", event.target.value ? Number(event.target.value) : null)} placeholder="Any" className="w-24 rounded-md border border-gray-200 px-2 py-1.5 text-xs text-gray-900" />
                </label>
                <span className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onFiltersChange({ ...filters, startYear: defaultStartYear, endYear: null })} className="rounded-md border border-gray-200 px-2 py-1.5 text-xs hover:bg-gray-50">Last {RECENT_YEARS} years</button>
                  <button type="button" onClick={() => onFiltersChange({ ...filters, startYear: null, endYear: null })} className="rounded-md border border-gray-200 px-2 py-1.5 text-xs hover:bg-gray-50">All years</button>
                </span>
              </div>
              {yearRangeIsInvalid ? <p role="alert" className="text-xs text-rose-700">Choose years from 1900 to {currentYear}, with From no later than To.</p> : null}
              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                <Button type="button" variant="ghost" size="sm" onClick={() => setFiltersOpen(false)}>Close</Button>
                {hasSearch && filtersChangedSinceSearch ? (
                  <Button type="button" size="sm" disabled={yearRangeIsInvalid} onClick={() => { onApplyFilters(); setFiltersOpen(false) }}>Apply filters</Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
