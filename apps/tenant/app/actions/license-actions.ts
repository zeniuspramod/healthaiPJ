'use server'

import { LicenseValidationService, LicenseType } from '@healthai/services'

export interface LicenseValidationResult {
    hasFeature: boolean
    licenses: LicenseType[]
    isStale: boolean
    cacheAge?: number
    lastSync?: Date
}

export async function getActiveLicensesWithMetadataAction(tenantId: string): Promise<LicenseValidationResult> {
    try {
        const result = await LicenseValidationService.getActiveLicensesWithMetadata(tenantId)
        // Ensure all data is serializable
        return {
            hasFeature: result.hasFeature,
            licenses: result.licenses,
            isStale: result.isStale,
            cacheAge: result.cacheAge,
            lastSync: result.lastSync,
        }
    } catch (error) {
        console.error('Failed to get licenses in server action:', error)
        throw new Error('Failed to retrieve license information')
    }
}

export async function forceRefreshLicensesAction(tenantId: string): Promise<void> {
    try {
        await LicenseValidationService.forceRefreshLicenses(tenantId)
    } catch (error) {
        console.error('Failed to refresh licenses in server action:', error)
        throw new Error('Failed to refresh license information')
    }
}

export async function getStaleWarningMessageAction(tenantId: string): Promise<string | null> {
    return LicenseValidationService.getStaleWarningMessage(tenantId)
}
