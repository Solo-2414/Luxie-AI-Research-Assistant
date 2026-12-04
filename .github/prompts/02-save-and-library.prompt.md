---
description: Build Save button and Library page using the existing saved-research backend
---

The backend already has a "saved research" API (luxie-backend/app/routers/saved.py and its
schemas in schemas.py) but the frontend never uses it. Build the frontend for it. Read
saved.py, schemas.py and models.py first to learn the exact request/response shapes, and
read lib/api.ts to follow its existing fetch/error conventions.

1. API client: add `saveResearch`, `fetchSavedList`, `fetchSavedItem`, `deleteSavedItem` to
   lib/api.ts with typed responses, using `credentials: "include"` and `ResearchApiError`.

2. Save button on the research page:
   - Add a "Save" button (Bookmark icon) near the Export button in `export-footer.tsx`, and
     also in the "Literature Review" pane header.
   - Disabled while loading or when there are no results.
   - Guests clicking it open the existing AuthModal with the message
     "Create a free account to save your research."
   - On success show a toast/status ("Saved to your library") with a link to /library;
     the button changes to a "Saved" state (check icon) and does not allow duplicate saves of
     the same result. Handle errors with a friendly message and retry.

3. Library page at `app/library/page.tsx`:
   - Requires login; guests are redirected to /login (use the same pattern as
     middleware.ts or check useAuth()).
   - Lists saved items newest first: query, date (relative), source count, and a one-line
     review excerpt. Include a search/filter box over saved titles.
   - Opening an item loads it back into the research workspace view (restore the review text
     and papers; route to /research with the item loaded, for example /research?saved=<id>,
     handled in research/page.tsx).
   - Delete with a confirmation dialog (reuse the LogoutDialog styling) and an undo-style
     toast if easy.
   - Loading skeletons, an empty state ("Nothing saved yet. Run a search and press Save"), and
     an error state with Retry.
   - Same header/branding as other pages; add a link to Library from the user menu.

4. Tests: if the backend saved router lacks tests for list/get/delete ownership (a user must
   never read another user's item), add them in luxie-backend/tests/test_auth_and_saved.py.

Acceptance criteria:
- A logged-in user can save a result, see it in /library, reopen it, and delete it.
- Guests get the sign-in prompt, never an unhandled error.
- tsc, pnpm build and pytest pass.
