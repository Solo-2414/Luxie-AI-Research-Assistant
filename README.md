# Luxcie AI

Luxcie AI is an academic research assistant that searches scholarly indexes and helps researchers explore literature reviews with citations linked to source papers.

## Features

- Search OpenAlex, arXiv, and Semantic Scholar from one research workspace.
- Read AI-generated literature reviews grounded in the returned papers.
- Explore citations, filter results, and save research to a personal library.
- Export references in common citation formats and download reviews.
- Sign in with email or Google OAuth.

## Architecture

```mermaid
flowchart LR
  Browser[Browser] <--> Frontend[Next.js frontend]
  Frontend <--> Backend[FastAPI backend]
  Backend <--> OpenAlex[OpenAlex]
  Backend <--> Arxiv[arXiv]
  Backend <--> SemanticScholar[Semantic Scholar]
  Backend <--> Gemini[Gemini]
  Backend <--> Postgres[Postgres / Supabase]
```

The local backend can use SQLite; production persistence can use PostgreSQL through Supabase.

## Local setup

### Backend

```powershell
cd luxie-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

On macOS or Linux, activate the virtual environment with `source .venv/bin/activate` and copy the example using `cp .env.example .env`.

### Frontend

In another terminal:

```powershell
cd thesis-ai-frontend
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

The frontend runs at `http://localhost:3000`; the backend runs at `http://localhost:8000`. Configure OAuth and external service credentials in the backend environment as needed. Do not commit populated environment files.

## Environment variables

Variable names and purposes only; provide values in local or deployment settings.

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Frontend base URL for the backend API. |
| `NEXT_PUBLIC_CLARITY_ID` | Optional Microsoft Clarity project ID. |
| `DATABASE_URL` | SQLAlchemy database connection; blank uses local SQLite. |
| `SECRET_KEY` | Secret used to sign authentication tokens. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Authentication token lifetime. |
| `COOKIE_SECURE` | Require HTTPS for authentication cookies in production. |
| `TRUST_PROXY` | Trust forwarded client IP headers behind a proxy. |
| `FRONTEND_ORIGINS` | Comma-separated frontend origins allowed by CORS. |
| `FRONTEND_ORIGIN` | Legacy single-origin fallback. |
| `FRONTEND_URL` | Frontend destination used by authentication flows. |
| `GOOGLE_CLIENT_ID` | Google OAuth client identifier. |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret. |
| `GOOGLE_REDIRECT_URI` | Google OAuth callback URL. |
| `GOOGLE_API_KEYS` | Comma-separated Gemini API keys for review generation. |
| `GOOGLE_API_KEY` | Single-key fallback for Gemini review generation. |
| `GEMINI_MODEL` | Gemini model ID used for review and query generation. |
| `SEMANTIC_SCHOLAR_API_KEY` | Optional Semantic Scholar API key. |
| `REDIS_URL` | Optional Redis URL for shared cache and rate limits. |

Verify `GEMINI_MODEL` against [Google's current model list](https://ai.google.dev/gemini-api/docs/models) before deployment. The default model ID is intentionally unchanged; the backend warns at startup if it cannot find that model for the configured keys.

## Testing

```powershell
cd thesis-ai-frontend
pnpm typecheck
pnpm test
pnpm build

cd ..\luxie-backend
python -m pytest -q
```

## Deployment

- **Backend:** deploy `luxie-backend/` on Render using the included `render.yaml`. Set database, CORS, OAuth, and provider credentials in Render's environment settings. Apply Alembic migrations during deployment.
- **Frontend:** deploy `thesis-ai-frontend/` on Vercel. Set `NEXT_PUBLIC_API_URL` to the deployed backend URL and include the Vercel origin in backend `FRONTEND_ORIGINS`.
- Configure the Google OAuth callback URL to the deployed backend callback endpoint and use HTTPS in production.

## Roadmap

- Forgot-password and password-reset flow.
- Tags for saved library items.
- Shared literature reviews.
