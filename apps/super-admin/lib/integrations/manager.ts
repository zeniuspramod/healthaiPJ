import { prisma } from '@/lib/db'
import type { IntegrationCategory } from './types'

/**
 * Get the best available integration for a given category
 * Logic:
 * 1. Look for an active integration marked as primary
 * 2. If no primary, look for the active integration with the highest priority
 * 3. Throw error if no active integration found
 */
export async function getBestIntegration(tenantId: string, category: IntegrationCategory) {
    // First try to find a primary active integration
    const primaryIntegration = await prisma.integration.findFirst({
        where: {
            tenantId,
            category,
            isPrimary: true,
            status: 'active',
        },
    })

    if (primaryIntegration) {
        return primaryIntegration
    }

    // If no primary, find the one with highest priority
    const bestIntegration = await prisma.integration.findFirst({
        where: {
            tenantId,
            category,
            status: 'active',
        },
        orderBy: {
            priority: 'desc',
        },
    })

    if (!bestIntegration) {
        throw new Error(`No active ${category} integration found`)
    }

    return bestIntegration
}
