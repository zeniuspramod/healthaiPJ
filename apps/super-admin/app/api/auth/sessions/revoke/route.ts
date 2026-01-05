/**
 * POST /api/auth/sessions/revoke
 * Revoke a specific session or all sessions
 */

import { getCurrentUser } from '@/lib/auth'
import { getSessionService } from '@healthai/services'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
    try {
        const session = await getCurrentUser()

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { sessionId, revokeAll } = body

        const sessionService = getSessionService()

        if (revokeAll) {
            // Revoke all sessions except current
            const currentSessionId = (session as any).sessionId
            const count = await sessionService.revokeAllUserSessions(
                session.user.id,
                'super_admin',
                'user_revoked_all_sessions'
            )

            return NextResponse.json({
                message: `Revoked ${count} session(s)`,
                count
            })
        } else if (sessionId) {
            // Revoke specific session
            await sessionService.revokeSession(
                sessionId,
                'super_admin',
                'user_revoked_session'
            )

            return NextResponse.json({
                message: 'Session revoked successfully'
            })
        } else {
            return NextResponse.json(
                { error: 'sessionId or revokeAll required' },
                { status: 400 }
            )
        }
    } catch (error) {
        console.error('[API] Error revoking session:', error)
        return NextResponse.json(
            { error: 'Failed to revoke session' },
            { status: 500 }
        )
    }
}
