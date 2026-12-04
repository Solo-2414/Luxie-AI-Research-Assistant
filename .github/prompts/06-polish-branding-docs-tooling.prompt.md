---
description: Branding, remove fake claims, metadata, README, CI and pnpm cleanup
---

Final cleanup. Keep it low-risk.

1. Brand consistency. Standardize ALL user-facing strings to "Luxcie AI" (title, metadata,
   landing, auth, aria-labels, export file names like luxcie-literature-review.md, emails).
   Do not rename folders or the Python package. Keep a single `APP_NAME` constant in
   lib/config.ts and use it.

2. Unverifiable claims. Remove "~12 sec average" from the landing page, and replace the
   invented quote on the auth screen ("The fastest route from a research question to a
   defensible first draft.") with factual copy about what the product does. Do not
   introduce new numeric claims.

3. Metadata and assets.
   - Remove `generator: 'v0.app'` from layout.tsx and write a descriptive metadata block
     (title template, description, openGraph, twitter card, icons).
   - Add `app/not-found.tsx` and `app/error.tsx` (friendly, branded, with a link home and a
     retry button).
   - Delete unused template assets in public/ (`placeholder*.png|jpg|svg`) after grepping
     that nothing references them. Delete `lib/data.ts` (SAMPLE_RESPONSE) and any other
     dead code if unused. Tell me what you deleted.

4. Auth form polish (AuthScreen.tsx).
   - Show "At least 8 characters" helper text under the password field and validate before
     submit with inline errors (do not rely on browser-native tooltips only).
   - Make the floating label behavior correct for autofilled values.
   - Do NOT implement forgot-password (the backend has no reset flow). Instead, add a
     clearly marked `// TODO` and list it in the README roadmap.

5. Tooling.
   - Unify on pnpm: set `packageManager` in thesis-ai-frontend/package.json to the pnpm
     major used in CI (currently pnpm 9, the file says pnpm@12.3.4, which looks wrong),
     delete `package-lock.json`, keep `pnpm-lock.yaml`.
   - Rename the package from "my-project" to "luxcie-frontend". Add `typecheck`
     (`tsc --noEmit`) and `test` scripts.
   - Update .github/workflows/ci.yml so the frontend job runs typecheck, tests and
     `pnpm build`. Add lint only if `pnpm add -D eslint eslint-config-next` works with
     the existing eslint.config.mjs; otherwise skip lint and note it.
   - Add `.github/pull_request_template.md` with a checklist (tsc, build, pytest,
     screenshots at 375/700/1280).
   - Add the root `package.json` cleanup: it is an empty placeholder; either remove it or
     turn it into a small workspace-level script file (`dev`, `test`) without adding deps.

6. Docs. Replace the default create-next-app README in thesis-ai-frontend and add a root
   README.md with: what Luxcie is, feature list, architecture diagram (a mermaid block:
   Next.js <-> FastAPI <-> OpenAlex / arXiv / Semantic Scholar / Gemini / Postgres),
   local setup for both apps, env var table (names and descriptions only, no values),
   deployment notes (Render + Vercel), testing commands, and a roadmap
   (forgot password, library tags, shared reviews).

7. Gemini model. Do NOT change `GEMINI_MODEL` defaults. Add a note in the README and
   `.env.example` telling maintainers to verify the model ID against Google's current model
   list, and make the backend log a clear warning at startup if the model is not found.

Acceptance criteria:
- `grep -ri "luxie" thesis-ai-frontend/app thesis-ai-frontend/components` returns nothing
  user-facing.
- CI passes locally via the same commands the workflow runs.
- Final summary lists every file deleted, renamed or added.
