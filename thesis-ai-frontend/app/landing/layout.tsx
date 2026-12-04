import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Research, Made Clear",
}

export default function LandingLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}
