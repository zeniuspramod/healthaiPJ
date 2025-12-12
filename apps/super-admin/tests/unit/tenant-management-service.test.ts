/**
 * Unit Tests for TenantManagementService
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { TenantManagementService } from '@/lib/services/tenant-management-service'

const prisma = new PrismaClient()

describe('TenantManagementService', () => {
  const testPerformedBy = 'test-admin-unit'
  let createdTenantIds: string[] = []

  afterEach(async () => {
    // Cleanup created tenants
    for (const id of createdTenantIds) {
      try {
        await prisma.tenant.delete({ where: { id } })
      } catch (error) {
        // Ignore errors
      }
    }
    createdTenantIds = []

    // Cleanup audit logs
    await prisma.auditLog.deleteMany({
      where: { performedBy: testPerformedBy },
    })
  })

  describe('createTenant', () => {
    it('should create a new tenant', async () => {
      const tenantData = {
        name: 'Test Hospital',
        type: 'hospital' as const,
        email: `test-${Date.now()}@example.com`,
        phone: '1234567890',
        primaryContactName: 'John Doe',
        primaryContactEmail: `contact-${Date.now()}@example.com`,
      }

      const tenant = await TenantManagementService.createTenant(
        tenantData,
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      expect(tenant).toBeDefined()
      expect(tenant.name).toBe(tenantData.name)
      expect(tenant.type).toBe(tenantData.type)
      expect(tenant.email).toBe(tenantData.email)
      expect(tenant.status).toBe('active')
    })

    it('should create audit log for tenant creation', async () => {
      const tenantData = {
        name: 'Test Clinic',
        type: 'clinic' as const,
        email: `test-${Date.now()}@example.com`,
        phone: '1234567890',
        primaryContactName: 'Jane Doe',
        primaryContactEmail: `contact-${Date.now()}@example.com`,
      }

      const tenant = await TenantManagementService.createTenant(
        tenantData,
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      const auditLogs = await prisma.auditLog.findMany({
        where: {
          entityType: 'tenant',
          entityId: tenant.id,
          action: 'create',
        },
      })

      expect(auditLogs.length).toBeGreaterThan(0)
      expect(auditLogs[0].performedBy).toBe(testPerformedBy)
    })

    it('should reject duplicate email', async () => {
      const email = `duplicate-${Date.now()}@example.com`

      const tenant1 = await TenantManagementService.createTenant(
        {
          name: 'Tenant 1',
          type: 'clinic',
          email,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: email,
        },
        testPerformedBy
      )

      createdTenantIds.push(tenant1.id)

      await expect(
        TenantManagementService.createTenant(
          {
            name: 'Tenant 2',
            type: 'hospital',
            email, // Same email
            phone: '0987654321',
            primaryContactName: 'Test',
            primaryContactEmail: email,
          },
          testPerformedBy
        )
      ).rejects.toThrow()
    })
  })

  describe('updateTenant', () => {
    it('should update tenant information', async () => {
      const tenant = await TenantManagementService.createTenant(
        {
          name: 'Original Name',
          type: 'clinic',
          email: `test-${Date.now()}@example.com`,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: `contact-${Date.now()}@example.com`,
        },
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      const updated = await TenantManagementService.updateTenant(
        tenant.id,
        { name: 'Updated Name' },
        testPerformedBy
      )

      expect(updated.name).toBe('Updated Name')
    })

    it('should create audit log for update', async () => {
      const tenant = await TenantManagementService.createTenant(
        {
          name: 'Test Tenant',
          type: 'clinic',
          email: `test-${Date.now()}@example.com`,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: `contact-${Date.now()}@example.com`,
        },
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      // Clear creation audit logs
      await prisma.auditLog.deleteMany({
        where: {
          entityId: tenant.id,
          action: 'create',
        },
      })

      await TenantManagementService.updateTenant(
        tenant.id,
        { name: 'Updated' },
        testPerformedBy
      )

      const auditLogs = await prisma.auditLog.findMany({
        where: {
          entityType: 'tenant',
          entityId: tenant.id,
          action: 'update',
        },
      })

      expect(auditLogs.length).toBeGreaterThan(0)
    })
  })

  describe('suspendTenant', () => {
    it('should suspend a tenant', async () => {
      const tenant = await TenantManagementService.createTenant(
        {
          name: 'Test Tenant',
          type: 'clinic',
          email: `test-${Date.now()}@example.com`,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: `contact-${Date.now()}@example.com`,
        },
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      await TenantManagementService.suspendTenant(
        tenant.id,
        'Payment overdue',
        testPerformedBy
      )

      const suspended = await prisma.tenant.findUnique({
        where: { id: tenant.id },
      })

      expect(suspended?.status).toBe('suspended')
    })

    it('should create critical audit log for suspension', async () => {
      const tenant = await TenantManagementService.createTenant(
        {
          name: 'Test Tenant',
          type: 'clinic',
          email: `test-${Date.now()}@example.com`,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: `contact-${Date.now()}@example.com`,
        },
        testPerformedBy
      )

      createdTenantIds.push(tenant.id)

      await TenantManagementService.suspendTenant(
        tenant.id,
        'Test suspension',
        testPerformedBy
      )

      const auditLogs = await prisma.auditLog.findMany({
        where: {
          entityType: 'tenant',
          entityId: tenant.id,
          action: 'suspend',
        },
      })

      expect(auditLogs.length).toBeGreaterThan(0)
      expect(auditLogs[0].severity).toBe('critical')
    })
  })

  describe('listTenants', () => {
    it('should list tenants with pagination', async () => {
      // Create multiple tenants
      for (let i = 0; i < 3; i++) {
        const tenant = await TenantManagementService.createTenant(
          {
            name: `Test Tenant ${i}`,
            type: 'clinic',
            email: `test-${Date.now()}-${i}@example.com`,
            phone: '1234567890',
            primaryContactName: 'Test',
            primaryContactEmail: `contact-${Date.now()}-${i}@example.com`,
          },
          testPerformedBy
        )
        createdTenantIds.push(tenant.id)
      }

      const result = await TenantManagementService.listTenants({
        page: 1,
        pageSize: 2,
      })

      expect(result.tenants.length).toBeLessThanOrEqual(2)
      expect(result.total).toBeGreaterThanOrEqual(3)
      expect(result.page).toBe(1)
      expect(result.pageSize).toBe(2)
    })

    it('should filter tenants by status', async () => {
      const activeTenant = await TenantManagementService.createTenant(
        {
          name: 'Active Tenant',
          type: 'clinic',
          email: `active-${Date.now()}@example.com`,
          phone: '1234567890',
          primaryContactName: 'Test',
          primaryContactEmail: `contact-${Date.now()}@example.com`,
        },
        testPerformedBy
      )

      createdTenantIds.push(activeTenant.id)

      const result = await TenantManagementService.listTenants({
        status: 'active',
        page: 1,
        pageSize: 10,
      })

      expect(result.tenants.every((t) => t.status === 'active')).toBe(true)
    })
  })
})
