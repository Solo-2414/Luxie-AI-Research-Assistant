import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Research workspace",
}

export default function ResearchLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}
