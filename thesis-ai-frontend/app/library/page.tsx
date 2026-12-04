"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { BookMarked, LoaderCircle, Search, Sparkles, Trash2, X } from "lucide-react"
import { deleteSavedItem, fetchSavedList, ResearchApiError, type SavedResearchSummary } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import { TransitionLink } from "@/components/TransitionLink"
import { ThemeToggle } from "@/components/ThemeToggle"
import { APP_NAME } from "@/lib/config"

function relativeDate(value: string): string {
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return "Date unavailable"
  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const divisions: Array<[number, Intl.RelativeTimeFormatUnit]> = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.345, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ]
  let amount = seconds
  let unit: Intl.RelativeTimeFormatUnit = "second"
  for (const [divisor, nextUnit] of divisions) {
    if (Math.abs(amount) < divisor) break
    amount = Math.round(amount / divisor)
    unit = nextUnit
  }
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(amount, unit)
}

function DeleteConfirmation({
  item,
  deleting,
  error,
  onCancel,
  onConfirm,
}: {
  item: SavedResearchSummary | null
  deleting: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => void
}) {
  if (!item) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="delete-saved-title">
      <div className="luxcie-pop relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button type="button" onClick={onCancel} disabled={deleting} aria-label="Close delete confirmation" className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Trash2 className="h-5 w-5" aria-hidden="true" /></div>
        <h2 id="delete-saved-title" className="mt-5 text-lg font-semibold text-slate-950">Delete saved research?</h2>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{item.query}</p>
        {error ? <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p> : null}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} disabled={deleting} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={deleting} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70">
            {deleting ? <><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Deleting...</> : "Delete"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function LibraryPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [items, setItems] = useState<SavedResearchSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<SavedResearchSummary | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const loadItems = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await fetchSavedList())
    } catch (loadError) {
      if (loadError instanceof ResearchApiError && loadError.status === 401) {
        router.replace("/login")
        return
      }
      setError(loadError instanceof Error ? loadError.message : "Unable to load your library")
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace("/login")
      return
    }
    void loadItems()
  }, [authLoading, loadItems, router, user])

  const filteredItems = useMemo(() => {
    const needle = filter.trim().toLocaleLowerCase()
    return needle ? items.filter((item) => item.query.toLocaleLowerCase().includes(needle)) : items
  }, [filter, items])

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteSavedItem(deleteTarget.id)
      setItems((current) => current.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (deleteFailure) {
      setDeleteError(deleteFailure instanceof Error ? deleteFailure.message : "Unable to delete saved research")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#f5f5f0] text-[#14211f]">
      <header className="border-b border-[#14211f]/10 bg-[#f5f5f0]/90 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <TransitionLink href="/landing" className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-[#14211f]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14211f] text-[#f5f5f0]"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
            {APP_NAME}
          </TransitionLink>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {user ? <span className="hidden max-w-48 truncate text-xs text-[#14211f]/50 sm:block">{user.full_name || user.email}</span> : null}
            <TransitionLink href="/research" className="rounded-full bg-[#14211f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#263c38] sm:text-sm">Open workspace</TransitionLink>
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4d7770]">Your research</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Library</h1>
            <p className="mt-2 text-sm text-[#14211f]/55">Saved literature reviews and their source papers.</p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14211f]/40" aria-hidden="true" />
            <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search saved topics" aria-label="Search saved topics" className="h-10 w-full rounded-xl border border-[#14211f]/15 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#4d7770] focus:ring-2 focus:ring-[#4d7770]/15" />
          </label>
        </div>

        {loading ? (
          <div role="status" aria-label="Loading saved research" className="mt-8 space-y-3">
            {[0, 1, 2].map((key) => <div key={key} className="h-36 animate-pulse rounded-2xl border border-[#14211f]/10 bg-white/70" />)}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p role="alert" className="text-sm text-rose-800">{error}</p>
            <button type="button" onClick={() => void loadItems()} className="mt-4 rounded-lg bg-[#14211f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#263c38]">Retry</button>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#14211f]/20 bg-white/60 px-6 py-16 text-center">
            <BookMarked className="mx-auto h-8 w-8 text-[#4d7770]" aria-hidden="true" />
            <h2 className="mt-4 text-base font-semibold">Nothing saved yet</h2>
            <p className="mt-2 text-sm text-[#14211f]/55">Run a search and press Save to keep a literature review here.</p>
            <TransitionLink href="/research" className="mt-5 inline-flex rounded-full bg-[#14211f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#263c38]">Start researching</TransitionLink>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#14211f]/10 bg-white px-6 py-12 text-center text-sm text-[#14211f]/55">No saved topics match "{filter}".</div>
        ) : (
          <div className="mt-8 space-y-3">
            {filteredItems.map((item) => (
              <article key={item.id} className="flex items-start gap-4 rounded-2xl border border-[#14211f]/10 bg-white p-5 shadow-[0_8px_24px_rgb(20_33_31/0.03)] transition hover:border-[#4d7770]/30 sm:p-6">
                <TransitionLink href={`/research?saved=${item.id}`} className="min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4d7770]">
                  <h2 className="line-clamp-2 text-base font-semibold text-[#14211f] sm:text-lg">{item.query}</h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#14211f]/60">{item.reviewExcerpt || "No review excerpt available."}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#14211f]/45">
                    <time dateTime={item.createdAt}>{relativeDate(item.createdAt)}</time>
                    <span aria-hidden="true">·</span>
                    <span>{item.paperCount} source{item.paperCount === 1 ? "" : "s"}</span>
                  </div>
                </TransitionLink>
                <button type="button" onClick={() => { setDeleteError(null); setDeleteTarget(item) }} aria-label={`Delete saved research: ${item.query}`} className="shrink-0 rounded-lg p-2 text-[#14211f]/40 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <DeleteConfirmation item={deleteTarget} deleting={deleting} error={deleteError} onCancel={() => setDeleteTarget(null)} onConfirm={() => void confirmDelete()} />
    </main>
  )
}
