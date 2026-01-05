/**
 * GET /api/auth/sessions
 * List all active sessions for the current user
 */

import { getCurrentUser } from '@/lib/auth'
import { managementDb } from '@healthai/database'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const session = await getCurrentUser()

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const sessions = await managementDb.superAdminSession.findMany({
            where: {
                userId: session.user.id,
                isActive: true,
                expiresAt: { gt: new Date() }
            },
            select: {
                id: true,
                sessionToken: true,
                ipAddress: true,
                userAgent: true,
                deviceFingerprint: true,
                createdAt: true,
                lastActivityAt: true,
                expiresAt: true
            },
            orderBy: { lastActivityAt: 'desc' }
        })

        // Mark current session
        const currentSessionToken = (session as any).sessionToken
        const sessionsWithCurrent = sessions.map(s => ({
            ...s,
            isCurrent: s.sessionToken === currentSessionToken
        }))

        return NextResponse.json({ sessions: sessionsWithCurrent })
    } catch (error) {
        console.error('[API] Error fetching sessions:', error)
        return NextResponse.json(
            { error: 'Failed to fetch sessions' },
            { status: 500 }
        )
    }
}
