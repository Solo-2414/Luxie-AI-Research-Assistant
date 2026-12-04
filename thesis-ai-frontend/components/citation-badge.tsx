"use client"

import { Popover } from "@base-ui/react/popover"
import { ArrowDown } from "lucide-react"
import type { PaperSource } from "@/lib/types"
import { cn } from "@/lib/utils"

interface CitationBadgeProps {
  label: string
  paper: PaperSource | null
  active: boolean
  onActivate: () => void
}

export function CitationBadge({ label, paper, active, onActivate }: CitationBadgeProps) {
  if (!paper) {
    return (
      <span title="No matching source found" className="mx-0.5 rounded-full border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[0.75em] font-medium text-gray-500">
        {label}
      </span>
    )
  }

  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={180}
        closeDelay={180}
        onClick={onActivate}
        aria-label={`Citation ${label}. Show source preview and jump to source`}
        className={cn(
          "mx-0.5 inline-flex items-center rounded-full border px-2 py-0.5 align-baseline text-[0.75em] font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-1",
          active
            ? "border-luxcie-sage bg-luxcie-sage text-white"
            : "border-luxcie-sage/30 bg-luxcie-sage-soft text-luxcie-ink hover:bg-luxcie-sage/15",
        )}
      >
        {label}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} className="z-50 outline-none">
          <Popover.Popup className="luxcie-pop w-72 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xl">
            <Popover.Title className="text-sm font-semibold leading-snug text-slate-900">
              {paper.title}
            </Popover.Title>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {paper.authors.filter((author) => author.trim() && !/^unknown author(s)?$/i.test(author.trim())).join(", ") || "Authors not listed"}
              {" · "}{paper.year ?? "Year unknown"}
            </p>
            <span className="mt-2 inline-flex max-w-full truncate rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[0.7rem] font-medium text-gray-600" title={paper.source ?? "Unknown source"}>
              {paper.source ?? "Unknown source"}
            </span>
            <Popover.Close
              onClick={onActivate}
              className="mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-luxcie-sage-soft px-2.5 text-xs font-semibold text-luxcie-ink hover:bg-luxcie-sage/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              Jump to source
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
