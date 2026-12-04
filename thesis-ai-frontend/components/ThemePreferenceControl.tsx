"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "@/context/ThemeContext"
import type { ThemePreference } from "@/lib/theme"

const preferences: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

export function ThemePreferenceControl({
  showLabels = false,
  className = "",
}: {
  showLabels?: boolean
  className?: string
}) {
  const { preference, setThemePreference } = useTheme()

  return (
    <div role="group" aria-label="Appearance" className={`flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-900 ${className}`}>
      {preferences.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setThemePreference(value)}
          aria-label={`${label} appearance`}
          aria-pressed={preference === value}
          title={label}
          className={`inline-flex min-h-9 min-w-9 flex-1 items-center justify-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage ${preference === value ? "bg-luxcie-sage-soft text-luxcie-ink dark:bg-gray-700 dark:text-white" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"}`}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {showLabels ? <span>{label}</span> : null}
        </button>
      ))}
    </div>
  )
}
