---
description: Fix the 4 critical bugs: 640-767px blank screen, user menu/logout, sort conflict, review regeneration on paging
---

Fix these four bugs in the Luxcie AI repo. Read the files first and give me a short plan
before editing.

BUG 1: Results area is blank between 640px and 767px wide.
File: thesis-ai-frontend/app/research/page.tsx.
The mobile tab view uses `sm:hidden` (hidden from 640px up) but the split two-pane view uses
`hidden md:grid` (visible from 768px up), so neither shows in between.
- Make the tab view and tab nav use `md:hidden`, so the breakpoint matches the split view.
- Update the `window.matchMedia("(max-width: 639px)")` check in `handleCitation` to
  `(max-width: 767px)`.
- The mobile tab nav uses a hard-coded `sticky top-24`. Remove the magic number: either put
  the tab nav inside the sticky header container or measure the header height with a
  ResizeObserver and expose it as a CSS variable (e.g. `--header-h`). It must not overlap
  the header when the header wraps on narrow screens.

BUG 2: No logout or account UI on the research page.
- Create `components/user-menu.tsx` and render it in `research-header.tsx` using `useAuth()`.
- Logged in: circular avatar with the user's initial, opening a menu (use the existing
  dropdown-menu component) showing full name + email, a "Library" link (/library, which
  Prompt 2 builds; add it now but it may 404 until then, or hide it behind a constant
  flag), and "Log out". Log out must open the existing `LogoutDialog` for confirmation,
  then call `logout()`, show a toast, and go to /login.
- Guest: show "Sign in" and "Sign up" buttons (icon-only or compact on mobile).
- On the landing page, make Logout reachable on mobile as well (it is currently
  `hidden sm:inline`), for example by moving it into the same user menu.

BUG 3: Sort order conflicts.
The header's sort setting (relevance vs newest) is ignored because
`components/sources-pane.tsx` defaults to "newest" and re-sorts on the client, and sorting
only covers the current page because the backend paginates.
- Make the sort order ONE shared piece of state, lifted to `app/research/page.tsx`, with
  options: relevance (default), newest, oldest, most-cited.
- Add a backward-compatible optional `sort` query parameter to `POST /api/research` in
  luxie-backend/app/main.py (values: relevance | newest | oldest | citations), applied to the
  full result list BEFORE pagination. Keep `sort_by_recent` working as an alias for `newest`.
- Remove the client-side re-sorting from SourcesPane; it should display papers in the order
  it receives them. Keep the sort Select in SourcesPane but make it call back to the page,
  which re-runs the search (or re-slices cached results, see Bug 4).
- Add backend tests for each sort option and for pagination consistency.

BUG 4: Changing pages regenerates the whole AI review.
Read the `/api/research` handler in luxie-backend/app/main.py (around the
`StreamingResponse`) and `streamResearch` in thesis-ai-frontend/lib/api.ts first.
- The review should be generated ONCE per (query + filters) and then reused when the user
  pages through sources. Page 2+ should only fetch papers and must not call Gemini.
  Suggested approach: add an optional query param `include_review` (default true) which the
  frontend sets to false for page > 1, and keep the existing review text in state.
- Source numbering must be GLOBAL across pages (page 2 with limit 8 starts at 9), and
  citation badges in the review must keep mapping to the right paper. If the review only
  cites page-1 papers, make sure `findPaperIndexForCitation` and `countReferences` still work
  when page-2 papers are shown (keep a `reviewPapers` list separate from the displayed
  `papers` list if needed).
- Add a small note in the UI on page 2+: "Review is based on the top results from page 1."
- Cache identical review requests on the backend for a short TTL using whatever caching the
  project already uses for papers (see limiter.py / scholar.py), so repeating a search does
  not spend extra Gemini quota.

Acceptance criteria:
- At widths 375, 700, 900, 1280 results are always visible; tabs only below 768px.
- Logged-in users can log out from the research page on desktop and mobile.
- Selecting "Newest" or "Most cited" reorders ALL results, not just the visible page.
- Clicking Next/Previous does not trigger a new Gemini call and does not clear the review.
- tsc, pnpm build and pytest all pass.
