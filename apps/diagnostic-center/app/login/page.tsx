'use client'

import { useEffect } from 'react'
import { ServiceURLs } from '@healthai/config'

export default function LoginPage() {
    useEffect(() => {
        const authGatewayUrl = ServiceURLs.authGateway.public
        window.location.href = `${authGatewayUrl}/login`
    }, [])

    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p>Redirecting to login...</p>
            </div>
        </div>
    )
}
