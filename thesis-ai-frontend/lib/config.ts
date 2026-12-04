export const APP_NAME = "Luxcie AI"

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL

if (!configuredApiUrl && process.env.NODE_ENV === "production") {
  console.warn("NEXT_PUBLIC_API_URL is not set; falling back to http://localhost:8000")
}

export const API_BASE_URL = (configuredApiUrl || "http://localhost:8000").replace(/\/+$/, "")
