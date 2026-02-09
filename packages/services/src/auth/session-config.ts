/**
 * Session Configuration
 * Portal-specific session settings
 */

import { SessionConfig, PortalType } from './session-types'

export const SESSION_CONFIGS: Record<PortalType, SessionConfig> = {
    super_admin: {
        accessTokenExpiry: 86400,      // 24 hours
        refreshTokenExpiry: 604800,    // 7 days
        maxConcurrentSessions: 3,
        enableDeviceTracking: true,
        enableIpValidation: true
    },
    tenant: {
        accessTokenExpiry: 1800,       // 30 minutes (longer for staff)
        refreshTokenExpiry: 604800,    // 7 days
        maxConcurrentSessions: 5,
        enableDeviceTracking: true,
        enableIpValidation: false      // Staff may work from different locations
    },
    hospital: {
        accessTokenExpiry: 1800,       // 30 minutes
        refreshTokenExpiry: 604800,    // 7 days
        maxConcurrentSessions: 5,
        enableDeviceTracking: true,
        enableIpValidation: false      // Hospital staff may work from different locations
    },
    patient: {
        accessTokenExpiry: 3600,       // 1 hour
        refreshTokenExpiry: 2592000,   // 30 days
        maxConcurrentSessions: 3,
        enableDeviceTracking: false,   // Less strict for patients
        enableIpValidation: false
    },
    diagnostic_center: {
        accessTokenExpiry: 1800,       // 30 minutes
        refreshTokenExpiry: 604800,    // 7 days
        maxConcurrentSessions: 5,
        enableDeviceTracking: true,
        enableIpValidation: false
    }
}

export function getSessionConfig(portal: PortalType): SessionConfig {
    return SESSION_CONFIGS[portal]
}
