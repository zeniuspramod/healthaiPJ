/**
 * Hospital Portal - Error Boundary Template
 *
 * PURPOSE: Catch and handle errors gracefully
 * Provides fallback UI and error reporting
 *
 * PRINCIPLES:
 * - Graceful Degradation: Show fallback UI
 * - Error Reporting: Log to monitoring service
 * - Recovery: Allow retry/reset
 * - User-Friendly: Clear error messages
 *
 * FILE NAMING: error.tsx (for route errors)
 * LOCATION: apps/hospital/app/{route}/error.tsx
 * MAX LINES: 100
 */

'use client'

import { useEffect } from 'react'
import { Button, Card, CardContent } from '@healthai/ui'
import { AlertCircle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

// ============================================================================
// SECTION 1: ROUTE ERROR BOUNDARY
// ============================================================================

/**
 * Route-level error boundary
 * Catches errors in page components
 *
 * @file error.tsx
 */
interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log error to monitoring service
    console.error('[Hospital Portal] Page error:', {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    })

    // TODO: Send to error tracking service (e.g., Sentry)
    // Sentry.captureException(error)
  }, [error])

  return (
    <div className="container mx-auto py-6">
      <Card className="max-w-md mx-auto">
        <CardContent className="flex flex-col items-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />

          <div className="text-center space-y-2">
            <h2 className="text-lg font-semibold">Something went wrong</h2>
            <p className="text-sm text-muted-foreground">
              {error.message || 'An unexpected error occurred'}
            </p>
            {error.digest && (
              <p className="text-xs text-muted-foreground">
                Error ID: {error.digest}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Button onClick={reset} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Button asChild>
              <Link href="/dashboard">
                <Home className="h-4 w-4 mr-2" />
                Go Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// SECTION 2: GLOBAL ERROR BOUNDARY
// ============================================================================

/**
 * Global error boundary for root layout
 *
 * @file global-error.tsx
 */
export function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Hospital Portal] Global error:', error)
  }, [error])

  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="max-w-md p-8 text-center space-y-4">
            <AlertCircle className="h-16 w-16 text-destructive mx-auto" />
            <h1 className="text-2xl font-bold">Application Error</h1>
            <p className="text-muted-foreground">
              Something went wrong. Please try again or contact support.
            </p>
            <Button onClick={reset}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Reload Application
            </Button>
          </div>
        </div>
      </body>
    </html>
  )
}

// ============================================================================
// SECTION 3: COMPONENT ERROR BOUNDARY
// ============================================================================

/**
 * Reusable error boundary for components
 *
 * Usage:
 * ```tsx
 * <ErrorBoundary fallback={<ErrorFallback />}>
 *   <MyComponent />
 * </ErrorBoundary>
 * ```
 */

/*
// File: apps/hospital/components/error-boundary.tsx

'use client'

import { Component, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo)
    // TODO: Send to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}
*/

// ============================================================================
// SECTION 4: ERROR FALLBACK COMPONENT
// ============================================================================

/**
 * Reusable error fallback UI
 */
interface ErrorFallbackProps {
  title?: string
  message?: string
  onRetry?: () => void
}

export function ErrorFallback({
  title = 'Something went wrong',
  message = 'An error occurred while loading this content',
  onRetry,
}: ErrorFallbackProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-4">
      <AlertCircle className="h-12 w-12 text-destructive" />
      <div className="text-center">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      )}
    </div>
  )
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Create error.tsx in each route directory
[ ] Create global-error.tsx in app directory
[ ] Add error tracking service integration
[ ] Customize error messages for domain
[ ] Keep file under 100 lines
*/
