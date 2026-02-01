import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"
import { Toaster } from "@healthai/ui"
import { Toaster as SonnerToaster } from "sonner"
import { ErrorBoundary } from "@/components/error-boundary"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Zenius HealthAI - Tenant Portal",
  description: "AI-Powered Unified Care Management Platform - Tenant Portal",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} font-sans antialiased`}>
        <ErrorBoundary>
          <Providers>
            {children}
            <Toaster />
            <SonnerToaster position="bottom-right" richColors />
          </Providers>
        </ErrorBoundary>
      </body>
    </html>
  )
}
