/**
 * Patient Portal Adapter
 * Handles session management for Patient portal (supports shared/isolated databases)
 */

import crypto from 'crypto'
import { getDiagnosticTenantContext } from '@healthai/database'
import type {
    PortalAdapter,
    CreateSessionParams,
    SessionConfig,
    SessionData,
    SessionActivityParams
} from '../session-types'

export class PatientAdapter implements PortalAdapter {
    async createSession(
        params: CreateSessionParams,
        config: SessionConfig
    ): Promise<SessionData> {
        if (!params.tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(params.tenantId)

        const sessionToken = this.generateToken()
        const refreshToken = this.generateToken()

        // Check concurrent session limit
        const activeSessions = await db.userSession.count({
            where: {
                userId: params.userId,
                portal: 'patient',
                isActive: true,
                expiresAt: { gt: new Date() }
            }
        })

        if (activeSessions >= config.maxConcurrentSessions) {
            // Revoke oldest session
            const oldestSession = await db.userSession.findFirst({
                where: {
                    userId: params.userId,
                    portal: 'patient',
                    isActive: true
                },
                orderBy: { lastActivityAt: 'asc' }
            })

            if (oldestSession) {
                await this.revokeSession(oldestSession.id, 'max_sessions_exceeded', params.tenantId)
            }
        }

        const session = await db.userSession.create({
            data: {
                tenantId: params.tenantId,
                userId: params.userId,
                portal: 'patient',
                sessionToken,
                refreshToken,
                ipAddress: params.ipAddress,
                userAgent: params.userAgent,
                deviceFingerprint: params.deviceFingerprint,
                expiresAt: new Date(Date.now() + config.accessTokenExpiry * 1000)
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        return this.toSessionData(session, params.tenantId)
    }

    async validateSession(sessionToken: string, tenantId?: string): Promise<SessionData> {
        if (!tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        const session = await db.userSession.findUnique({
            where: { sessionToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        if (!session) {
            throw new Error('Session not found')
        }

        if (!session.isActive || session.isRevoked) {
            throw new Error('Session is inactive or revoked')
        }

        if (session.expiresAt < new Date()) {
            throw new Error('Session expired')
        }

        if (!session.user.isActive) {
            await this.revokeSession(session.id, 'user_deactivated', tenantId)
            throw new Error('User account is inactive')
        }

        // Verify user is actually a patient
        if (session.user.role !== 'patient') {
            await this.revokeSession(session.id, 'invalid_role')
            throw new Error('User is not a patient')
        }

        return this.toSessionData(session, tenantId)
    }

    async revokeSession(sessionId: string, reason: string, tenantId?: string): Promise<void> {
        if (!tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.userSession.update({
            where: { id: sessionId },
            data: {
                isActive: false,
                isRevoked: true,
                revokedAt: new Date(),
                revokedReason: reason
            }
        })
    }

    async revokeAllUserSessions(userId: string, reason: string, tenantId?: string): Promise<number> {
        if (!tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        const sessions = await db.userSession.findMany({
            where: {
                userId,
                portal: 'patient',
                isActive: true
            }
        })

        for (const session of sessions) {
            await this.revokeSession(session.id, reason, tenantId)
        }

        return sessions.length
    }

    async refreshSession(refreshToken: string, tenantId?: string): Promise<SessionData> {
        if (!tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        const session = await db.userSession.findUnique({
            where: { refreshToken },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        if (!session || !session.isActive || session.isRevoked) {
            throw new Error('Invalid refresh token')
        }

        // Generate new tokens
        const newSessionToken = this.generateToken()
        const newRefreshToken = this.generateToken()

        const updated = await db.userSession.update({
            where: { id: session.id },
            data: {
                sessionToken: newSessionToken,
                refreshToken: newRefreshToken,
                expiresAt: new Date(Date.now() + 3600 * 1000), // 1 hour
                lastActivityAt: new Date()
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        isActive: true
                    }
                }
            }
        })

        return this.toSessionData(updated, tenantId)
    }

    async updateActivity(sessionId: string, tenantId?: string): Promise<void> {
        if (!tenantId) {
            throw new Error('tenantId is required for patient portal')
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.userSession.update({
            where: { id: sessionId },
            data: { lastActivityAt: new Date() }
        })
    }

    async logActivity(params: SessionActivityParams): Promise<void> {
        const tenantId = params.metadata?.tenantId
        if (!tenantId) {
            console.warn('tenantId not provided in activity metadata, skipping log')
            return
        }

        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.userSessionActivity.create({
            data: {
                sessionId: params.sessionId,
                action: params.action,
                endpoint: params.endpoint,
                method: params.method,
                ipAddress: params.ipAddress,
                userAgent: params.userAgent,
                statusCode: params.statusCode
            }
        })
    }

    private generateToken(): string {
        return crypto.randomBytes(32).toString('hex')
    }

    private toSessionData(session: any, tenantId: string): SessionData {
        return {
            id: session.id,
            userId: session.userId,
            tenantId,
            portal: 'patient',
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            expiresAt: session.expiresAt,
            user: {
                id: session.user.id,
                email: session.user.email,
                firstName: session.user.firstName,
                lastName: session.user.lastName,
                name: `${session.user.firstName} ${session.user.lastName}`,
                role: session.user.role,
                isActive: session.user.isActive
            }
        }
    }
}
