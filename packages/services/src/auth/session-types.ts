/**
 * Session Management Types
 * Shared types for multi-portal session management
 */

export type PortalType = 'super_admin' | 'tenant' | 'hospital' | 'patient' | 'diagnostic_center'

export interface SessionConfig {
    accessTokenExpiry: number      // in seconds
    refreshTokenExpiry: number     // in seconds
    maxConcurrentSessions: number
    enableDeviceTracking: boolean
    enableIpValidation: boolean
}

export interface CreateSessionParams {
    portal: PortalType
    userId: string
    tenantId?: string              // Not needed for super_admin
    ipAddress?: string
    userAgent?: string
    deviceFingerprint?: string
    mfaVerified?: boolean
    tenantType?: 'hospital' | 'clinic' | 'practice' | 'diagnostic_center'
}

export interface SessionData {
    id: string
    userId: string
    tenantId?: string
    portal: PortalType
    sessionToken: string
    refreshToken?: string
    expiresAt: Date
    user: {
        id: string
        email: string
        firstName?: string
        lastName?: string
        name?: string
        role: string
        isActive: boolean
    }
}

export interface SessionActivityParams {
    sessionId: string
    action: 'login' | 'api_call' | 'logout' | 'token_refresh'
    endpoint?: string
    method?: string
    ipAddress?: string
    userAgent?: string
    statusCode?: number
    metadata?: any
}

export interface SecurityEventParams {
    tenantId?: string
    userId?: string
    portal: PortalType
    eventType: 'failed_login' | 'session_hijack' | 'suspicious_activity' | 'brute_force' | 'concurrent_limit_exceeded'
    severity: 'low' | 'medium' | 'high' | 'critical'
    description: string
    metadata?: any
    ipAddress?: string
    userAgent?: string
}

export interface PortalAdapter {
    createSession(params: CreateSessionParams, config: SessionConfig): Promise<SessionData>
    validateSession(sessionToken: string, tenantId?: string): Promise<SessionData>
    revokeSession(sessionId: string, reason: string, tenantId?: string): Promise<void>
    revokeAllUserSessions(userId: string, reason: string, tenantId?: string): Promise<number>
    refreshSession(refreshToken: string, tenantId?: string): Promise<SessionData>
    updateActivity(sessionId: string, tenantId?: string): Promise<void>
    logActivity(params: SessionActivityParams): Promise<void>
}
