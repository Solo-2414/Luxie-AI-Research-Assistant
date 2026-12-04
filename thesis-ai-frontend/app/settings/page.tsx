import type { Metadata } from "next"
import { ThemePreferenceControl } from "@/components/ThemePreferenceControl"
import { TransitionLink } from "@/components/TransitionLink"

export const metadata: Metadata = {
  title: "Settings",
}

export default function SettingsPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-[calc(100dvh-4rem)] bg-white px-5 py-10 text-luxcie-ink dark:bg-gray-950 dark:text-white sm:px-8 md:min-h-dvh">
      <div className="mx-auto max-w-3xl">
        <TransitionLink href="/research" className="text-sm font-medium text-luxcie-sage hover:underline">
          Back to research
        </TransitionLink>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Settings</h1>
        <section aria-labelledby="appearance-heading" className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900 sm:p-6">
          <h2 id="appearance-heading" className="text-base font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Choose light or dark mode, or follow your device setting.</p>
          <ThemePreferenceControl showLabels className="mt-5 w-full max-w-sm" />
        </section>
      </div>
    </main>
  )
}
