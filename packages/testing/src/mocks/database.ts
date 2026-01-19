/**
 * Database Mocks
 * 
 * Mock Prisma clients for testing without real database connections.
 */

import { mockDeep, DeepMockProxy } from 'vitest-mock-extended'
import type { PrismaClient as ManagementClient } from '@healthai/database/management-client'
import type { PrismaClient as DiagnosticClient } from '@healthai/database/diagnostic-client'
import type { PrismaClient as ApplicationClient } from '@healthai/database/application-client'

/**
 * Mock Management Database Client
 * 
 * Use this to mock queries to the Management database (Tenant, AuthIdentity, etc.)
 * 
 * @example
 * ```typescript
 * import { mockManagementDb } from '@healthai/testing/mocks'
 * 
 * mockManagementDb.tenant.findUnique.mockResolvedValue({
 *   id: 'tenant-1',
 *   name: 'Test Tenant',
 *   subdomain: 'test',
 * })
 * ```
 */
export const mockManagementDb: DeepMockProxy<ManagementClient> = mockDeep<ManagementClient>()

/**
 * Mock Diagnostic Database Client
 * 
 * Use this to mock queries to the Diagnostic database (LabOrder, TestResult, etc.)
 * 
 * @example
 * ```typescript
 * import { mockDiagnosticDb } from '@healthai/testing/mocks'
 * 
 * mockDiagnosticDb.labOrder.findMany.mockResolvedValue([
 *   { id: 'order-1', patientName: 'John Doe', status: 'pending' }
 * ])
 * ```
 */
export const mockDiagnosticDb: DeepMockProxy<DiagnosticClient> = mockDeep<DiagnosticClient>()

/**
 * Mock Application Database Client
 * 
 * Use this to mock queries to the Application database (Patient, Doctor, Appointment, etc.)
 * 
 * @example
 * ```typescript
 * import { mockApplicationDb } from '@healthai/testing/mocks'
 * 
 * mockApplicationDb.patient.findUnique.mockResolvedValue({
 *   id: 'patient-1',
 *   firstName: 'John',
 *   lastName: 'Doe',
 * })
 * ```
 */
export const mockApplicationDb: DeepMockProxy<ApplicationClient> = mockDeep<ApplicationClient>()

/**
 * Mock getTenantContext factory function
 * 
 * @example
 * ```typescript
 * import { mockGetTenantContext } from '@healthai/testing/mocks'
 * 
 * const mockContext = mockGetTenantContext('tenant-1')
 * mockContext.db.patient.findMany.mockResolvedValue([...])
 * ```
 */
export function mockGetTenantContext(tenantId: string) {
    return {
        db: mockApplicationDb,
        tenantId,
        config: {
            databaseUrl: 'postgresql://test:test@localhost:5432/test',
            isShared: true,
        },
    }
}

/**
 * Mock getDiagnosticTenantContext factory function
 * 
 * @example
 * ```typescript
 * import { mockGetDiagnosticTenantContext } from '@healthai/testing/mocks'
 * 
 * const mockContext = mockGetDiagnosticTenantContext('tenant-1')
 * mockContext.db.labOrder.findMany.mockResolvedValue([...])
 * ```
 */
export function mockGetDiagnosticTenantContext(tenantId: string) {
    return {
        db: mockDiagnosticDb,
        tenantId,
        config: {
            databaseUrl: 'postgresql://test:test@localhost:5432/test_diagnostic',
            isShared: true,
        },
    }
}
