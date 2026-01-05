import { headers } from 'next/headers'

/**
 * Get current user from middleware headers
 * Replaces NextAuth's auth() function
 */
export async function getCurrentUser() {
    const headersList = await headers()

    const userId = headersList.get('x-user-id')
    const userEmail = headersList.get('x-user-email')
    const userRole = headersList.get('x-user-role')
    const firstName = headersList.get('x-user-first-name')
    const lastName = headersList.get('x-user-last-name')

    if (!userId || !userEmail) {
        return null
    }

    return {
        user: {
            id: userId,
            email: userEmail,
            role: userRole || 'super_admin',
            firstName: firstName || '',
            lastName: lastName || '',
            name: `${firstName} ${lastName}`.trim() || userEmail
        }
    }
}
