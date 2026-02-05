/**
 * Session Service Initialization
 * Registers all portal adapters and initializes the session service
 */

import { getSessionService } from './session-service'
import {
    SuperAdminAdapter,
    TenantAdapter,
    PatientAdapter,
    DiagnosticAdapter,
    HospitalAdapter
} from './portal-adapters'

let isInitialized = false

/**
 * Initialize session service with all portal adapters
 * Call this once at application startup
 */
export function initializeSessionService(): void {
    if (isInitialized) {
        console.log('⚠️  Session service already initialized')
        return
    }

    const sessionService = getSessionService()

    // Register all portal adapters
    sessionService.registerAdapter('super_admin', new SuperAdminAdapter())
    sessionService.registerAdapter('tenant', new TenantAdapter())
    sessionService.registerAdapter('patient', new PatientAdapter())
    sessionService.registerAdapter('diagnostic_center', new DiagnosticAdapter())
    sessionService.registerAdapter('hospital', new HospitalAdapter())

    isInitialized = true
    console.log('✅ Session service initialized with all portal adapters')
}

/**
 * Check if session service is initialized
 */
export function isSessionServiceInitialized(): boolean {
    return isInitialized
}
