/**
 * Simple Auth Utilities for Tenant Portal
 * Works with Auth Gateway middleware approach (no NextAuth)
 */

import { headers } from 'next/headers'

export interface User {
    id: string
    email: string
    name: string
    firstName: string
    lastName: string
    role: string
    tenantId: string
    tenantName: string
    tenantType: string
    deploymentModel: string
}

/**
 * Get current user from middleware headers
 */
export async function getCurrentUser(): Promise<User | null> {
    try {
        const headersList = await headers()
        
        const userId = headersList.get('x-user-id')
        const email = headersList.get('x-user-email')
        const role = headersList.get('x-user-role')
        const firstName = headersList.get('x-user-first-name')
        const lastName = headersList.get('x-user-last-name')
        const tenantId = headersList.get('x-tenant-id')
        const tenantName = headersList.get('x-tenant-name')
        const tenantType = headersList.get('x-tenant-type')
        const deploymentModel = headersList.get('x-deployment-model')

        if (!userId || !email) {
            return null
        }

        return {
            id: userId,
            email: email,
            name: firstName && lastName ? `${firstName} ${lastName}` : email.split('@')[0],
            firstName: firstName || '',
            lastName: lastName || '',
            role: role || 'user',
            tenantId: tenantId || '',
            tenantName: tenantName || '',
            tenantType: tenantType || '',
            deploymentModel: deploymentModel || ''
        }
    } catch (error) {
        console.error('[Auth Utils] Error getting current user:', error)
        return null
    }
}

/**
 * Check if user has specific role
 */
export async function hasRole(requiredRole: string): Promise<boolean> {
    const user = await getCurrentUser()
    return user?.role === requiredRole
}

/**
 * Check if user has any of the specified roles
 */
export async function hasAnyRole(roles: string[]): Promise<boolean> {
    const user = await getCurrentUser()
    return user ? roles.includes(user.role) : false
}

/**
 * Get tenant context from headers
 */
export async function getTenantContext() {
    const headersList = await headers()
    
    return {
        tenantId: headersList.get('x-tenant-id') || '',
        tenantName: headersList.get('x-tenant-name') || '',
        tenantType: headersList.get('x-tenant-type') || '',
        deploymentModel: headersList.get('x-deployment-model') || '',
        databaseUrl: headersList.get('x-database-url') || ''
    }
}

/**
 * Logout function - clears auth cookie and redirects to Auth Gateway login
 */
export function logout() {
    // Clear the auth cookie
    document.cookie = 'auth_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;'
    
    // Redirect to Auth Gateway login
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL
    if (!authGatewayUrl) {
        console.error('NEXT_PUBLIC_AUTH_GATEWAY_URL not configured')
        return
    }
    window.location.href = `${authGatewayUrl}/login`
}
