/**
 * Unit Tests for IntegrationTemplateService
 * 
 * Tests integration template management including:
 * - Creating templates
 * - Updating templates
 * - Assigning integrations to tenants
 * - Revoking integrations
 * - Deprecating templates
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'
import { prisma } from '@/lib/test-db'

describe('IntegrationTemplateService', () => {
  const mockAdminId = 'admin-123'

  beforeEach(async () => {
    // Clear relevant tables
    await prisma.integrationAssignment.deleteMany()
    await prisma.integrationTemplate.deleteMany()
    await prisma.tenant.deleteMany()
    await prisma.auditLog.deleteMany()
  })

  describe('createTemplate', () => {
    it('should create a new integration template', async () => {
      const data = {
        name: 'GPT-4',
        provider: 'OpenAI',
        category: 'LLM',
        description: 'OpenAI GPT-4 integration',
        configSchema: {
          apiKey: { type: 'string', required: true },
          model: { type: 'string', default: 'gpt-4' },
        },
        isPopular: true,
      }

      const template = await IntegrationTemplateService.createTemplate(data, mockAdminId)

      expect(template).toBeDefined()
      expect(template.name).toBe('GPT-4')
      expect(template.provider).toBe('OpenAI')
      expect(template.category).toBe('LLM')
      expect(template.createdBy).toBe(mockAdminId)

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'create_integration_template',
          entityId: template.id,
        },
      })
      expect(auditLog).toBeDefined()
    })

    it('should throw error if template already exists', async () => {
      const data = {
        name: 'SMS Service',
        provider: 'Twilio',
        category: 'SMS',
        description: 'Twilio SMS integration',
        configSchema: {},
      }

      await IntegrationTemplateService.createTemplate(data, mockAdminId)

      await expect(
        IntegrationTemplateService.createTemplate(data, mockAdminId)
      ).rejects.toThrow('An integration template with this provider and name already exists')
    })
  })

  describe('updateTemplate', () => {
    it('should update integration template', async () => {
      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Email Service',
          provider: 'SendGrid',
          category: 'Email',
          description: 'SendGrid email integration',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      const updated = await IntegrationTemplateService.updateTemplate(
        template.id,
        {
          description: 'Updated description',
          isPopular: true,
        },
        mockAdminId
      )

      expect(updated.description).toBe('Updated description')
      expect(updated.isPopular).toBe(true)

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'update_integration_template',
          entityId: template.id,
        },
      })
      expect(auditLog).toBeDefined()
    })

    it('should throw error if template not found', async () => {
      await expect(
        IntegrationTemplateService.updateTemplate(
          'non-existent',
          { description: 'test' },
          mockAdminId
        )
      ).rejects.toThrow('Integration template not found')
    })
  })

  describe('assignIntegration', () => {
    it('should assign integration to tenant', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Hospital',
          type: 'hospital',
          email: 'test@hospital.com',
          phone: '123-456-7890',
        },
      })

      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Payment Gateway',
          provider: 'Stripe',
          category: 'Payment',
          description: 'Stripe payment integration',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      const assignment = await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template.id,
        {
          isShared: false,
          requestsPerDay: 1000,
          rateLimit: 100,
        },
        mockAdminId
      )

      expect(assignment).toBeDefined()
      expect(assignment.tenantId).toBe(tenant.id)
      expect(assignment.templateId).toBe(template.id)
      expect(assignment.requestsPerDay).toBe(1000)

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'assign_integration',
          entityId: assignment.id,
        },
      })
      expect(auditLog).toBeDefined()
    })

    it('should throw error if tenant not found', async () => {
      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Test Integration',
          provider: 'TestProvider',
          category: 'Test',
          description: 'Test',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      await expect(
        IntegrationTemplateService.assignIntegration(
          'non-existent-tenant',
          template.id,
          {},
          mockAdminId
        )
      ).rejects.toThrow('Tenant not found')
    })

    it('should throw error if integration already assigned', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Clinic',
          type: 'clinic',
          email: 'test@clinic.com',
          phone: '123-456-7890',
        },
      })

      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Video Call',
          provider: 'Daily.co',
          category: 'Video',
          description: 'Video call integration',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template.id,
        {},
        mockAdminId
      )

      await expect(
        IntegrationTemplateService.assignIntegration(
          tenant.id,
          template.id,
          {},
          mockAdminId
        )
      ).rejects.toThrow('Integration already assigned to this tenant')
    })
  })

  describe('revokeIntegration', () => {
    it('should revoke integration from tenant', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Test Practice',
          type: 'practice',
          email: 'test@practice.com',
          phone: '123-456-7890',
        },
      })

      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Analytics',
          provider: 'Google',
          category: 'Analytics',
          description: 'Google Analytics integration',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template.id,
        {},
        mockAdminId
      )

      const revoked = await IntegrationTemplateService.revokeIntegration(
        tenant.id,
        template.id,
        'No longer needed',
        mockAdminId
      )

      expect(revoked.revokedAt).toBeDefined()
      expect(revoked.revokedBy).toBe(mockAdminId)
      expect(revoked.revocationReason).toBe('No longer needed')

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'revoke_integration',
        },
      })
      expect(auditLog).toBeDefined()
      expect(auditLog?.severity).toBe('warning')
    })

    it('should throw error if assignment not found', async () => {
      await expect(
        IntegrationTemplateService.revokeIntegration(
          'non-existent-tenant',
          'non-existent-template',
          'test',
          mockAdminId
        )
      ).rejects.toThrow('Integration assignment not found')
    })
  })

  describe('getIntegrationsForTenant', () => {
    it('should return all active integrations for tenant', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Multi-Integration Hospital',
          type: 'hospital',
          email: 'multi@hospital.com',
          phone: '123-456-7890',
        },
      })

      const template1 = await prisma.integrationTemplate.create({
        data: {
          name: 'Integration 1',
          provider: 'Provider1',
          category: 'Category1',
          description: 'Test integration 1',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      const template2 = await prisma.integrationTemplate.create({
        data: {
          name: 'Integration 2',
          provider: 'Provider2',
          category: 'Category2',
          description: 'Test integration 2',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template1.id,
        {},
        mockAdminId
      )
      await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template2.id,
        {},
        mockAdminId
      )

      const integrations = await IntegrationTemplateService.getIntegrationsForTenant(tenant.id)

      expect(integrations).toHaveLength(2)
      expect(integrations.map((i) => i.name)).toContain('Integration 1')
      expect(integrations.map((i) => i.name)).toContain('Integration 2')
    })

    it('should not return revoked integrations', async () => {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Revoked Test Hospital',
          type: 'hospital',
          email: 'revoked@hospital.com',
          phone: '123-456-7890',
        },
      })

      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Revoked Integration',
          provider: 'TestProvider',
          category: 'Test',
          description: 'Test',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      await IntegrationTemplateService.assignIntegration(
        tenant.id,
        template.id,
        {},
        mockAdminId
      )

      await IntegrationTemplateService.revokeIntegration(
        tenant.id,
        template.id,
        'Test revocation',
        mockAdminId
      )

      const integrations = await IntegrationTemplateService.getIntegrationsForTenant(tenant.id)

      expect(integrations).toHaveLength(0)
    })
  })

  describe('listTemplates', () => {
    it('should return all templates', async () => {
      await prisma.integrationTemplate.createMany({
        data: [
          {
            name: 'Template 1',
            provider: 'Provider1',
            category: 'Category1',
            description: 'Test 1',
            configSchema: {},
            createdBy: mockAdminId,
          },
          {
            name: 'Template 2',
            provider: 'Provider2',
            category: 'Category2',
            description: 'Test 2',
            configSchema: {},
            createdBy: mockAdminId,
          },
        ],
      })

      const templates = await IntegrationTemplateService.listTemplates()

      expect(templates).toHaveLength(2)
    })

    it('should filter by category', async () => {
      await prisma.integrationTemplate.createMany({
        data: [
          {
            name: 'LLM Template',
            provider: 'OpenAI',
            category: 'LLM',
            description: 'LLM integration',
            configSchema: {},
            createdBy: mockAdminId,
          },
          {
            name: 'SMS Template',
            provider: 'Twilio',
            category: 'SMS',
            description: 'SMS integration',
            configSchema: {},
            createdBy: mockAdminId,
          },
        ],
      })

      const templates = await IntegrationTemplateService.listTemplates({ category: 'LLM' })

      expect(templates).toHaveLength(1)
      expect(templates[0].category).toBe('LLM')
    })
  })

  describe('deprecateTemplate', () => {
    it('should deprecate integration template', async () => {
      const template = await prisma.integrationTemplate.create({
        data: {
          name: 'Old Integration',
          provider: 'OldProvider',
          category: 'Legacy',
          description: 'Old integration',
          configSchema: {},
          createdBy: mockAdminId,
        },
      })

      const endOfLife = new Date('2025-12-31')
      const deprecated = await IntegrationTemplateService.deprecateTemplate(
        template.id,
        'Outdated technology',
        'new-integration-id',
        endOfLife,
        mockAdminId
      )

      expect(deprecated.isDeprecated).toBe(true)
      expect(deprecated.deprecatedAt).toBeDefined()
      expect(deprecated.deprecationReason).toBe('Outdated technology')
      expect(deprecated.recommendedAlternative).toBe('new-integration-id')
      expect(deprecated.endOfLifeDate).toEqual(endOfLife)

      // Verify audit log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: 'deprecate_integration_template',
          entityId: template.id,
        },
      })
      expect(auditLog).toBeDefined()
      expect(auditLog?.severity).toBe('warning')
    })

    it('should throw error if template not found', async () => {
      await expect(
        IntegrationTemplateService.deprecateTemplate(
          'non-existent',
          'test',
          null,
          null,
          mockAdminId
        )
      ).rejects.toThrow('Integration template not found')
    })
  })
})
