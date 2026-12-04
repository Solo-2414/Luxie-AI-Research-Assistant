import { describe, expect, it } from "vitest"
import { getNextThemePreference } from "./theme"

describe("getNextThemePreference", () => {
  it("starts with the mode opposite the system preference", () => {
    expect(getNextThemePreference("system", "light", "light")).toBe("dark")
    expect(getNextThemePreference("system", "dark", "dark")).toBe("light")
  })

  it("cycles through both manual modes and back to the system preference", () => {
    expect(getNextThemePreference("dark", "dark", "light")).toBe("light")
    expect(getNextThemePreference("light", "light", "light")).toBe("system")
    expect(getNextThemePreference("light", "light", "dark")).toBe("dark")
    expect(getNextThemePreference("dark", "dark", "dark")).toBe("system")
  })
})
