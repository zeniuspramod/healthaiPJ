import { managementDb as prisma } from '@healthai/database'

/**
 * Service for managing tenant subdomains
 * Provides validation, availability checking, and reservation functionality
 */
export class SubdomainService {
    // Reserved subdomains that cannot be used by tenants
    private static readonly RESERVED_SUBDOMAINS = [
        'www', 'api', 'admin', 'app', 'mail', 'email', 'smtp', 'pop', 'imap',
        'ftp', 'sftp', 'ssh', 'vpn', 'cdn', 'static', 'assets', 'media',
        'blog', 'news', 'help', 'support', 'docs', 'status', 'health',
        'test', 'staging', 'dev', 'demo', 'sandbox', 'beta', 'alpha',
        'portal', 'dashboard', 'console', 'panel', 'control', 'manage',
        'secure', 'ssl', 'tls', 'auth', 'login', 'signup', 'register',
        'billing', 'payment', 'invoice', 'account', 'profile', 'settings',
        'tenant', 'super', 'superadmin', 'root', 'system', 'config'
    ]

    /**
     * Validate subdomain format according to DNS standards
     */
    static validateSubdomainFormat(subdomain: string): {
        valid: boolean
        errors: string[]
    } {
        const errors: string[] = []

        if (!subdomain) {
            errors.push('Subdomain is required')
            return { valid: false, errors }
        }

        // Convert to lowercase for validation
        const normalizedSubdomain = subdomain.toLowerCase()

        // Check length (3-63 characters per DNS standards)
        if (normalizedSubdomain.length < 3) {
            errors.push('Subdomain must be at least 3 characters long')
        }
        if (normalizedSubdomain.length > 63) {
            errors.push('Subdomain must be no more than 63 characters long')
        }

        // Check format (alphanumeric and hyphens, no consecutive hyphens)
        if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(normalizedSubdomain)) {
            errors.push('Subdomain can only contain lowercase letters, numbers, and hyphens')
        }

        // Check for consecutive hyphens
        if (normalizedSubdomain.includes('--')) {
            errors.push('Subdomain cannot contain consecutive hyphens')
        }

        // Check start/end characters
        if (normalizedSubdomain.startsWith('-') || normalizedSubdomain.endsWith('-')) {
            errors.push('Subdomain cannot start or end with a hyphen')
        }

        // Check reserved words
        if (this.RESERVED_SUBDOMAINS.includes(normalizedSubdomain)) {
            errors.push('This subdomain is reserved and cannot be used')
        }

        // Check for common patterns that might cause confusion
        if (normalizedSubdomain.includes('admin') || normalizedSubdomain.includes('api')) {
            errors.push('Subdomain cannot contain reserved words like "admin" or "api"')
        }

        return {
            valid: errors.length === 0,
            errors
        }
    }

    /**
     * Check if subdomain is available for use
     */
    static async checkSubdomainAvailability(subdomain: string): Promise<{
        available: boolean
        suggestions?: string[]
    }> {
        // First validate format
        const validation = this.validateSubdomainFormat(subdomain)
        if (!validation.valid) {
            return { available: false }
        }

        const normalizedSubdomain = subdomain.toLowerCase()

        try {
            // Check if subdomain exists in database
            const existingTenant = await prisma.tenant.findUnique({
                where: { subdomain: normalizedSubdomain },
                select: { id: true, name: true }
            })

            if (existingTenant) {
                // Generate suggestions
                const suggestions = await this.generateSubdomainSuggestions(normalizedSubdomain)
                return { available: false, suggestions }
            }

            return { available: true }
        } catch (error) {
            console.error('Error checking subdomain availability:', error)
            throw new Error('Failed to check subdomain availability')
        }
    }

    /**
     * Generate subdomain suggestions when the requested one is taken
     */
    private static async generateSubdomainSuggestions(baseSubdomain: string): Promise<string[]> {
        const suggestions: string[] = []
        const base = baseSubdomain.toLowerCase()

        try {
            // Try with numbers (1-9)
            for (let i = 1; i <= 9; i++) {
                const suggestion = `${base}${i}`
                if (suggestion.length <= 63) {
                    const result = await this.checkSubdomainAvailability(suggestion)
                    if (result.available) {
                        suggestions.push(suggestion)
                    }
                }
                if (suggestions.length >= 3) break
            }

            // Try with common suffixes if we need more suggestions
            if (suggestions.length < 3) {
                const suffixes = ['app', 'portal', 'health', 'care', 'med', 'clinic', 'hospital']
                for (const suffix of suffixes) {
                    const suggestion = `${base}-${suffix}`
                    if (suggestion.length <= 63) {
                        const result = await this.checkSubdomainAvailability(suggestion)
                        if (result.available) {
                            suggestions.push(suggestion)
                        }
                    }
                    if (suggestions.length >= 3) break
                }
            }

            // Try with two-digit numbers if still need more
            if (suggestions.length < 3) {
                for (let i = 10; i <= 99; i++) {
                    const suggestion = `${base}${i}`
                    if (suggestion.length <= 63) {
                        const result = await this.checkSubdomainAvailability(suggestion)
                        if (result.available) {
                            suggestions.push(suggestion)
                        }
                    }
                    if (suggestions.length >= 3) break
                }
            }

            return suggestions.slice(0, 3) // Return top 3 suggestions
        } catch (error) {
            console.error('Error generating subdomain suggestions:', error)
            return []
        }
    }

    /**
     * Reserve subdomain for a tenant
     */
    static async reserveSubdomain(tenantId: string, subdomain: string): Promise<void> {
        const availability = await this.checkSubdomainAvailability(subdomain)
        if (!availability.available) {
            throw new Error('Subdomain is not available')
        }

        const normalizedSubdomain = subdomain.toLowerCase()

        try {
            await prisma.tenant.update({
                where: { id: tenantId },
                data: {
                    subdomain: normalizedSubdomain,
                    subdomainStatus: 'reserved',
                    subdomainReservedAt: new Date()
                }
            })
        } catch (error) {
            console.error('Error reserving subdomain:', error)
            throw new Error('Failed to reserve subdomain')
        }
    }

    /**
     * Activate reserved subdomain
     */
    static async activateSubdomain(tenantId: string): Promise<void> {
        try {
            await prisma.tenant.update({
                where: { id: tenantId },
                data: {
                    subdomainStatus: 'active'
                }
            })
        } catch (error) {
            console.error('Error activating subdomain:', error)
            throw new Error('Failed to activate subdomain')
        }
    }

    /**
     * Update subdomain for existing tenant
     */
    static async updateSubdomain(tenantId: string, newSubdomain: string): Promise<void> {
        const availability = await this.checkSubdomainAvailability(newSubdomain)
        if (!availability.available) {
            throw new Error('Subdomain is not available')
        }

        const normalizedSubdomain = newSubdomain.toLowerCase()

        try {
            await prisma.tenant.update({
                where: { id: tenantId },
                data: {
                    subdomain: normalizedSubdomain,
                    subdomainStatus: 'active',
                    subdomainReservedAt: new Date()
                }
            })
        } catch (error) {
            console.error('Error updating subdomain:', error)
            throw new Error('Failed to update subdomain')
        }
    }

    /**
     * Get tenant by subdomain
     */
    static async getTenantBySubdomain(subdomain: string) {
        const normalizedSubdomain = subdomain.toLowerCase()

        try {
            return await prisma.tenant.findUnique({
                where: { subdomain: normalizedSubdomain },
                select: {
                    id: true,
                    name: true,
                    deploymentModel: true,
                    subdomain: true,
                    subdomainStatus: true,
                    databaseHost: true,
                    databasePort: true,
                    databaseName: true,
                    databaseUsername: true
                }
            })
        } catch (error) {
            console.error('Error getting tenant by subdomain:', error)
            throw new Error('Failed to get tenant by subdomain')
        }
    }

    /**
     * Suspend subdomain (for administrative purposes)
     */
    static async suspendSubdomain(tenantId: string, reason?: string): Promise<void> {
        try {
            await prisma.tenant.update({
                where: { id: tenantId },
                data: {
                    subdomainStatus: 'suspended'
                }
            })

            // TODO: Log suspension reason in audit log when audit service is available
            console.log(`Subdomain suspended for tenant ${tenantId}. Reason: ${reason || 'Not specified'}`)
        } catch (error) {
            console.error('Error suspending subdomain:', error)
            throw new Error('Failed to suspend subdomain')
        }
    }

    /**
     * Reactivate suspended subdomain
     */
    static async reactivateSubdomain(tenantId: string): Promise<void> {
        try {
            await prisma.tenant.update({
                where: { id: tenantId },
                data: {
                    subdomainStatus: 'active'
                }
            })
        } catch (error) {
            console.error('Error reactivating subdomain:', error)
            throw new Error('Failed to reactivate subdomain')
        }
    }
}
