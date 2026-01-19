import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'

export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value

        if (token) {
            // Revoke session
            await CrossPortalSessionService.revokeSession(token)
        }

        // Clear cookie with CORS headers
        const response = NextResponse.json({ success: true })
        response.cookies.delete('auth_token')

        // Add CORS headers to allow cross-origin logout
        response.headers.set('Access-Control-Allow-Origin', req.headers.get('origin') || '*')
        response.headers.set('Access-Control-Allow-Credentials', 'true')
        response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
        response.headers.set('Access-Control-Allow-Headers', 'Content-Type')

        return response
    } catch (error) {
        console.error('[Auth Gateway] Logout error:', error)

        // Still clear cookie even if revocation fails
        const response = NextResponse.json({ success: true })
        response.cookies.delete('auth_token')

        // Add CORS headers
        response.headers.set('Access-Control-Allow-Origin', req.headers.get('origin') || '*')
        response.headers.set('Access-Control-Allow-Credentials', 'true')

        return response
    }
}

// Handle preflight OPTIONS request
export async function OPTIONS(req: NextRequest) {
    const response = new NextResponse(null, { status: 204 })
    response.headers.set('Access-Control-Allow-Origin', req.headers.get('origin') || '*')
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type')
    return response
}
