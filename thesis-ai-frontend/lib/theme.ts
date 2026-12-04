export type Theme = "light" | "dark"
export type ThemePreference = Theme | "system"

export function getNextThemePreference(
  preference: ThemePreference,
  resolvedTheme: Theme,
  systemTheme: Theme,
): ThemePreference {
  if (preference === "system") return resolvedTheme === "dark" ? "light" : "dark"
  return preference === systemTheme ? "system" : systemTheme
}
