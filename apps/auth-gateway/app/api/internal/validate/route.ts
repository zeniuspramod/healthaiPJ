import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'

export async function GET(req: NextRequest) {
    try {
        // Log all headers for debugging
        console.log('[Auth Gateway] Validate Headers:', JSON.stringify(Object.fromEntries(req.headers.entries())))

        // Get session token from Authorization header or cookie
        const authHeader = req.headers.get('Authorization')
        let token = authHeader?.replace('Bearer ', '') || req.cookies.get('auth_token')?.value

        // Fallback: Manually parse cookie header if NextRequest.cookies failed
        if (!token) {
            const cookieHeader = req.headers.get('cookie')
            if (cookieHeader) {
                const match = cookieHeader.match(/auth_token=([^;]+)/)
                if (match) {
                    token = match[1]
                    console.log('[Auth Gateway] Recovered token from manual cookie parse')
                }
            }
        }

        if (!token) {
            console.log('[Auth Gateway] Validate: No token found in header or cookie')
            return NextResponse.json(
                { error: 'No session token provided' },
                { status: 401 }
            )
        }

        // Validate session
        console.log(`[Auth Gateway] Validating token: ${token.substring(0, 10)}...`)
        const sessionService = CrossPortalSessionService
        const session = await sessionService.validateSession(token)

        if (!session) {
            return NextResponse.json(
                { valid: false, error: 'Invalid or expired session' },
                { status: 401 }
            )
        }

        console.log(`[Auth Gateway] Session valid for user: ${session.email}`)

        // ✅ Use cached profile data from session (eliminates 30-40s getUserDetails() call)
        const enrichedUser = {
            firstName: session.firstName || '',
            lastName: session.lastName || '',
            tenantName: session.tenantName || null
        }
        console.log('[Auth Gateway] Using cached user details from session')

        return NextResponse.json({
            valid: true,
            user: {
                id: session.userId,
                email: session.email,
                role: session.role,
                tenantId: session.tenantId,
                firstName: enrichedUser.firstName,
                lastName: enrichedUser.lastName
            },
            tenantContext: {
                tenantId: session.tenantId,
                tenantType: session.tenantType,
                deploymentModel: session.deploymentModel,
                databaseUrl: session.databaseUrl,
                tenantName: enrichedUser.tenantName
            }
        })
    } catch (error: any) {
        console.error('[Auth Gateway] Session validation error details:', error)
        console.error('[Auth Gateway] Stack:', error.stack)

        return NextResponse.json(
            { error: 'Invalid or expired session' },
            { status: 401 }
        )
    }
}
