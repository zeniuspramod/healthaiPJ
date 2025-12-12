/**
 * Property-Based Test for Super Admin Action Audit Logging
 * 
 * **Feature: portal-separation, Property 4: Super admin action audit logging**
 * 
 * Property: For any action performed by a super admin (create tenant, assign license, 
 * configure integration), the system SHALL create an audit log entry in the AuditLog 
 * table with appropriate severity level.
 * 
 * Validates: Requirements 6.5
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { PrismaClient } from '@prisma/client'
import { TenantManagementService } from '@/lib/services/tenant-management-service'
import { LicenseManagementService } from '@/lib/services/license-management-service'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'

const prisma = new PrismaClient()

describe('Property 4: Super Admin Action Audit Logging', () => {
  beforeEach(async () => {
    // Clean up test data before each test
    await prisma.auditLog.deleteMany({
      where: {
        performedBy: { startsWith: 'test-admin-' }
      }
    })
  })

  afterEach(async () => {
    // Clean up test data after each test
    await prisma.auditLog.deleteMany({
      where: {
        performedBy: { startsWith: 'test-admin-' }
      }
    })
  })

  it('should create audit log for tenant creation', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 3, maxLength: 50 }),
          type: fc.constantFrom('hospital', 'clinic', 'practice'),
          email: fc.emailAddress(),
          phone: fc.string({ minLength: 10, maxLength: 15 }),
          adminId: fc.uuid(),
        }),
        async (tenantData) => {
          const performedBy = `test-admin-${tenantData.adminId}`
          
          try {
            // Create tenant (which should trigger audit logging)
            const tenant = await TenantManagementService.createTenant({
              ...tenantData,
              primaryContactName: 'Test Contact',
              primaryContactEmail: tenantData.email,
            }, performedBy)

            // Verify audit log was created
            const auditLogs = await prisma.auditLog.findMany({
              where: {
                entityType: 'tenant',
                entityId: tenant.id,
                action: 'create',
                performedBy,
              }
            })

            // Property: Audit log must exist
            expect(auditLogs.length).toBeGreaterThan(0)
            
            const auditLog = auditLogs[0]
            
            // Property: Audit log must have correct action
            expect(auditLog.action).toBe('create')
            
            // Property: Audit log must have correct entity type
            expect(auditLog.entityType).toBe('tenant')
            
            // Property: Audit log must have correct entity ID
            expect(auditLog.entityId).toBe(tenant.id)
            
            // Property: Audit log must have correct performer
            expect(auditLog.performedBy).toBe(performedBy)
            
            // Property: Audit log must have appropriate severity
            expect(['info', 'warning', 'critical']).toContain(auditLog.severity)
            
            // Property: Audit log must have after state
            expect(auditLog.after).toBeTruthy()
            
            // Cleanup
            await prisma.tenant.delete({ where: { id: tenant.id } })
          } catch (error) {
            // Skip invalid test cases (e.g., duplicate email)
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 100 } // Run 100 iterations as per spec
    )
  })

  it('should create audit log for tenant updates', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          initialName: fc.string({ minLength: 3, maxLength: 50 }),
          updatedName: fc.string({ minLength: 3, maxLength: 50 }),
          email: fc.emailAddress(),
          adminId: fc.uuid(),
        }),
        async (data) => {
          const performedBy = `test-admin-${data.adminId}`
          
          try {
            // Create initial tenant
            const tenant = await TenantManagementService.createTenant({
              name: data.initialName,
              type: 'clinic',
              email: data.email,
              phone: '1234567890',
              primaryContactName: 'Test',
              primaryContactEmail: data.email,
            }, performedBy)

            // Clear audit logs from creation
            await prisma.auditLog.deleteMany({
              where: {
                entityId: tenant.id,
                action: 'create',
              }
            })

            // Update tenant (should trigger audit logging)
            await TenantManagementService.updateTenant(
              tenant.id,
              { name: data.updatedName },
              performedBy
            )

            // Verify audit log was created for update
            const auditLogs = await prisma.auditLog.findMany({
              where: {
                entityType: 'tenant',
                entityId: tenant.id,
                action: 'update',
                performedBy,
              }
            })

            // Property: Audit log must exist for update
            expect(auditLogs.length).toBeGreaterThan(0)
            
            const auditLog = auditLogs[0]
            
            // Property: Audit log must have before and after states
            expect(auditLog.before).toBeTruthy()
            expect(auditLog.after).toBeTruthy()
            
            // Cleanup
            await prisma.tenant.delete({ where: { id: tenant.id } })
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should create audit log for license assignments', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          licenseKey: fc.string({ minLength: 3, maxLength: 20 }),
          licenseName: fc.string({ minLength: 3, maxLength: 50 }),
          adminId: fc.uuid(),
        }),
        async (data) => {
          const performedBy = `test-admin-${data.adminId}`
          
          try {
            // Create license type
            const licenseType = await LicenseManagementService.createLicenseType({
              key: data.licenseKey,
              name: data.licenseName,
              description: 'Test license',
              category: 'module',
              hasQuantity: false,
            }, performedBy)

            // Verify audit log was created
            const auditLogs = await prisma.auditLog.findMany({
              where: {
                entityType: 'license_type',
                entityId: licenseType.id,
                action: 'create',
                performedBy,
              }
            })

            // Property: Audit log must exist
            expect(auditLogs.length).toBeGreaterThan(0)
            
            // Cleanup
            await prisma.licenseType.delete({ where: { id: licenseType.id } })
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should create audit log for integration template creation', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          provider: fc.string({ minLength: 3, maxLength: 20 }),
          name: fc.string({ minLength: 3, maxLength: 50 }),
          adminId: fc.uuid(),
        }),
        async (data) => {
          const performedBy = `test-admin-${data.adminId}`
          
          try {
            // Create integration template
            const template = await IntegrationTemplateService.createTemplate({
              provider: data.provider,
              category: 'email',
              name: data.name,
              description: 'Test integration',
              configurationSchema: {},
              isActive: true,
            }, performedBy)

            // Verify audit log was created
            const auditLogs = await prisma.auditLog.findMany({
              where: {
                entityType: 'integration_template',
                entityId: template.id,
                action: 'create',
                performedBy,
              }
            })

            // Property: Audit log must exist
            expect(auditLogs.length).toBeGreaterThan(0)
            
            const auditLog = auditLogs[0]
            
            // Property: Audit log must have correct severity
            expect(['info', 'warning', 'critical']).toContain(auditLog.severity)
            
            // Cleanup
            await prisma.integrationTemplate.delete({ where: { id: template.id } })
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should create audit log with critical severity for tenant suspension', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 3, maxLength: 50 }),
          email: fc.emailAddress(),
          reason: fc.string({ minLength: 5, maxLength: 100 }),
          adminId: fc.uuid(),
        }),
        async (data) => {
          const performedBy = `test-admin-${data.adminId}`
          
          try {
            // Create tenant
            const tenant = await TenantManagementService.createTenant({
              name: data.name,
              type: 'clinic',
              email: data.email,
              phone: '1234567890',
              primaryContactName: 'Test',
              primaryContactEmail: data.email,
            }, performedBy)

            // Clear creation audit logs
            await prisma.auditLog.deleteMany({
              where: {
                entityId: tenant.id,
                action: 'create',
              }
            })

            // Suspend tenant (critical action)
            await TenantManagementService.suspendTenant(
              tenant.id,
              data.reason,
              performedBy
            )

            // Verify audit log was created with critical severity
            const auditLogs = await prisma.auditLog.findMany({
              where: {
                entityType: 'tenant',
                entityId: tenant.id,
                action: 'suspend',
                performedBy,
              }
            })

            // Property: Audit log must exist
            expect(auditLogs.length).toBeGreaterThan(0)
            
            const auditLog = auditLogs[0]
            
            // Property: Suspension must have critical severity
            expect(auditLog.severity).toBe('critical')
            
            // Property: Audit log must contain reason in details
            expect(auditLog.details).toBeTruthy()
            
            // Cleanup
            await prisma.tenant.delete({ where: { id: tenant.id } })
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
