/**
 * Hospital Portal - Layout Template
 *
 * PURPOSE: Root layout with providers and navigation
 * Wraps all pages with common functionality
 *
 * PRINCIPLES:
 * - Server Component: No 'use client' in root layout
 * - Providers: Auth, SWR, Theme in client wrapper
 * - Metadata: Default SEO configuration
 * - Fonts: Optimized loading
 *
 * FILE NAMING: layout.tsx
 * LOCATION: apps/hospital/app/layout.tsx
 * MAX LINES: 100
 */

import { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

// ============================================================================
// SECTION 1: FONTS
// ============================================================================

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

// ============================================================================
// SECTION 2: METADATA
// ============================================================================

export const metadata: Metadata = {
  title: {
    default: 'Hospital Portal | HealthAI',
    template: '%s | Hospital Portal',
  },
  description: 'Hospital management system for Indian healthcare',
  applicationName: 'Hospital Portal',
  authors: [{ name: 'HealthAI' }],
  generator: 'Next.js',
  keywords: ['hospital', 'healthcare', 'India', 'HMS', 'EMR'],
  referrer: 'origin-when-cross-origin',
  creator: 'HealthAI',
  publisher: 'HealthAI',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Hospital Portal',
  },
  robots: {
    index: false, // Private app
    follow: false,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

// ============================================================================
// SECTION 3: LAYOUT COMPONENT
// ============================================================================

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

// ============================================================================
// PROVIDERS COMPONENT (Create separately)
// ============================================================================

/*
// File: apps/hospital/components/providers.tsx

'use client'

import { SessionProvider } from 'next-auth/react'
import { ThemeProvider } from 'next-themes'
import { SWRProvider } from '@/lib/swr-config'
import { Toaster } from '@healthai/ui'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <SWRProvider>
          {children}
          <Toaster />
        </SWRProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
*/

// ============================================================================
// DASHBOARD LAYOUT (Create separately)
// ============================================================================

/*
// File: apps/hospital/app/(dashboard)/layout.tsx

import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { Sidebar } from '@/components/sidebar'
import { Header } from '@/components/header'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()

  if (!session) {
    redirect('/login')
  }

  if (session.portal !== 'hospital') {
    redirect('/unauthorized')
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header user={session.user} />
        <main className="flex-1 overflow-y-auto bg-muted/30 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
*/

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Update metadata with actual app details
[ ] Create providers.tsx component
[ ] Create globals.css with Tailwind imports
[ ] Create dashboard layout for authenticated pages
[ ] Add sidebar and header components
[ ] Keep file under 100 lines
*/
