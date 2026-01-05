'use client'

import { useEffect } from 'react'

/**
 * Legacy login page - redirects to Auth Gateway
 * This page exists for backward compatibility
 */
export default function LoginPage() {
  useEffect(() => {
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
    window.location.href = `${authGatewayUrl}/login`
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFB]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF6B35] mx-auto mb-4"></div>
        <p className="text-sm text-muted-foreground">Redirecting to login...</p>
      </div>
    </div>
  )
}
