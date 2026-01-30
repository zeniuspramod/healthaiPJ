/**
 * Simple Auth System for Tenant Portal
 * Works with Auth Gateway middleware approach (no NextAuth)
 */

import { getCurrentUser } from '@/lib/auth-utils'

// Re-export the getCurrentUser function for compatibility
export { getCurrentUser }

// Simple auth function that works with middleware
export async function auth() {
  const user = await getCurrentUser()
  return user ? { user } : null
}

// Placeholder functions for compatibility (not used in new approach)
export async function signIn() {
  throw new Error('Use Auth Gateway for sign in')
}

export async function signOut() {
  // Clear the auth cookie and redirect to Auth Gateway login
  const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL
  
  if (!authGatewayUrl) {
    throw new Error('NEXT_PUBLIC_AUTH_GATEWAY_URL not configured')
  }
  
  if (typeof window !== 'undefined') {
    // Client-side logout
    document.cookie = 'auth_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;'
    window.location.href = `${authGatewayUrl}/login`
  } else {
    // Server-side - just throw error, should be handled by middleware
    throw new Error('Server-side logout not supported')
  }
}

// Handlers for API routes (not used in new approach)
export const handlers = {
  GET: () => new Response('Not implemented', { status: 501 }),
  POST: () => new Response('Not implemented', { status: 501 })
}
