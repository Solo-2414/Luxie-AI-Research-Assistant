import type { PaperSource } from "./types"

export type CitationStyle = "APA" | "MLA" | "Chicago" | "BibTeX"
export type ExportAction = CitationStyle | "copy" | "markdown" | "print" | "bibtex-download"

function cleanAuthors(paper: PaperSource): string[] {
  return paper.authors
    .map((author) => author.trim())
    .filter((author) => author && !/^unknown author(s)?$/i.test(author))
}

function displayTitle(paper: PaperSource): string {
  return paper.title.trim() || "Untitled work"
}

function displayYear(paper: PaperSource): string {
  return paper.year === null ? "n.d." : String(paper.year)
}

function venue(paper: PaperSource): string {
  return paper.venue?.trim() || ""
}

function invertName(author: string): string {
  if (author.includes(",")) return author.trim()
  const parts = author.trim().split(/\s+/)
  if (parts.length < 2) return author
  const surname = parts.pop()
  return `${surname}, ${parts.join(" ")}`
}

function formatApaName(author: string): string {
  let surname: string
  let givenNames: string
  if (author.includes(",")) {
    const [familyName, ...given] = author.split(",")
    surname = familyName.trim()
    givenNames = given.join(" ")
  } else {
    const parts = author.trim().split(/\s+/)
    surname = parts.pop() ?? ""
    givenNames = parts.join(" ")
  }
  const initials = givenNames
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((name) => `${name[0].toUpperCase()}.`)
    .join(" ")
  return initials ? `${surname}, ${initials}` : surname
}

function formatApaAuthors(authors: string[]): string {
  if (authors.length === 0) return ""
  const names = authors.map(formatApaName)
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]}, & ${names[1]}`
  return `${names.slice(0, -1).join(", ")}, & ${names[names.length - 1]}`
}

function formatMlaAuthors(authors: string[]): string {
  if (authors.length === 0) return ""
  if (authors.length === 1) return invertName(authors[0])
  if (authors.length === 2) return `${invertName(authors[0])}, and ${authors[1]}`
  return `${invertName(authors[0])}, et al.`
}

function formatChicagoAuthors(authors: string[]): string {
  if (authors.length === 0) return ""
  if (authors.length === 1) return invertName(authors[0])
  if (authors.length > 3) return `${invertName(authors[0])}, et al.`
  const names = [invertName(authors[0]), ...authors.slice(1)]
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`
}

function escapeBibtex(value: string): string {
  return value.replace(/[{}]/g, "\\$&")
}

function bibtexKey(paper: PaperSource): string {
  const authors = cleanAuthors(paper)
  const surname = authors.length > 0 ? authors[0].trim().split(/\s+/).pop() : "paper"
  const firstWord = displayTitle(paper).split(/\s+/)[0]
  const identity = paper.paperId || `${authors.join("|")}|${paper.year ?? ""}|${displayTitle(paper)}|${paper.url ?? ""}`
  let hash = 2166136261
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619)
  }
  const suffix = (hash >>> 0).toString(36)
  const base = `${surname}${paper.year ?? "nd"}${firstWord}`.replace(/[^a-zA-Z0-9]/g, "")
  return `${base || "paper"}${suffix}`
}

function formatBibtex(paper: PaperSource, key: string): string {
  const authors = cleanAuthors(paper)
  const workVenue = venue(paper)
  const fields = [`  title = {${escapeBibtex(displayTitle(paper))}}`]
  if (authors.length > 0) fields.push(`  author = {${authors.join(" and ")}}`)
  if (paper.year !== null) fields.push(`  year = {${paper.year}}`)
  if (workVenue) fields.push(`  journal = {${escapeBibtex(workVenue)}}`)
  if (paper.url?.trim()) fields.push(`  url = {${escapeBibtex(paper.url.trim())}}`)
  return `@${workVenue ? "article" : "misc"}{${key},\n${fields.join(",\n")}\n}`
}

export function formatCitation(paper: PaperSource, style: CitationStyle): string {
  const authors = cleanAuthors(paper)
  const title = displayTitle(paper)
  const year = displayYear(paper)
  const workVenue = venue(paper)
  const url = paper.url?.trim()

  if (style === "BibTeX") return formatBibtex(paper, bibtexKey(paper))

  if (style === "APA") {
    const authorText = formatApaAuthors(authors)
    const lead = authorText ? `${authorText} (${year}). ` : `${title}. (${year}). `
    const citationTitle = authorText ? `${title}.` : ""
    return `${lead}${citationTitle}${workVenue ? ` ${workVenue}.` : ""}${url ? ` ${url}` : ""}`.trim()
  }

  if (style === "MLA") {
    const authorText = formatMlaAuthors(authors)
    const lead = authorText ? `${authorText}. ` : ""
    const mlaYear = paper.year === null ? "n.d" : year
    return `${lead}"${title}."${workVenue ? ` ${workVenue},` : ""} ${mlaYear}.${url ? ` ${url}` : ""}`.trim()
  }

  const authorText = formatChicagoAuthors(authors)
  const lead = authorText ? `${authorText}. ` : ""
  const chicagoYear = paper.year === null ? "n.d" : year
  return `${lead}${chicagoYear}. "${title}."${workVenue ? ` ${workVenue}.` : ""}${url ? ` ${url}` : ""}`.trim()
}

export function formatBibliography(papers: PaperSource[], style: CitationStyle): string {
  if (style !== "BibTeX") return papers.map((paper) => formatCitation(paper, style)).join("\n\n")

  const usedKeys = new Set<string>()
  return papers.map((paper) => {
    const baseKey = bibtexKey(paper)
    let key = baseKey
    let suffix = 2
    while (usedKeys.has(key)) {
      key = `${baseKey}_${suffix}`
      suffix += 1
    }
    usedKeys.add(key)
    return formatBibtex(paper, key)
  }).join("\n\n")
}
