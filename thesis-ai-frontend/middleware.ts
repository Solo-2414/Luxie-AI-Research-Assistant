import { NextRequest, NextResponse } from "next/server"

const AUTH_ROUTES = new Set(["/login", "/signup"])

// Only works when the API cookie is visible to the frontend (same site or localhost);
// the API itself remains the source of truth for authentication.
export function middleware(request: NextRequest) {
  const authenticated = Boolean(request.cookies.get("access_token")?.value)
  if (authenticated && AUTH_ROUTES.has(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/research", request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/login", "/signup"],
}
