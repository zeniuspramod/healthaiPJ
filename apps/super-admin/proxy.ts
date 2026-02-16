// Super Admin Portal Proxy (Next.js 16+)
// Replaces 85 lines of duplicate code with 7 lines using @healthai/proxy
import { createAuthGatewayProxy } from '@healthai/proxy'
import { NextResponse } from 'next/server'

// BYPASS AUTH FOR TESTING - Set to true to disable authentication
const BYPASS_AUTH = process.env.BYPASS_AUTH === 'true'

export default BYPASS_AUTH 
    ? function bypassProxy() {
        console.log('[Proxy] ⚠️ BYPASS_AUTH enabled - skipping authentication')
        return NextResponse.next()
    }
    : createAuthGatewayProxy({
        publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
        requiredRole: 'super_admin'
    })

// Next.js requires config to be a static object literal (not an imported reference)
export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
    ]
}