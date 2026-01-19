/**
 * Error Fallback UI
 * 
 * User-friendly error display shown when ErrorBoundary catches an error.
 */

'use client'

import { Button } from '@healthai/ui'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'

interface ErrorFallbackProps {
    error: Error | null
    onReset?: () => void
}

export function ErrorFallback({ error, onReset }: ErrorFallbackProps) {
    const handleGoHome = () => {
        window.location.href = '/dashboard'
    }

    const handleReload = () => {
        window.location.reload()
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
                <div className="flex justify-center mb-4">
                    <div className="rounded-full bg-red-100 p-3">
                        <AlertTriangle className="h-8 w-8 text-red-600" />
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Something went wrong
                </h1>

                <p className="text-gray-600 mb-6">
                    We encountered an unexpected error. Don't worry, your data is safe.
                </p>

                {process.env.NODE_ENV === 'development' && error && (
                    <div className="mb-6 p-4 bg-gray-100 rounded text-left">
                        <p className="text-xs font-mono text-gray-700 break-all">
                            {error.message}
                        </p>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {onReset && (
                        <Button
                            onClick={onReset}
                            variant="outline"
                            className="flex items-center gap-2"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Try Again
                        </Button>
                    )}

                    <Button
                        onClick={handleReload}
                        variant="outline"
                        className="flex items-center gap-2"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Reload Page
                    </Button>

                    <Button
                        onClick={handleGoHome}
                        className="flex items-center gap-2"
                    >
                        <Home className="h-4 w-4" />
                        Go Home
                    </Button>
                </div>

                <p className="text-sm text-gray-500 mt-6">
                    If this problem persists, please contact support.
                </p>
            </div>
        </div>
    )
}
