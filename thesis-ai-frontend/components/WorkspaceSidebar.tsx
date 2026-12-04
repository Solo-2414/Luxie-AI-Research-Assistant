"use client"

import { usePathname } from "next/navigation"
import { BookOpen, FlaskConical, MessageCircle, Settings } from "lucide-react"
import { TransitionLink } from "@/components/TransitionLink"
import { ThemePreferenceControl } from "@/components/ThemePreferenceControl"

const navigation = [
  { href: "/research", label: "Research", icon: FlaskConical },
  { href: "/library", label: "Library", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function WorkspaceSidebar() {
  const pathname = usePathname()

  return (
    <aside aria-label="Workspace navigation" className="flex w-full shrink-0 items-center justify-between gap-1 border-b border-gray-200 bg-white px-2 py-2 dark:border-gray-700 dark:bg-gray-950 md:h-dvh md:w-56 md:flex-col md:items-stretch md:justify-start md:gap-0 md:border-b-0 md:border-r md:px-4 md:py-5">
      <nav aria-label="Main navigation" className="flex min-w-0 items-center gap-1 md:flex-col md:items-stretch">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <TransitionLink
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-xs font-medium transition-colors sm:px-2 md:px-3 md:text-sm ${active ? "bg-luxcie-sage-soft text-luxcie-ink dark:bg-gray-800 dark:text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </TransitionLink>
          )
        })}
      </nav>

      <div className="flex items-center gap-2 md:mt-auto md:flex-col md:items-stretch md:gap-4">
        <div className="hidden md:block">
          <p className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-gray-400">Appearance</p>
          <ThemePreferenceControl className="w-full" />
        </div>
        <ThemePreferenceControl className="w-28 md:hidden" />
        <button
          type="button"
          data-tally-open="kdLYYR"
          data-tally-layout="modal"
          data-tally-emoji-text="💡"
          aria-label="Share feedback"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white sm:px-2 md:px-3 md:text-sm"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Share feedback</span>
        </button>
      </div>
    </aside>
  )
}
