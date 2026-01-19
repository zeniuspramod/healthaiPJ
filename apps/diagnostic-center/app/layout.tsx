import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@healthai/ui'
import { Providers } from '@/components/providers'
import { OfflineBanner } from '@/components/offline-banner'
import { ErrorBoundary } from '@/components/error-boundary'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
    title: 'Diagnostic Center Portal | HealthAI',
    description: 'Specialized portal for Diagnostic Center management',
    manifest: '/manifest.webmanifest',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'HealthAI Diag',
    },
}

export const viewport: Viewport = {
    themeColor: '#2563EB',
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
}


export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={inter.className}>
                <ErrorBoundary>
                    <Providers>
                        <OfflineBanner />
                        {children}
                        <Toaster />
                    </Providers>
                </ErrorBoundary>
            </body>
        </html>
    )
}
