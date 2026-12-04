import { describe, expect, it } from "vitest"
import { ResearchApiError } from "./api"
import { getResearchErrorMessage } from "./errors"
import { APP_NAME } from "./config"

describe("getResearchErrorMessage", () => {
  it("uses a connection message for network failures", () => {
    expect(getResearchErrorMessage(new ResearchApiError("internal detail", 0), false))
      .toBe(`Can't reach ${APP_NAME} right now. Check your connection and try again.`)
  })

  it("uses a plain-language message for rate limits", () => {
    expect(getResearchErrorMessage(new ResearchApiError("internal detail", 429), false))
      .toBe("Too many requests, please wait a moment.")
  })

  it("keeps a review failure distinct when sources have already arrived", () => {
    expect(getResearchErrorMessage(new ResearchApiError("internal detail", 502, true), true))
      .toBe("Your sources are ready, but we couldn't write the review. Try again.")
  })

  it("does not expose raw status details for server errors", () => {
    expect(getResearchErrorMessage(new ResearchApiError("500: internal detail", 500), false))
      .toBe("Something went wrong on our side.")
  })
})
