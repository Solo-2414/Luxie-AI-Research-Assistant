"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { getNextThemePreference, type Theme, type ThemePreference } from "@/lib/theme"

interface ThemeContextValue {
  preference: ThemePreference
  resolvedTheme: Theme
  nextPreference: ThemePreference
  toggleTheme: () => void
}

const STORAGE_KEY = "luxcie-theme"
const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>("system")
  const [systemTheme, setSystemTheme] = useState<Theme>("light")
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const updateSystemTheme = () => setSystemTheme(mediaQuery.matches ? "dark" : "light")
    updateSystemTheme()
    mediaQuery.addEventListener("change", updateSystemTheme)

    try {
      const savedPreference = window.localStorage.getItem(STORAGE_KEY)
      if (savedPreference === "light" || savedPreference === "dark") {
        setPreference(savedPreference)
      }
    } catch (error) {
      console.error("Unable to read the saved theme preference.", error)
    }

    setInitialized(true)
    return () => mediaQuery.removeEventListener("change", updateSystemTheme)
  }, [])

  const resolvedTheme = preference === "system" ? systemTheme : preference
  const nextPreference = getNextThemePreference(preference, resolvedTheme, systemTheme)

  useEffect(() => {
    if (!initialized) return
    const root = document.documentElement
    root.classList.toggle("dark", resolvedTheme === "dark")
    root.classList.toggle("light", resolvedTheme === "light")
    root.style.colorScheme = resolvedTheme
  }, [initialized, resolvedTheme])

  const toggleTheme = useCallback(() => {
    const nextPreference = getNextThemePreference(preference, resolvedTheme, systemTheme)
    setPreference(nextPreference)
    try {
      if (nextPreference === "system") {
        window.localStorage.removeItem(STORAGE_KEY)
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextPreference)
      }
    } catch (error) {
      console.error("Unable to save the theme preference.", error)
    }
  }, [preference, resolvedTheme, systemTheme])

  const value = useMemo(
    () => ({ preference, resolvedTheme, nextPreference, toggleTheme }),
    [nextPreference, preference, resolvedTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error("useTheme must be used within a ThemeProvider")
  return context
}
