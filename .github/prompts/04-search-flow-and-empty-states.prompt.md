---
description: Filter chips, year range, Stop button, progress, friendly errors, better empty state
---

Improve the search experience and empty states. Files: research/page.tsx,
components/research-header.tsx, components/SearchInput.tsx, components/review-pane.tsx,
components/sources-pane.tsx, lib/api.ts, and luxie-backend/app/main.py for SSE.

1. Visible active filters + year range.
   - Lift filter state (limit, startYear, endYear, sort) into research/page.tsx.
   - Show active filters as removable chips under the search bar (e.g. "Last 5 years · 8
     results · Newest"), plus a "Reset filters" link when anything differs from defaults.
   - Add a custom From/To year input to the filters popover (the API already accepts
     `end_year`; the UI never exposes it). Validate (from <= to, sensible bounds).
   - Give the filter icon button a visible label on desktop ("Filters") and a dot/badge
     when non-default filters are active. Make the popover close on Escape and outside click.
   - Changing a filter after a search should offer "Apply" (re-run) rather than silently
     doing nothing.

2. Stop button and progress.
   - While loading, the Research button becomes a "Stop" button that aborts the request.
     If review text had already streamed, keep it and show a "Stopped" note.
   - Add SSE `status` events from the backend (e.g. {"type":"status","stage":"searching"},
     "ranking", "writing") and show friendly progress text in the skeleton:
     "Searching OpenAlex, arXiv and Semantic Scholar..." -> "Writing your review...".
     Keep the frontend tolerant of unknown event types (older backend).
   - After 8 seconds without a first event, show "The server may be waking up, this can take
     up to 30 seconds on the first search" (Render free tier cold start).

3. Friendly errors with retry.
   - Create `lib/errors.ts` that maps errors to plain-language messages: network/0 ("Can't
     reach Luxcie right now. Check your connection and try again."), 429 (guest limit ->
     auth modal; otherwise "Too many requests, please wait a moment"), 5xx ("Something went
     wrong on our side"), review failure (sources are still shown, with a notice).
   - Replace the developer-style strings ("Is the backend running?", "Research request
     failed (500)") in lib/api.ts and the error banner.
   - The error banner gets a "Try again" button that re-runs the last search and a dismiss
     button.

4. Better empty state in review-pane.tsx.
   - Replace the thin "No review yet" with: a short 3-step "How it works" (Search a topic ->
     Read the cited review -> Click citations to verify sources), more example topics, and,
     for logged-in users, their last 5 searches (reuse `fetchSearchHistory`) as clickable
     rows. Keep history in the search dropdown too, but make it also open via a small
     clock icon button, so it is discoverable.
   - Single source of truth for example queries: create `lib/sample-queries.ts` and remove
     the duplicates in SearchInput.tsx (SAMPLE_QUERIES), review-pane.tsx
     (suggestedQueries) and landing/page.tsx (sampleQueries).
   - Support Cmd/Ctrl+K and "/" to focus the search box, and show the hint in the input.

5. Search input details: submit on Enter must work with IME composition; the clear (x)
   button appears when there is text; trim and cap query length at the backend limit
   with a visible counter when close to it.

Acceptance criteria:
- Every non-default filter is visible as a chip and removable.
- A user can cancel a running search and keep partial output.
- No raw HTTP status or "backend" wording appears in user-facing errors.
- New users see how the product works without scrolling; returning users see their history.
- Old frontend still works against the new backend and vice versa (additive SSE events).
- tsc, pnpm build, pytest pass.
