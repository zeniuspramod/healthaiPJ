/**
 * Cross-Portal Session Service
 * Manages sessions that work across all portals
 */

import { managementDb } from '@healthai/database'
import crypto from 'crypto'

export interface CrossPortalCreateSessionParams {
    userId: string
    email: string
    role: string
    tenantId: string | null
    tenantType: string | null
    deploymentModel: string | null
    databaseUrl: string | null
    targetPortal: string
    firstName?: string
    lastName?: string
    tenantName?: string | null
    ipAddress?: string
    userAgent?: string
    deviceFingerprint?: string
}

export interface CrossPortalSessionData {
    id: string
    sessionToken: string
    userId: string
    email: string
    role: string
    tenantId: string | null
    tenantType: string | null
    deploymentModel: string | null
    databaseUrl: string | null
    targetPortal: string
    firstName?: string
    lastName?: string
    tenantName?: string | null
    expiresAt: Date
    lastActivityAt: Date
    createdAt: Date
}

export class CrossPortalSessionService {
    /**
     * Create cross-portal session
     */
    static async createSession(params: CrossPortalCreateSessionParams): Promise<CrossPortalSessionData> {
        const sessionToken = this.generateToken()
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        const session = await managementDb.crossPortalSession.create({
            data: {
                sessionToken,
                userId: params.userId,
                email: params.email,
                role: params.role,
                tenantId: params.tenantId,
                tenantType: params.tenantType,
                deploymentModel: params.deploymentModel,
                databaseUrl: params.databaseUrl,
                targetPortal: params.targetPortal,
                firstName: params.firstName || null,
                lastName: params.lastName || null,
                tenantName: params.tenantName || null,
                ipAddress: params.ipAddress || null,
                userAgent: params.userAgent || null,
                deviceFingerprint: params.deviceFingerprint || null,
                expiresAt
            }
        })

        console.log(`[CrossPortalSessionService] Created session for ${params.email} (portal: ${params.targetPortal})`)

        return {
            id: session.id,
            sessionToken: session.sessionToken,
            userId: session.userId,
            email: session.email,
            role: session.role,
            tenantId: session.tenantId,
            tenantType: session.tenantType,
            deploymentModel: session.deploymentModel,
            databaseUrl: session.databaseUrl,
            targetPortal: session.targetPortal,
            firstName: session.firstName || undefined,
            lastName: session.lastName || undefined,
            tenantName: session.tenantName || undefined,
            expiresAt: session.expiresAt,
            lastActivityAt: session.lastActivityAt,
            createdAt: session.createdAt
        }
    }

    /**
     * Validate session token
     */
    static async validateSession(sessionToken: string): Promise<CrossPortalSessionData | null> {
        try {
            const session = await managementDb.crossPortalSession.findUnique({
                where: { sessionToken }
            })

            if (!session) {
                return null
            }

            if (session.expiresAt < new Date()) {
                return null
            }

            // Update last activity
            await managementDb.crossPortalSession.update({
                where: { id: session.id },
                data: { lastActivityAt: new Date() }
            })

            return {
                id: session.id,
                sessionToken: session.sessionToken,
                userId: session.userId,
                email: session.email,
                role: session.role,
                tenantId: session.tenantId,
                tenantType: session.tenantType,
                deploymentModel: session.deploymentModel,
                databaseUrl: session.databaseUrl,
                targetPortal: session.targetPortal,
                firstName: session.firstName || undefined,
                lastName: session.lastName || undefined,
                tenantName: session.tenantName || undefined,
                expiresAt: session.expiresAt,
                lastActivityAt: session.lastActivityAt,
                createdAt: session.createdAt
            }
        } catch (error) {
            console.error('[CrossPortalSessionService] Error validating session:', error)
            return null
        }
    }

    /**
     * Revoke session
     */
    static async revokeSession(sessionToken: string): Promise<void> {
        await managementDb.crossPortalSession.delete({
            where: { sessionToken }
        })

        console.log(`[CrossPortalSessionService] Revoked session: ${sessionToken.substring(0, 10)}...`)
    }

    /**
     * Revoke all user sessions
     */
    static async revokeAllUserSessions(userId: string): Promise<number> {
        const result = await managementDb.crossPortalSession.deleteMany({
            where: { userId }
        })

        console.log(`[CrossPortalSessionService] Revoked ${result.count} sessions for user: ${userId}`)

        return result.count
    }

    /**
     * Cleanup expired sessions (run periodically)
     */
    static async cleanupExpiredSessions(): Promise<number> {
        const result = await managementDb.crossPortalSession.deleteMany({
            where: {
                expiresAt: { lt: new Date() }
            }
        })

        console.log(`[CrossPortalSessionService] Cleaned up ${result.count} expired sessions`)

        return result.count
    }

    /**
     * Get active sessions for a user
     */
    static async getUserSessions(userId: string): Promise<CrossPortalSessionData[]> {
        const sessions = await managementDb.crossPortalSession.findMany({
            where: {
                userId,
                expiresAt: { gt: new Date() }
            },
            orderBy: { lastActivityAt: 'desc' }
        })

        return sessions.map(session => ({
            id: session.id,
            sessionToken: session.sessionToken,
            userId: session.userId,
            email: session.email,
            role: session.role,
            tenantId: session.tenantId,
            tenantType: session.tenantType,
            deploymentModel: session.deploymentModel,
            databaseUrl: session.databaseUrl,
            targetPortal: session.targetPortal,
            firstName: session.firstName || undefined,
            lastName: session.lastName || undefined,
            tenantName: session.tenantName || undefined,
            expiresAt: session.expiresAt,
            lastActivityAt: session.lastActivityAt,
            createdAt: session.createdAt
        }))
    }

    /**
     * Generate secure token
     */
    private static generateToken(): string {
        return crypto.randomBytes(32).toString('hex')
    }

    /**
     * Create an exchange code for a session token
     * This code is short-lived and one-time use
     */
    static async createExchangeCode(sessionToken: string): Promise<string> {
        const code = crypto.randomBytes(32).toString('hex')
        const hashedCode = crypto.createHash('sha256').update(code).digest('hex')

        // Expires in 30 seconds
        const expires = new Date(Date.now() + 30 * 1000)

        await managementDb.verificationToken.create({
            data: {
                identifier: sessionToken, // Store session token in identifier
                token: hashedCode,        // Store hashed code in token
                type: 'SESSION_EXCHANGE',
                expires
            }
        })

        return code
    }

    /**
     * Exchange a code for a session token
     */
    static async exchangeCodeForSession(code: string): Promise<string | null> {
        const hashedCode = crypto.createHash('sha256').update(code).digest('hex')

        const record = await managementDb.verificationToken.findFirst({
            where: {
                token: hashedCode,
                type: 'SESSION_EXCHANGE',
                expires: { gt: new Date() },
                isUsed: false
            }
        })

        if (!record) {
            return null
        }

        // Mark as used / delete
        await managementDb.verificationToken.delete({
            where: { id: record.id }
        })

        return record.identifier
    }
}
