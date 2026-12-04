import { ResearchApiError } from "./api"
import { APP_NAME } from "./config"

export function getResearchErrorMessage(error: unknown, hasSources: boolean): string {
  if (!(error instanceof ResearchApiError)) {
    return error instanceof TypeError
      ? `Can't reach ${APP_NAME} right now. Check your connection and try again.`
      : "Something went wrong on our side."
  }

  if (error.status === 0) {
    return `Can't reach ${APP_NAME} right now. Check your connection and try again.`
  }
  if (error.status === 429) {
    return "Too many requests, please wait a moment."
  }
  if (error.isReviewFailure && hasSources) {
    return "Your sources are ready, but we couldn't write the review. Try again."
  }
  if (error.status >= 500) {
    return hasSources
      ? "Your sources are ready, but we couldn't write the review. Try again."
      : "Something went wrong on our side."
  }
  return error.message || "Something went wrong. Please try again."
}
