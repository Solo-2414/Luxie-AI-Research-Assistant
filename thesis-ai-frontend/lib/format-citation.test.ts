import { describe, expect, it } from "vitest"
import { countReferences, findPaperIndexForCitation } from "./citations"
import { formatBibliography, formatCitation } from "./format-citation"
import type { PaperSource } from "./types"

const samplePaper: PaperSource = {
  title: "The {Effect} of X",
  authors: ["J. Smith", "A. Doe"],
  year: 2023,
  venue: "Journal of Tests",
  summary: "",
  url: "https://example.test/paper",
}

describe("formatCitation", () => {
  it("formats APA, MLA, Chicago, and BibTeX consistently", () => {
    expect(formatCitation(samplePaper, "APA")).toBe(
      "Smith, J., & Doe, A. (2023). The {Effect} of X. Journal of Tests. https://example.test/paper",
    )
    expect(formatCitation(samplePaper, "MLA")).toBe(
      'Smith, J., and A. Doe. "The {Effect} of X." Journal of Tests, 2023. https://example.test/paper',
    )
    expect(formatCitation(samplePaper, "Chicago")).toBe(
      'Smith, J., and A. Doe. 2023. "The {Effect} of X." Journal of Tests. https://example.test/paper',
    )
    expect(formatCitation(samplePaper, "Chicago")).not.toBe(formatCitation(samplePaper, "MLA"))

    const bibtex = formatCitation(samplePaper, "BibTeX")
    expect(bibtex).toContain("@article{")
    expect(bibtex).toContain("title = {The \\{Effect\\} of X}")
    expect(bibtex).toContain("author = {J. Smith and A. Doe}")
  })

  it("formats full names as APA surname and initials", () => {
    expect(formatCitation({ ...samplePaper, authors: ["Jane Q. Doe"] }, "APA"))
      .toMatch(/^Doe, J\. Q\. \(2023\)\./)
  })

  it("omits missing author, year, venue, and URL fields without placeholder names", () => {
    const paper: PaperSource = {
      title: "Untitled study",
      authors: ["Unknown Author"],
      year: null,
      summary: "",
    }

    expect(formatCitation(paper, "APA")).toBe("Untitled study. (n.d.).")
    expect(formatCitation(paper, "MLA")).toBe('"Untitled study." n.d.')
    expect(formatCitation(paper, "Chicago")).toBe('n.d. "Untitled study."')
    expect(formatCitation(paper, "BibTeX")).toMatch(/^@misc\{[^,]+,\n  title = \{Untitled study\}\n\}$/)
  })

  it("assigns unique BibTeX keys to repeated entries in a bibliography", () => {
    const bibliography = formatBibliography([samplePaper, samplePaper], "BibTeX")
    const keys = [...bibliography.matchAll(/^@article\{([^,]+),/gm)].map((match) => match[1])
    expect(keys).toHaveLength(2)
    expect(new Set(keys).size).toBe(2)
  })
})

describe("citation matching and counting", () => {
  const papers: PaperSource[] = [
    samplePaper,
    { ...samplePaper, title: "Another study", authors: ["M. Garcia"], year: 2022 },
  ]

  it("matches author-year and numbered citations, and rejects unknown references", () => {
    expect(findPaperIndexForCitation("Smith et al., 2023", papers)).toBe(0)
    expect(findPaperIndexForCitation("2", papers)).toBe(1)
    expect(findPaperIndexForCitation("Jones, 2023", papers)).toBe(-1)
  })

  it("counts matched citations without counting unmatched references", () => {
    expect(countReferences(
      "Smith et al. [Smith et al., 2023] and Garcia [Garcia, 2022]; [Unknown, 2021].",
      papers,
    )).toEqual([1, 1])
  })
})
