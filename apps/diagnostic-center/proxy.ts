// Diagnostic Center Portal Proxy (Next.js 16+)
// Replaces 64 lines of middleware.ts with 8 lines using @healthai/proxy
import { createAuthGatewayProxy } from '@healthai/proxy'

export default createAuthGatewayProxy({
    publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/api/voice/'],
    includeTenantContext: true  // Pass tenant context headers for multi-tenancy
})

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
