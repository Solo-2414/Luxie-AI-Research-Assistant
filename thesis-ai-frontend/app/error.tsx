"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { TransitionLink } from "@/components/TransitionLink"
import { APP_NAME } from "@/lib/config"

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error("Unexpected application error.", error)
  }, [error])

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center bg-[#f5f5f0] px-6 text-[#14211f]">
      <section className="max-w-md text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-luxcie-sage">{APP_NAME}</p>
        <h1 className="mt-3 text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">This page could not load. Try again, or return to the home page.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-11 items-center rounded-full bg-[#14211f] px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2"
          >
            Try again
          </button>
          <TransitionLink href="/" className="inline-flex min-h-11 items-center rounded-full border border-[#14211f]/20 px-5 text-sm font-semibold text-[#14211f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2">
            Return home
          </TransitionLink>
        </div>
      </section>
    </main>
  )
}
