import type { Metadata } from "next"
import type { ReactNode } from "react"
import "./index.css"
import { LegacyApp } from "./legacy-app"

export const metadata: Metadata = {
  title: "LUXEES — Premium Fashion",
  description: "Discover premium fashion from LUXEES.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <LegacyApp>{children}</LegacyApp>
      </body>
    </html>
  )
}
