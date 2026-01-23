// Patient Portal Proxy (Next.js 16+)
// Replaces 58 lines with 8 lines using @healthai/proxy
import { createAuthGatewayProxy } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/register'],
  requiredRole: 'patient',
  includeTenantContext: true, // Pass tenant context headers for multi-tenancy
})

// Inline config for Next.js 16 Turbopack compatibility
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
