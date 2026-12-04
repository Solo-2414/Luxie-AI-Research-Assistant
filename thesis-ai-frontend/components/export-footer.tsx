"use client"

import { Clipboard, Download, FileText, LockKeyhole, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SaveResearchButton } from "@/components/save-research-button"
import type { ExportAction } from "@/lib/format-citation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ExportFooterProps {
  paperCount: number
  status: string | null
  disabled: boolean
  saveDisabled: boolean
  onExport: (format: ExportAction) => void
  authenticated: boolean
  saved: boolean
  saving: boolean
  onSave: () => void
}

const FORMATS = ["APA", "MLA", "Chicago", "BibTeX"] as const

export function ExportFooter({ paperCount, status, disabled, saveDisabled, onExport, authenticated, saved, saving, onSave }: ExportFooterProps) {
  return (
    <footer className="luxcie-fade-in sticky bottom-0 z-30 border-t border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-2.5">
        <p role="status" className="text-xs text-gray-500">
          {status ?? (disabled
            ? "No results to export"
            : `${paperCount} source${paperCount === 1 ? "" : "s"} ready to export`)}
        </p>
        <div className="flex items-center gap-2">
          <SaveResearchButton saved={saved} saving={saving} disabled={saveDisabled} onSave={onSave} />
          {authenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    className="gap-1.5 border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  />
                }
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Copy citations</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {FORMATS.map((format) => (
                    <DropdownMenuItem key={format} onClick={() => onExport(format)}>
                      {format}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onExport("bibtex-download")}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download .bib file
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onExport("copy")}>
                    <Clipboard className="h-4 w-4" aria-hidden="true" /> Copy review
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onExport("markdown")}>
                    <FileText className="h-4 w-4" aria-hidden="true" /> Download Markdown
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onExport("print")}>
                    <Printer className="h-4 w-4" aria-hidden="true" /> Print / Save PDF
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              title="Sign in to export"
              aria-label="Export. Sign in to export"
              onClick={() => onExport("copy")}
              className="gap-1.5 border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              Export
            </Button>
          )}
        </div>
      </div>
    </footer>
  )
}
