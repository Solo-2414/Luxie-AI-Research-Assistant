"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { BookOpen, ChevronLeft, ChevronRight, FlaskConical, MessageCircle, Settings } from "lucide-react"
import { TransitionLink } from "@/components/TransitionLink"
import { ThemePreferenceControl } from "@/components/ThemePreferenceControl"

const navigation = [
  { href: "/research", label: "Research", icon: FlaskConical },
  { href: "/library", label: "Library", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function WorkspaceSidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside aria-label="Workspace navigation" className={`flex h-16 w-full shrink-0 items-center justify-between gap-1 border-b border-gray-200 bg-white px-2 transition-[width] duration-200 dark:border-gray-700 dark:bg-gray-950 md:h-dvh md:flex-col md:items-stretch md:justify-start md:gap-0 md:border-b-0 md:border-r md:py-5 ${collapsed ? "md:w-16 md:px-2" : "md:w-56 md:px-4"}`}>
      <div className={`flex min-w-0 items-center gap-1 md:w-full md:flex-col md:items-stretch ${collapsed ? "md:gap-3" : "md:gap-0"}`}>
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-controls="workspace-sidebar-navigation"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          {collapsed
            ? <ChevronRight className="h-4 w-4" aria-hidden="true" />
            : <ChevronLeft className="h-4 w-4" aria-hidden="true" />}
        </button>
        <nav id="workspace-sidebar-navigation" aria-label="Main navigation" className={`flex min-w-0 items-center gap-1 md:flex-col md:items-stretch ${collapsed ? "md:gap-1" : ""}`}>
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <TransitionLink
                key={href}
                href={href}
                aria-label={label}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-xs font-medium transition-colors sm:px-2 md:px-3 md:text-sm ${collapsed ? "md:justify-center md:px-0" : ""} ${active ? "bg-luxcie-sage-soft text-luxcie-ink dark:bg-gray-800 dark:text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"}`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span className="hidden sm:inline">{label}</span> : null}
              </TransitionLink>
            )
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2 md:mt-auto md:flex-col md:items-stretch md:gap-4">
        <div className="hidden md:block">
          {!collapsed ? <p className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-gray-400">Appearance</p> : null}
          <ThemePreferenceControl className={collapsed ? "w-full flex-col" : "w-full"} />
        </div>
        <ThemePreferenceControl className="w-28 md:hidden" />
        <button
          type="button"
          data-tally-open="kdLYYR"
          data-tally-layout="modal"
          data-tally-emoji-text="💡"
          aria-label="Share feedback"
          title={collapsed ? "Share feedback" : undefined}
          className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white sm:px-2 md:px-3 md:text-sm ${collapsed ? "md:justify-center md:px-0" : ""}`}
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed ? <span className="hidden md:inline">Share feedback</span> : null}
        </button>
      </div>
    </aside>
  )
}
