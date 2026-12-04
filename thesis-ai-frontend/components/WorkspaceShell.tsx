"use client"

import { usePathname } from "next/navigation"
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar"

const workspaceRoutes = ["/research", "/library", "/settings"]

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isWorkspaceRoute = workspaceRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )

  if (!isWorkspaceRoute) return children

  return (
    <div className="flex min-h-screen flex-col md:h-dvh md:min-h-0 md:flex-row md:overflow-hidden">
      <WorkspaceSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
