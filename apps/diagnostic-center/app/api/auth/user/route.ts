import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
    CrossPortalSessionService,
    UserResolverService,
    withRateLimit
} from '@healthai/services'

async function authUserHandler(_req: NextRequest) {
    try {
        const cookieStore = await cookies()
        const sessionToken = cookieStore.get('auth_token')?.value

        if (!sessionToken) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
        }

        const session = await CrossPortalSessionService.validateSession(sessionToken)

        if (!session) {
            return NextResponse.json({ error: 'Invalid session' }, { status: 401 })
        }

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
            // Log structured warning but don't fail the request
            // Ideally use a proper logger service here
        }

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
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ error: 'Internal server error', details: errorMessage }, { status: 500 })
    }
}

// User profile is fetched frequently, so use a more relaxed limit than login
// Custom limit: 60 requests per 15 minutes
export const GET = withRateLimit(authUserHandler, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 60,
    message: 'Too many requests'
})
