# Project context

Luxcie AI is an academic research assistant. Users search a topic, the backend queries
OpenAlex, arXiv and Semantic Scholar, then streams an AI-written literature review (Gemini)
with clickable inline citations linked to source-paper cards.

- Frontend: `thesis-ai-frontend/`, Next.js (App Router), React 19, Tailwind CSS v4,
  shadcn + @base-ui/react, lucide-react, react-markdown. Package manager: pnpm.
- Backend: `luxie-backend/`, FastAPI, SQLAlchemy, Alembic, SSE streaming on `POST /api/research`.
  Auth uses an httpOnly cookie. Tests live in `luxie-backend/tests` (pytest).
- IMPORTANT: `thesis-ai-frontend/AGENTS.md` says this Next.js version has breaking changes.
  Before writing Next.js code, read the relevant guide in
  `thesis-ai-frontend/node_modules/next/dist/docs/` (run `pnpm install` first if missing).

# Working rules

- Make API changes ADDITIVE only. Never break the existing request/response contract.
- Match existing patterns: Tailwind utility classes, `cn()` helper, `components/ui/*`,
  `lucide-react` icons, `"use client"` only where needed.
- Never read, print, or commit secrets or `.env` files. Use `.env.example` only.
- Do not add dependencies unless the prompt explicitly allows it. Prefer what is installed.
- Accessibility is required: visible focus states, aria-labels on icon-only buttons,
  `role="status"`/`aria-live` for async updates, keyboard operable dialogs/menus, and
  color contrast of at least 4.5:1 for text.
- Minimum text size is 12px (`text-xs`). Do not use `text-[0.68rem]` or `text-[0.7rem]`.
- Test layouts at 375px, 700px, 900px and 1280px wide.
- After every change run: `npx tsc --noEmit` and `pnpm build` (frontend), and
  `python -m pytest -q` (backend). Fix failures before finishing.
- Before editing, state a short plan listing the files you will touch. After editing,
  summarize what changed and anything you deliberately did not do.
