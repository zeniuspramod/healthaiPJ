/**
 * Centralized URL configuration for all portals
 * Eliminates hardcoded URLs across the platform
 * 
 * @example
 * import { ServiceURLs } from '@healthai/config'
 * 
 * const authUrl = ServiceURLs.authGateway.public
 * // Instead of: const authUrl = 'http://localhost:3004'
 */
export class ServiceURLs {
    // ═══════════════════════════════════════════════════════════
    // AUTH GATEWAY URLs
    // ═══════════════════════════════════════════════════════════

    /**
     * Auth Gateway service URLs
     * @returns {object} Public and internal URLs for auth gateway
     */
    static get authGateway() {
        return {
            public: this.getRequired('NEXT_PUBLIC_AUTH_GATEWAY_URL'),
            internal: this.getRequired('AUTH_GATEWAY_URL')
        }
    }

    // ═══════════════════════════════════════════════════════════
    // SUPER ADMIN URLs
    // ═══════════════════════════════════════════════════════════

    /**
     * Super Admin portal URLs
     * @returns {object} Public and API URLs for super admin
     */
    static get superAdmin() {
        return {
            public: this.getRequired('NEXT_PUBLIC_SUPER_ADMIN_URL'),
            api: this.getRequired('SUPER_ADMIN_API_BASE_URL')
        }
    }

    // ═══════════════════════════════════════════════════════════
    // DIAGNOSTIC CENTER URLs
    // ═══════════════════════════════════════════════════════════

    /**
     * Diagnostic Center portal URLs
     * @returns {object} Public URL for diagnostic center
     */
    static get diagnostic() {
        return {
            public: this.getRequired('NEXT_PUBLIC_DIAGNOSTIC_URL')
        }
    }

    // ═══════════════════════════════════════════════════════════
    // TENANT PORTAL URLs
    // ═══════════════════════════════════════════════════════════

    /**
     * Tenant Portal URLs
     * @returns {object} Public URL for tenant portal
     */
    static get tenant() {
        return {
            public: this.getRequired('NEXT_PUBLIC_TENANT_URL')
        }
    }

    // ═══════════════════════════════════════════════════════════
    // PATIENT PORTAL URLs
    // ═══════════════════════════════════════════════════════════

    /**
     * Patient Portal URLs
     * @returns {object} Public URL for patient portal
     */
    static get patient() {
        return {
            public: this.getRequired('NEXT_PUBLIC_PATIENT_URL')
        }
    }

    // ═══════════════════════════════════════════════════════════
    // HELPER METHODS
    // ═══════════════════════════════════════════════════════════

    /**
     * Get required environment variable
     * @private
     * @param {string} key - Environment variable name
     * @returns {string} Environment variable value
     * @throws {Error} If environment variable is not set
     */
    private static getRequired(key: string): string {
        const value = process.env[key]
        if (!value) {
            throw new Error(
                `❌ Missing required environment variable: ${key}\n` +
                `Add it to your .env file.\n` +
                `Example: ${key}=http://localhost:3000`
            )
        }
        return value
    }

    /**
     * Validate all service URLs are configured
     * Call this at application startup to fail fast
     * 
     * @example
     * // In your app startup (e.g., layout.tsx or _app.tsx)
     * ServiceURLs.validate()
     */
    static validate(): void {
        try {
            // Access all URLs to trigger validation
            this.authGateway
            this.superAdmin
            this.diagnostic
            this.tenant
            this.patient
            console.log('✅ All service URLs configured correctly')
        } catch (error) {
            console.error('❌ URL validation failed:', error)
            throw error
        }
    }
}
