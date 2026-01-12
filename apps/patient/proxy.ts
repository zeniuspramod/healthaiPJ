// Patient Portal Proxy (Next.js 16+)
// Replaces 58 lines with 8 lines using @healthai/proxy
import { createAuthGatewayProxy, standardMatcher } from '@healthai/proxy'

export default createAuthGatewayProxy({
  publicRoutes: ['/auth/callback', '/api/auth/callback', '/login', '/register'],
  requiredRole: 'patient',
  includeTenantContext: true  // Pass tenant context headers for multi-tenancy
})

export const config = standardMatcher