// Super Admin Portal Proxy (Next.js 16+)
// Replaces 85 lines of duplicate code with 7 lines using @healthai/proxy
import { createAuthGatewayProxy } from '@healthai/proxy'

export default createAuthGatewayProxy({
    publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
    requiredRole: 'super_admin'
})

// Next.js requires config to be a static object literal (not an imported reference)
export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
    ]
}