# Luxcie AI frontend

The frontend for Luxcie AI, an academic research workspace for searching papers, reading citation-linked literature reviews, saving research, and exporting citations.

## Development

```bash
pnpm install
pnpm dev
```

Set `NEXT_PUBLIC_API_URL` in `.env.local` to the FastAPI backend URL. See the [root README](../README.md) for complete local setup, environment-variable descriptions, architecture, and deployment notes.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm build
```

This project uses Next.js App Router, React, Tailwind CSS, and Vitest. Use pnpm 9 to match CI.

## Environment

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL for the FastAPI backend. |
| `NEXT_PUBLIC_CLARITY_ID` | Optional Microsoft Clarity project ID; analytics load only in production. |

Verify the configured Gemini model ID against [Google's current model list](https://ai.google.dev/gemini-api/docs/models) before deploying; the backend default is intentionally managed separately.
