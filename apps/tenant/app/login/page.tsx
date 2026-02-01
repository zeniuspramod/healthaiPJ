"use client"

import { useEffect } from "react"
import { Activity, ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"

export default function LoginPage() {
  useEffect(() => {
    // Redirect to Auth Gateway for login
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || "http://localhost:3004" // eslint-disable-line no-restricted-syntax -- Fallback URL for development only
    const currentUrl = window.location.origin
    const redirectUrl = `${authGatewayUrl}/login?redirect=${encodeURIComponent(currentUrl)}`

    console.log("[Login Page] Redirecting to Auth Gateway:", redirectUrl)
    window.location.href = redirectUrl
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2 text-white hover:text-white/80 transition-colors">
              <ArrowLeft className="h-5 w-5" />
              <div className="flex items-center gap-2">
                <div className="bg-[#FF6B35] p-2 rounded-lg">
                  <Activity className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold">HealthAI Provider Portal</span>
              </div>
            </Link>
            <div className="text-sm text-white/60 hidden sm:block">Clinical Excellence • Efficient Care</div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-center items-center min-h-[60vh]">
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-[#FF6B35]" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Redirecting to Login</h2>
              <p className="text-white/60">Please wait while we redirect you to the authentication portal...</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center text-sm text-white/50">
          <p>© 2025 HealthAI Provider Portal. Secure Clinical Management.</p>
        </div>
      </footer>
    </div>
  )
}
