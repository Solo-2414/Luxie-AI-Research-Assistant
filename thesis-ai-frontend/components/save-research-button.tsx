"use client"

import { Bookmark, Check, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SaveResearchButtonProps {
  saved: boolean
  saving: boolean
  disabled: boolean
  onSave: () => void
}

export function SaveResearchButton({ saved, saving, disabled, onSave }: SaveResearchButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || saving || saved}
      onClick={onSave}
      aria-label={saved ? "Research saved to library" : "Save research to library"}
      className="gap-1.5 border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
    >
      {saving
        ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        : saved
          ? <Check className="h-4 w-4" aria-hidden="true" />
          : <Bookmark className="h-4 w-4" aria-hidden="true" />}
      {saving ? "Saving..." : saved ? "Saved" : "Save"}
    </Button>
  )
}
