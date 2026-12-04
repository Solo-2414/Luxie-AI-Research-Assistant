"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "@/context/ThemeContext"

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { preference, resolvedTheme, nextPreference, toggleTheme } = useTheme()
  const nextLabel = nextPreference === "system" ? "system theme" : `${nextPreference} mode`
  const currentLabel = preference === "system" ? "system" : `${preference} mode`
  const Icon = preference === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Appearance: ${currentLabel}. Switch to ${nextLabel}.`}
      title={`Appearance: ${currentLabel}`}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800 ${className}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}
