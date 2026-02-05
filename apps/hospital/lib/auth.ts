import { headers } from 'next/headers'

/**
 * Current user interface returned by getCurrentUser()
 * Contains user identity and tenant context from Auth Gateway
 */
export interface CurrentUser {
    /** Unique user identifier */
    id: string
    /** User's email address */
    email: string
    /** User's role (doctor, nurse, receptionist, billing_staff, hospital_admin, etc.) */
    role: string
    /** User's first name */
    firstName: string
    /** User's last name */
    lastName: string
    /** Full display name (firstName + lastName or email fallback) */
    name: string
    /** Tenant (hospital) identifier for multi-tenancy */
    tenantId: string
    /** Tenant (hospital) display name */
    tenantName: string
}

/**
 * Get current user from middleware headers
 * 
 * The Auth Gateway proxy validates the auth_token cookie and sets
 * user context headers (x-user-id, x-user-email, etc.) on each request.
 * This function reads those headers to retrieve the authenticated user.
 * 
 * @returns CurrentUser object if authenticated, null otherwise
 * 
 * @example
 * ```typescript
 * // In a Server Component or API route
 * const user = await getCurrentUser()
 * if (!user) {
 *     redirect('/login')
 * }
 * console.log(`Welcome, ${user.name}!`)
 * ```
 * 
 * Requirements: 21.5, 21.6, 21.9
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
    const headersList = await headers()

    const userId = headersList.get('x-user-id')
    const userEmail = headersList.get('x-user-email')
    const userRole = headersList.get('x-user-role')
    const firstName = headersList.get('x-user-first-name')
    const lastName = headersList.get('x-user-last-name')
    const tenantId = headersList.get('x-tenant-id')
    const tenantName = headersList.get('x-tenant-name')

    // If no user ID or email, user is not authenticated
    if (!userId || !userEmail) {
        return null
    }

    return {
        id: userId,
        email: userEmail,
        role: userRole || 'staff',
        firstName: firstName || '',
        lastName: lastName || '',
        name: `${firstName || ''} ${lastName || ''}`.trim() || userEmail,
        tenantId: tenantId || '',
        tenantName: tenantName || ''
    }
}

/**
 * Require authentication - throws redirect if not authenticated
 * 
 * Use this in Server Components or API routes where authentication
 * is mandatory. Redirects to login page if user is not authenticated.
 * 
 * @returns CurrentUser object (never null)
 * @throws Redirect to /login if not authenticated
 * 
 * @example
 * ```typescript
 * // In a protected page
 * export default async function DashboardPage() {
 *     const user = await requireAuth()
 *     return <div>Welcome, {user.name}!</div>
 * }
 * ```
 */
export async function requireAuth(): Promise<CurrentUser> {
    const user = await getCurrentUser()
    
    if (!user) {
        // Import redirect dynamically to avoid issues in non-page contexts
        const { redirect } = await import('next/navigation')
        redirect('/login')
        // redirect() throws, so this line is never reached
        // but TypeScript needs it for type narrowing
        throw new Error('Redirect failed')
    }
    
    return user
}

/**
 * Get server session - alias for getCurrentUser for API route compatibility
 * 
 * This function provides the same interface as getCurrentUser but with
 * additional session metadata for API routes.
 * 
 * @returns Session object with user and portal info, or null if not authenticated
 * 
 * @example
 * ```typescript
 * // In an API route
 * const session = await getServerSession()
 * if (!session) {
 *     return errorResponse('UNAUTHORIZED', 'Authentication required', 401)
 * }
 * const result = await SomeService.list(session.tenantId, params)
 * ```
 */
export async function getServerSession(): Promise<{
    userId: string
    email: string
    role: string
    firstName: string
    lastName: string
    tenantId: string
    tenantName: string
    portal: 'hospital'
} | null> {
    const user = await getCurrentUser()
    
    if (!user) {
        return null
    }
    
    return {
        userId: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: user.tenantId,
        tenantName: user.tenantName,
        portal: 'hospital',
    }
}
