---
description: Dark mode, contrast, text size and accessible dialogs
---

Add dark mode and fix readability. This is a broad styling sweep, so do it in small,
reviewable commits (one per area) and keep behavior unchanged.

1. Theme infrastructure (no new dependencies).
   - `app/layout.tsx` hard-codes `<html className="light">`. Remove that and add a small
     client ThemeProvider (`context/ThemeContext.tsx`) supporting "system" | "light" |
     "dark", persisted in localStorage (wrap in try/catch), toggling the `dark` class on
     <html> (Tailwind's `@custom-variant dark` already targets `.dark`).
   - Prevent a flash of wrong theme with a tiny inline script in the layout <head> that
     applies the saved theme before hydration (use `suppressHydrationWarning` on <html>).
   - Add a theme toggle (Sun/Moon/Monitor) to the user menu and to the landing nav.
   - Fix `viewport.themeColor` so it follows the active theme.

2. Replace hard-coded colors with semantic tokens in every component and page:
   `bg-white` -> `bg-background`/`bg-card`, `text-gray-900/700` -> `text-foreground`,
   `text-gray-500/400` -> `text-muted-foreground`, `border-gray-200` -> `border-border`,
   `bg-gray-50/100` -> `bg-muted`, and the slate-*/hard-coded hex colors on landing and auth
   screens. Add dark values for the brand tokens (`--luxcie-ink`, `--luxcie-sage`,
   `--luxcie-sage-soft`, `--luxcie-clay`) in `.dark` in globals.css. In dark mode the
   "ink" color must not become invisible text-on-dark; define pairs, not just inversions.
   Source badges (Semantic Scholar/OpenAlex/arXiv) and amber/green/red notices need dark
   variants too.

3. Contrast and size pass.
   - Replace `text-[0.68rem]` and `text-[0.7rem]` with `text-xs`.
   - Informational text currently using `text-gray-400` on white fails contrast; use the
     muted-foreground token, tuned to >= 4.5:1 in both themes.
   - Check focus rings are visible on both themes for every button, link, input and
     custom control.

4. Motion and misc accessibility.
   - Respect `prefers-reduced-motion` for the landing page animations and
     `luxcie-fade-*` classes in globals.css (check they are already disabled; fix if not).
   - Dialogs (AuthModal, LogoutDialog, CiteModal, CitingPapersSheet): add focus trapping,
     Escape to close, return focus to the trigger, and lock body scroll. Prefer the
     @base-ui/react Dialog primitive if it is simpler than hand-rolling.
   - Add a "Skip to results" link at the top of the research page.

Acceptance criteria:
- Light, dark and system modes all work on /landing, /login, /signup, /research, /library,
  with no flash of the wrong theme on reload.
- No `text-gray-400` or sub-12px text remains for informational content.
- All dialogs are keyboard-accessible (Tab trapped, Esc closes, focus returns).
- tsc and pnpm build pass.
