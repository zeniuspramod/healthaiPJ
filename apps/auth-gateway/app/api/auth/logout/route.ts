import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService } from '@healthai/services'

export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value

        if (token) {
            // Revoke session
            await CrossPortalSessionService.revokeSession(token)
        }

        // Clear cookie
        const response = NextResponse.json({ success: true })
        response.cookies.delete('auth_token')

        return response
    } catch (error) {
        console.error('[Auth Gateway] Logout error:', error)

        // Still clear cookie even if revocation fails
        const response = NextResponse.json({ success: true })
        response.cookies.delete('auth_token')

        return response
    }
}
