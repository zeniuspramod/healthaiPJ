/**
 * Hospital Portal - SWR Configuration
 *
 * PURPOSE: Global SWR configuration for the application
 * Provides consistent caching and error handling
 *
 * FILE NAMING: swr-config.tsx
 * LOCATION: apps/hospital/lib/swr-config.tsx
 */

'use client'

import { SWRConfig } from 'swr'
import { ReactNode } from 'react'

// ============================================================================
// FETCHER
// ============================================================================

/**
 * Global fetcher function
 */
export async function fetcher(url: string) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    const error = new Error('Fetch failed')
    const data = await response.json().catch(() => ({}))
    ;(error as any).status = response.status
    ;(error as any).info = data.error
    throw error
  }

  return response.json()
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const swrConfig = {
  fetcher,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  dedupingInterval: 5000,
  errorRetryCount: 3,
  errorRetryInterval: 5000,
  loadingTimeout: 30000,
  onError: (error: any, key: string) => {
    console.error('[SWR Error]', { key, error: error.message })
    // TODO: Send to error tracking service
  },
}

// ============================================================================
// PROVIDER
// ============================================================================

interface SWRProviderProps {
  children: ReactNode
}

/**
 * SWR Provider Component
 *
 * Wrap the application with this provider in the root layout
 *
 * @example
 * ```tsx
 * // app/layout.tsx
 * import { SWRProvider } from '@/lib/swr-config'
 *
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <SWRProvider>{children}</SWRProvider>
 *       </body>
 *     </html>
 *   )
 * }
 * ```
 */
export function SWRProvider({ children }: SWRProviderProps) {
  return <SWRConfig value={swrConfig}>{children}</SWRConfig>
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Mutate multiple SWR keys at once
 */
export async function mutateMultiple(keys: string[]) {
  const { mutate } = await import('swr')
  await Promise.all(keys.map((key) => mutate(key)))
}
