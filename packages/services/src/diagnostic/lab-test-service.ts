/**
 * LabTestService
 * 
 * Service for managing lab tests and their scheduling constraints
 * Part of TestConstraint refactor - constraints now embedded in LabTest model
 * Following ADR-001: All database access through service layer
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export class LabTestService {
    /**
     * Get scheduling constraints for a lab test
     * Used by slot availability logic to filter and calculate capacity
     * 
     * @param tenantId - Tenant ID
     * @param testCode - Lab test code (e.g., "CBC_001")
     * @returns Scheduling constraint data
     */
    static async getSchedulingConstraints(
        tenantId: string,
        testCode: string
    ): Promise<{
        testingDuration: number
        requiresFasting: boolean
        fastingHours: number | null
        morningOnly: boolean
        capacityWeight: number
    }> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const test = await db.labTest.findUnique({
            where: {
                code: testCode
            },
            select: {
                testingDuration: true,
                requiresFasting: true,
                fastingHours: true,
                morningOnly: true,
                capacityWeight: true
            }
        })

        if (!test) {
            throw new Error(`Lab test not found: ${testCode}`)
        }

        return test
    }

    /**
     * Get full lab test details
     * 
     * @param tenantId - Tenant ID
     * @param testCode - Lab test code
     * @returns Full lab test data
     */
    static async getByCode(tenantId: string, testCode: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.labTest.findUnique({
            where: {
                code: testCode
            }
        })
    }

    /**
     * List all active lab tests for a tenant
     * 
     * @param tenantId - Tenant ID
     * @returns Array of lab tests
     */
    static async listActive(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.labTest.findMany({
            where: {
                tenantId,
                isActive: true
            },
            orderBy: {
                name: 'asc'
            }
        })
    }
}
