import { NextRequest, NextResponse } from 'next/server'

/**
 * Session endpoint for tenant portal
 * Returns current user session information from middleware headers
 */
export async function GET(request: NextRequest) {
    try {
        // Get user data from middleware headers
        const userId = request.headers.get('x-user-id')
        const email = request.headers.get('x-user-email')
        const role = request.headers.get('x-user-role')
        const firstName = request.headers.get('x-user-first-name')
        const lastName = request.headers.get('x-user-last-name')
        const tenantId = request.headers.get('x-tenant-id')
        const tenantName = request.headers.get('x-tenant-name')
        const tenantType = request.headers.get('x-tenant-type')
        const deploymentModel = request.headers.get('x-deployment-model')

        if (!userId || !email) {
            return NextResponse.json({ user: null }, { status: 401 })
        }

        // Return session data
        return NextResponse.json({
            user: {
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
        })

    } catch (error) {
        console.error('[Tenant Portal] Session error:', error)
        return NextResponse.json({ user: null }, { status: 500 })
    }
}
