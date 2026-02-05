/**
 * Hospital Portal - Page Template
 *
 * PURPOSE: Server component page with metadata and suspense
 * Entry point for a route, handles auth and data fetching
 *
 * PRINCIPLES:
 * - Server Component: No 'use client' unless needed
 * - Metadata: SEO and social sharing
 * - Suspense: Streaming with loading states
 * - Auth: Verify hospital portal access
 *
 * FILE NAMING: page.tsx
 * LOCATION: apps/hospital/app/{route}/page.tsx
 * MAX LINES: 100
 */

import { Suspense } from 'react'
import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
// Import page content component
// import { _Domain_List } from '@/components/{domain}/{domain}-list'
// import { _Domain_ListSkeleton } from '@/components/{domain}/{domain}-list-skeleton'

// ============================================================================
// SECTION 1: METADATA
// ============================================================================

export const metadata: Metadata = {
  title: '[Page Title] | Hospital Portal',
  description: '[Page description for SEO]',
}

// For dynamic routes, use generateMetadata instead:
// export async function generateMetadata({
//   params,
// }: {
//   params: Promise<{ id: string }>
// }): Promise<Metadata> {
//   const { id } = await params
//   return {
//     title: `[Entity] Details | Hospital Portal`,
//   }
// }

// ============================================================================
// SECTION 2: PAGE PROPS
// ============================================================================

interface PageProps {
  params: Promise<{
    // id?: string // For dynamic routes
  }>
  searchParams: Promise<{
    page?: string
    search?: string
    // Add other query params
  }>
}

// ============================================================================
// SECTION 3: PAGE COMPONENT
// ============================================================================

export default async function _Domain_Page({
  params,
  searchParams,
}: PageProps) {
  // 1. Authenticate
  const session = await getServerSession()

  if (!session) {
    redirect('/login')
  }

  if (session.portal !== 'hospital') {
    redirect('/unauthorized')
  }

  // 2. Extract parameters
  const { page, search } = await searchParams

  // 3. Render
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">[Page Title]</h1>
          <p className="text-muted-foreground">[Page description]</p>
        </div>
        {/* Page Actions */}
        {/* <Button>Add New</Button> */}
      </div>

      {/* Main Content with Suspense */}
      <Suspense fallback={<div>Loading...</div>}>
        {/* <_Domain_List
          tenantId={session.tenantId}
          initialPage={page ? parseInt(page) : 1}
          initialSearch={search}
        /> */}
        <div>Page content goes here</div>
      </Suspense>
    </div>
  )
}

// ============================================================================
// COMPANION FILES
// ============================================================================

/*
// loading.tsx - Loading state
import { Skeleton } from '@healthai/ui'

export default function Loading() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  )
}
*/

/*
// error.tsx - Error state
'use client'

import { useEffect } from 'react'
import { Button } from '@healthai/ui'
import { AlertCircle, RefreshCw } from 'lucide-react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Page error:', error)
  }, [error])

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h2 className="text-lg font-semibold">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">{error.message}</p>
        <Button onClick={reset} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      </div>
    </div>
  )
}
*/

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [Page Title] with actual title
[ ] Replace [Page description] with actual description
[ ] Replace _Domain_ with actual domain in PascalCase
[ ] Update metadata
[ ] Import and use actual content component
[ ] Create loading.tsx companion file
[ ] Create error.tsx companion file
[ ] Keep file under 100 lines
*/
