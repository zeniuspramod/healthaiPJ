/**
 * Unit Tests for LicenseManagementService
 * 
 * Tests the license management functionality including:
 * - Creating license types
 * - Assigning licenses to subscriptions
 * - Revoking licenses
 * - Validating license usage
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LicenseManagementService } from '@/lib/services/license-management-service'
import { prisma } from '@/lib/test-db'

describe('LicenseManagementService', () => {
  const mockAdminId = 'admin-123'

  beforeEach(async () => {
    // Clear relevant tables
    await prisma.subscriptionLicense.deleteMany()
    await prisma.licenseType.deleteMany()
    await prisma.subscription.deleteMany()
    await prisma.tenant.deleteMany()
    await prisma.auditLog.deleteMany()
  })

  describe('createLicenseType', () => {
    it('should create a new license type', async () => {
      const data = {
        key: 'inpatient',
        name: 'Inpatient Management',
        description: 'Manage inpatient admissions',
        category: 'module' as const,
        hasQuantity: false,
      }

      const licenseType = await LicenseManagementService.createLicenseType(data, mockAdminId)

      expect(licenseType).toBeDefined()
      expect(licenseType.key).toBe('inpatient')
      expect(licenseType.name).toBe('Inpatient Management')
      expect(licenseType.category).toBe('module')

      // Verify audit log was created
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'create_license_type',
          entityId: licenseType.id,
        },
      })
      expect(auditLog).toBeDefined()
    })

    it('should throw error if license key already exists', async () => {
      const data = {
        key: 'pharmacy',
        name: 'Pharmacy Management',
        category: 'module' as const,
        hasQuantity: false,
      }

      await LicenseManagementService.createLicenseType(data, mockAdminId)

      await expect(
        LicenseManagementService.createLicenseType(data, mockAdminId)
      ).rejects.toThrow('A license type with this key already exists')
    })
  })

  describe('assignLicense', () => {
    it('should assign license to subscription', async () => {
      // Create tenant
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Hospital',
          type: 'hospital',
          email: 'test@hospital.com',
          phone: '123-456-7890',
        },
      })

      // Create subscription
      const subscription = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planType: 'professional',
          status: 'active',
          price: 999.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      // Create license type
      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'telehealth',
          name: 'Telehealth',
          category: 'feature',
          hasQuantity: false,
        },
      })

      const assignment = await LicenseManagementService.assignLicense(
        subscription.id,
        licenseType.id,
        null,
        mockAdminId
      )

      expect(assignment).toBeDefined()
      expect(assignment.subscriptionId).toBe(subscription.id)
      expect(assignment.licenseTypeId).toBe(licenseType.id)
      expect(assignment.isActive).toBe(true)

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'assign_license',
          entityId: assignment.id,
        },
      })
      expect(auditLog).toBeDefined()
    })

    it('should throw error if subscription not found', async () => {
      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'lab',
          name: 'Laboratory',
          category: 'module',
          hasQuantity: false,
        },
      })

      await expect(
        LicenseManagementService.assignLicense(
          'non-existent-sub',
          licenseType.id,
          null,
          mockAdminId
        )
      ).rejects.toThrow('Subscription not found')
    })

    it('should throw error if license already assigned', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Clinic',
          type: 'clinic',
          email: 'test@clinic.com',
          phone: '123-456-7890',
        },
      })

      const subscription = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planType: 'basic',
          status: 'active',
          price: 499.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'billing',
          name: 'Billing',
          category: 'module',
          hasQuantity: false,
        },
      })

      await LicenseManagementService.assignLicense(
        subscription.id,
        licenseType.id,
        null,
        mockAdminId
      )

      await expect(
        LicenseManagementService.assignLicense(
          subscription.id,
          licenseType.id,
          null,
          mockAdminId
        )
      ).rejects.toThrow('License already assigned to this subscription')
    })
  })

  describe('revokeLicense', () => {
    it('should revoke license from subscription', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Practice',
          type: 'practice',
          email: 'test@practice.com',
          phone: '123-456-7890',
        },
      })

      const subscription = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planType: 'enterprise',
          status: 'active',
          price: 1999.99,
          currency: 'USD',
          billingCycle: 'annual',
          startDate: new Date(),
        },
      })

      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'radiology',
          name: 'Radiology',
          category: 'module',
          hasQuantity: false,
        },
      })

      await LicenseManagementService.assignLicense(
        subscription.id,
        licenseType.id,
        null,
        mockAdminId
      )

      const result = await LicenseManagementService.revokeLicense(
        subscription.id,
        licenseType.id,
        mockAdminId
      )

      expect(result.success).toBe(true)

      // Verify license was deleted
      const assignment = await prisma.subscriptionLicense.findUnique({
        where: {
          subscriptionId_licenseTypeId: {
            subscriptionId: subscription.id,
            licenseTypeId: licenseType.id,
          },
        },
      })
      expect(assignment).toBeNull()

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'revoke_license',
        },
      })
      expect(auditLog).toBeDefined()
      expect(auditLog?.severity).toBe('warning')
    })

    it('should throw error if license assignment not found', async () => {
      await expect(
        LicenseManagementService.revokeLicense(
          'non-existent-sub',
          'non-existent-license',
          mockAdminId
        )
      ).rejects.toThrow('License assignment not found')
    })
  })

  describe('getLicensesForTenant', () => {
    it('should return all active licenses for tenant', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Multi-License Hospital',
          type: 'hospital',
          email: 'multi@hospital.com',
          phone: '123-456-7890',
        },
      })

      const subscription = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planType: 'professional',
          status: 'active',
          price: 1499.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      const license1 = await prisma.licenseType.create({
        data: {
          key: 'outpatient',
          name: 'Outpatient',
          category: 'module',
          hasQuantity: false,
        },
      })

      const license2 = await prisma.licenseType.create({
        data: {
          key: 'patient-portal',
          name: 'Patient Portal',
          category: 'feature',
          hasQuantity: false,
        },
      })

      await LicenseManagementService.assignLicense(
        subscription.id,
        license1.id,
        null,
        mockAdminId
      )
      await LicenseManagementService.assignLicense(
        subscription.id,
        license2.id,
        null,
        mockAdminId
      )

      const licenses = await LicenseManagementService.getLicensesForTenant(tenant.id)

      expect(licenses).toHaveLength(2)
      expect(licenses.map((l) => l.key)).toContain('outpatient')
      expect(licenses.map((l) => l.key)).toContain('patient-portal')
    })

    it('should return empty array if tenant has no licenses', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'No License Hospital',
          type: 'hospital',
          email: 'nolicense@hospital.com',
          phone: '123-456-7890',
        },
      })

      const licenses = await LicenseManagementService.getLicensesForTenant(tenant.id)

      expect(licenses).toHaveLength(0)
    })
  })

  describe('validateLicenseUsage', () => {
    it('should return true if tenant has the license', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Validated Hospital',
          type: 'hospital',
          email: 'validated@hospital.com',
          phone: '123-456-7890',
        },
      })

      const subscription = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planType: 'basic',
          status: 'active',
          price: 599.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'surgery',
          name: 'Surgery Management',
          category: 'module',
          hasQuantity: false,
        },
      })

      await LicenseManagementService.assignLicense(
        subscription.id,
        licenseType.id,
        null,
        mockAdminId
      )

      const isValid = await LicenseManagementService.validateLicenseUsage(tenant.id, 'surgery')

      expect(isValid).toBe(true)
    })

    it('should return false if tenant does not have the license', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Limited Hospital',
          type: 'hospital',
          email: 'limited@hospital.com',
          phone: '123-456-7890',
        },
      })

      const isValid = await LicenseManagementService.validateLicenseUsage(
        tenant.id,
        'non-existent-license'
      )

      expect(isValid).toBe(false)
    })
  })

  describe('listLicenseTypes', () => {
    it('should return all active license types', async () => {
      await prisma.licenseType.createMany({
        data: [
          {
            key: 'type1',
            name: 'Type 1',
            category: 'module',
            hasQuantity: false,
            isActive: true,
          },
          {
            key: 'type2',
            name: 'Type 2',
            category: 'feature',
            hasQuantity: false,
            isActive: true,
          },
          {
            key: 'type3',
            name: 'Type 3',
            category: 'capacity',
            hasQuantity: true,
            isActive: false, // Inactive
          },
        ],
      })

      const licenseTypes = await LicenseManagementService.listLicenseTypes()

      expect(licenseTypes).toHaveLength(2)
      expect(licenseTypes.every((lt) => lt.isActive)).toBe(true)
    })
  })

  describe('getLicenseUsageStats', () => {
    it('should return usage statistics for all license types', async () => {
      const tenant1 = await prisma.tenant.create({
        data: {
          name: 'Hospital 1',
          type: 'hospital',
          email: 'h1@test.com',
          phone: '123-456-7890',
        },
      })

      const tenant2 = await prisma.tenant.create({
        data: {
          name: 'Hospital 2',
          type: 'hospital',
          email: 'h2@test.com',
          phone: '123-456-7891',
        },
      })

      const sub1 = await prisma.subscription.create({
        data: {
          tenantId: tenant1.id,
          planType: 'professional',
          status: 'active',
          price: 999.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      const sub2 = await prisma.subscription.create({
        data: {
          tenantId: tenant2.id,
          planType: 'professional',
          status: 'active',
          price: 999.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date(),
        },
      })

      const licenseType = await prisma.licenseType.create({
        data: {
          key: 'popular-module',
          name: 'Popular Module',
          category: 'module',
          hasQuantity: false,
        },
      })

      await LicenseManagementService.assignLicense(sub1.id, licenseType.id, null, mockAdminId)
      await LicenseManagementService.assignLicense(sub2.id, licenseType.id, null, mockAdminId)

      const stats = await LicenseManagementService.getLicenseUsageStats()

      const popularModuleStats = stats.find((s) => s.key === 'popular-module')
      expect(popularModuleStats).toBeDefined()
      expect(popularModuleStats?.totalAssignments).toBe(2)
      expect(popularModuleStats?.activeTenants).toBe(2)
    })
  })
})
