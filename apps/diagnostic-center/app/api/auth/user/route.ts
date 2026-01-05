
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { CrossPortalSessionService } from '@healthai/services'

export async function GET(req: NextRequest) {
    try {
        const cookieStore = await cookies()
        const sessionToken = cookieStore.get('auth_token')?.value

        if (!sessionToken) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
        }

        // Validate session using the shared service
        // This checks Redis/Database
        const session = await CrossPortalSessionService.validateSession(sessionToken)

        if (!session) {
            return NextResponse.json({ error: 'Invalid session' }, { status: 401 })
        }

        // Enrich with user details using UserResolverService
        const { UserResolverService } = await import('@healthai/services')
        let userDetails = {
            firstName: '',
            lastName: '',
            tenantName: null as string | null
        }

        try {
            userDetails = await UserResolverService.getUserDetails(
                session.userId,
                session.targetPortal,
                session.tenantId
            )
        } catch (e) {
            console.error('[Diagnostic Auth] Failed to resolve user details:', e)
        }

        // Return user data in the format expected by the frontend
        return NextResponse.json({
            user: {
                id: session.userId,
                email: session.email,
                firstName: userDetails.firstName,
                lastName: userDetails.lastName,
                tenantName: userDetails.tenantName,
                name: `${userDetails.firstName} ${userDetails.lastName}`.trim() || session.email,
                role: session.role,
                image: null,
                tenantId: session.tenantId,
                tenantType: session.tenantType
            }
        })
    } catch (error) {
        console.error('[Diagnostic Auth] Error fetching user:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
