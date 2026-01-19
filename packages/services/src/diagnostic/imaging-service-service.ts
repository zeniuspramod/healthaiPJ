/**
 * ImagingServiceService
 * 
 * Service for managing imaging services and their scheduling constraints
 * Part of TestConstraint refactor - constraints now embedded in ImagingService model
 * Following ADR-001: All database access through service layer
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export class ImagingServiceService {
    /**
     * Get scheduling constraints for an imaging service
     * Used by slot availability logic to filter and calculate capacity
     * 
     * @param tenantId - Tenant ID
     * @param serviceCode - Imaging service code (e.g., "XRAY_CHEST_001")
     * @returns Scheduling constraint data
     */
    static async getSchedulingConstraints(
        tenantId: string,
        serviceCode: string
    ): Promise<{
        testingDuration: number
        requiresFasting: boolean
        morningOnly: boolean
        capacityWeight: number
        equipment: string | null
    }> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const service = await db.imagingService.findUnique({
            where: {
                code: serviceCode
            },
            select: {
                testingDuration: true,
                requiresFasting: true,
                morningOnly: true,
                capacityWeight: true,
                equipmentId: true
            }
        })

        if (!service) {
            throw new Error(`Imaging service not found: ${serviceCode}`)
        }

        return {
            testingDuration: service.testingDuration,
            requiresFasting: service.requiresFasting,
            morningOnly: service.morningOnly,
            capacityWeight: service.capacityWeight,
            equipment: service.equipmentId
        }
    }

    /**
     * Get full imaging service details
     * 
     * @param tenantId - Tenant ID
     * @param serviceCode - Imaging service code
     * @returns Full imaging service data
     */
    static async getByCode(tenantId: string, serviceCode: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.imagingService.findUnique({
            where: {
                code: serviceCode
            },
            include: {
                equipment: true
            }
        })
    }

    /**
     * List all active imaging services for a tenant
     * 
     * @param tenantId - Tenant ID
     * @param category - Optional category filter (e.g., "xray", "ct", "mri")
     * @returns Array of imaging services
     */
    static async listActive(tenantId: string, category?: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.imagingService.findMany({
            where: {
                tenantId,
                isActive: true,
                ...(category && { category })
            },
            orderBy: {
                name: 'asc'
            }
        })
    }
}
