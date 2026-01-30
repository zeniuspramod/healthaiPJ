// Tenant Portal Proxy (Next.js 16+)
// Replaces 63 lines of duplicate code with 8 lines using @healthai/proxy
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
    publicRoutes: ['/auth/callback', '/api/auth/callback', '/login'],
    includeTenantContext: true  // Pass tenant context headers for multi-tenancy
})

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
