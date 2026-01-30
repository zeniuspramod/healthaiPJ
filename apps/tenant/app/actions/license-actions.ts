'use server'

import { LicenseValidationService, LicenseType } from '@healthai/services'
import { TenantConfigurationService } from '@/lib/services/tenant-configuration-service'

export interface LicenseValidationResult {
    hasFeature: boolean
    licenses: LicenseType[]
    isStale: boolean
    cacheAge?: number
    lastSync?: Date
}

export async function getActiveLicensesWithMetadataAction(tenantId: string): Promise<LicenseValidationResult> {
    try {
        // Fetch tenant configuration dynamically
        const config = await TenantConfigurationService.getHydratedConfig(tenantId)
        
        // Convert modules array to license format
        const licenses: LicenseType[] = config.modules.map((moduleKey: string) => ({
            id: moduleKey, // Use moduleKey as id
            key: moduleKey,
            name: moduleKey.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
            category: moduleKey.startsWith('module_') ? 'module' as const : moduleKey.startsWith('feature_') ? 'feature' as const : 'capacity' as const,
            hasQuantity: false,
            quantity: undefined,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        }))

        return {
            hasFeature: true,
            licenses,
            isStale: false,
            cacheAge: 0,
            lastSync: new Date(),
        }
    } catch (error) {
        console.error('Failed to get licenses in server action:', error)
        throw new Error('Failed to retrieve license information')
    }
}

export async function forceRefreshLicensesAction(tenantId: string): Promise<void> {
    try {
        // Force refresh by clearing any cache if needed
        console.log(`Refreshing licenses for tenant: ${tenantId}`)
        // The next call to getActiveLicensesWithMetadataAction will fetch fresh data
    } catch (error) {
        console.error('Failed to refresh licenses in server action:', error)
        throw new Error('Failed to refresh license information')
    }
}

export async function getStaleWarningMessageAction(tenantId: string): Promise<string | null> {
    // No stale warning needed since we fetch fresh data each time
    return null
}
