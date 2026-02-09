// Hospital Portal Proxy (Next.js 16+)
// Uses @healthai/proxy for authentication via Auth Gateway
import { createAuthGatewayProxy } from '@healthai/proxy'

export default createAuthGatewayProxy({
    publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/api/public'],
    includeTenantContext: true  // Pass tenant context headers for multi-tenancy
})

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
