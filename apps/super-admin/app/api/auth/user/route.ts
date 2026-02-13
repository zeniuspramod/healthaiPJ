import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/auth/user
 * Returns current user info from middleware headers (Auth Gateway mode)
 */
export async function GET(request: NextRequest) {
    // BYPASS AUTH FOR TESTING - Return mock user
    if (process.env.BYPASS_AUTH === 'true') {
        console.log('[Auth User] ⚠️ BYPASS_AUTH enabled - returning mock user')
        return NextResponse.json({
            user: {
                id: 'test-user-id',
                email: 'test@example.com',
                role: 'super_admin',
                firstName: 'Test',
                lastName: 'User'
            }
        })
    }

    // Get user info from headers set by middleware
    const userId = request.headers.get('x-user-id')
    const userEmail = request.headers.get('x-user-email')
    const userRole = request.headers.get('x-user-role')
    const firstName = request.headers.get('x-user-first-name')
    const lastName = request.headers.get('x-user-last-name')

    if (!userId || !userEmail) {
        return NextResponse.json(
            { error: 'Unauthorized' },
            { status: 401 }
        )
    }

    return NextResponse.json({
        user: {
            id: userId,
            email: userEmail,
            role: userRole,
            firstName: firstName || 'Super',
            lastName: lastName || 'Admin'
        }
    })
}

