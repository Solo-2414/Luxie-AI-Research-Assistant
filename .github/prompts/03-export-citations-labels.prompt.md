---
description: Unify citation formatting, fix Chicago, add BibTeX export, honest labels, citation hover previews
---

Fix the export/citation inconsistencies and misleading labels. Files:
research/page.tsx, components/export-footer.tsx, components/CiteModal.tsx,
components/source-card.tsx, components/sources-pane.tsx, components/citation-badge.tsx,
components/review-markdown.tsx, lib/citations.ts, app/landing/page.tsx.

1. Single citation formatter. Citation formatting is currently duplicated in
   research/page.tsx (`formatCitation`, which formats Chicago identically to MLA, which is
   wrong) and CiteModal.tsx. Create `lib/format-citation.ts` exporting
   `formatCitation(paper, style)` for "APA" | "MLA" | "Chicago" | "BibTeX" and a
   `formatBibliography(papers, style)` helper. Implement each style correctly:
   - APA 7: Authors (Year). Title. Venue. URL
   - MLA 9: Last, First, et al. "Title." Venue, Year. URL
   - Chicago (author-date): Last, First. Year. "Title." Venue. URL
   - BibTeX: valid entry, unique key, braces escaped in titles, `@article` or `@misc`
     when there is no venue.
   Use it from BOTH the export menu and CiteModal. Handle missing authors/year/venue
   without printing "undefined" or "Unknown Author" in awkward places.

2. Export menu (export-footer.tsx):
   - Offer APA, MLA, Chicago, BibTeX as copy actions, plus "Download .bib file",
     "Copy review", "Download Markdown", "Print / Save PDF".
   - Guests: the Export button is enabled but clicking it only shows the sign-in wall. Show a
     small lock icon and tooltip text "Sign in to export", so it is not a surprise.
   - Status messages must disappear reliably (clear timers on unmount).
   - Make the print output clean: add `@media print` styles in globals.css that hide the
     header, footer, pagination and feedback button, and show review + numbered sources.

3. Honest labels. Replace judgmental wording derived only from year:
   - "X% Thesis Compliant (Recent Literature)" -> "X of Y published in the last 5 years".
   - "Recent Study" / "Foundational Theory" -> "Last 5 yrs" / "Older".
   - Filter presets "Thesis Standard (Last 5 Yrs)" / "Leading-Edge (Last 3 Yrs)" ->
     "Last 5 years" / "Last 3 years" ("All time" stays).
   Define the 5-year window as one constant in lib/ (e.g. `RECENT_YEARS = 5`).

4. Citation hover previews (core promise is "citations you can verify"):
   - Citation badges currently show bare numbers like "1". Add an accessible preview
     (use @base-ui/react Popover or Tooltip, already installed) that opens on hover AND
     keyboard focus AND tap, showing: paper title, first authors, year, source badge and a
     "Jump to source" action. Matched badges stay clickable (scroll + highlight the card).
     Unmatched citations stay static, but get a title attribute "No matching source found".
   - Make sure it works inside the streaming review without flicker.

5. Landing page claims: the features copy says "Copy APA, MLA, or BibTeX", which must match
   the real export menu after step 2 (APA, MLA, Chicago, BibTeX).

6. Add unit tests (vitest is allowed as a devDependency for this task only) for
   `formatCitation` (all four styles, missing fields), `findPaperIndexForCitation` and
   `countReferences`. Add a `"test"` script to package.json and a CI step.

Acceptance criteria:
- Chicago output differs from MLA and is correct for a sample paper.
- The same paper produces identical citations in the Cite dialog and the Export menu.
- Hovering/focusing a citation shows the paper preview; Escape closes it.
- No remaining occurrences of "Thesis Compliant", "Foundational Theory" or "Thesis Standard".
- tsc, pnpm build, vitest and pytest pass.
