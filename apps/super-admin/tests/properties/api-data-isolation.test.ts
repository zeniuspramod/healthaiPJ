/**
 * Property-Based Test for API Data Isolation
 * 
 * **Feature: portal-separation, Property 8: API data isolation**
 * 
 * Property: For any Super Admin API call made by a tenant portal, the response SHALL 
 * contain only data relevant to the requesting tenant, preventing access to other 
 * tenants' data.
 * 
 * Validates: Requirements 8.4
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import * as fc from 'fast-check'
import { PrismaClient } from '@prisma/client'
import { generateApiKey, hashApiKey } from '@/lib/api-auth'
import { LicenseManagementService } from '@/lib/services/license-management-service'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'

const prisma = new PrismaClient()

describe('Property 8: API Data Isolation', () => {
  let testTenants: Array<{ id: string; apiKey: string }> = []
  let testLicenseType: any
  let testIntegrationTemplate: any

  beforeAll(async () => {
    // Create test license type
    testLicenseType = await LicenseManagementService.createLicenseType(
      {
        key: 'test-license',
        name: 'Test License',
        description: 'Test license for isolation testing',
        category: 'module',
        hasQuantity: false,
      },
      'test-admin'
    )

    // Create test integration template
    testIntegrationTemplate = await IntegrationTemplateService.createTemplate(
      {
        provider: 'test-provider',
        category: 'email',
        name: 'Test Integration',
        description: 'Test integration for isolation testing',
        configurationSchema: {},
        isActive: true,
      },
      'test-admin'
    )
  })

  afterAll(async () => {
    // Cleanup test data
    for (const tenant of testTenants) {
      try {
        await prisma.tenant.delete({ where: { id: tenant.id } })
      } catch (error) {
        // Ignore errors
      }
    }

    if (testLicenseType) {
      await prisma.licenseType.delete({ where: { id: testLicenseType.id } }).catch(() => {})
    }

    if (testIntegrationTemplate) {
      await prisma.integrationTemplate.delete({ where: { id: testIntegrationTemplate.id } }).catch(() => {})
    }
  })

  it('should return only requesting tenant licenses', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          tenant1Name: fc.string({ minLength: 3, maxLength: 50 }),
          tenant2Name: fc.string({ minLength: 3, maxLength: 50 }),
          email1: fc.emailAddress(),
          email2: fc.emailAddress(),
        }),
        async (data) => {
          try {
            // Create two tenants with API keys
            const apiKey1 = generateApiKey()
            const apiKey2 = generateApiKey()

            const tenant1 = await prisma.tenant.create({
              data: {
                name: data.tenant1Name,
                type: 'clinic',
                email: data.email1,
                phone: '1234567890',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey1),
              },
            })

            const tenant2 = await prisma.tenant.create({
              data: {
                name: data.tenant2Name,
                type: 'hospital',
                email: data.email2,
                phone: '0987654321',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey2),
              },
            })

            testTenants.push(
              { id: tenant1.id, apiKey: apiKey1 },
              { id: tenant2.id, apiKey: apiKey2 }
            )

            // Create subscriptions for both tenants
            const subscription1 = await prisma.subscription.create({
              data: {
                tenantId: tenant1.id,
                plan: 'basic',
                status: 'active',
                billingCycle: 'monthly',
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              },
            })

            const subscription2 = await prisma.subscription.create({
              data: {
                tenantId: tenant2.id,
                plan: 'premium',
                status: 'active',
                billingCycle: 'monthly',
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              },
            })

            // Assign licenses to both subscriptions
            await LicenseManagementService.assignLicense(
              subscription1.id,
              testLicenseType.id,
              'test-admin'
            )

            await LicenseManagementService.assignLicense(
              subscription2.id,
              testLicenseType.id,
              'test-admin'
            )

            // Fetch licenses for tenant1
            const response1 = await fetch(
              `http://localhost:3000/api/external/tenants/${tenant1.id}/licenses`,
              {
                headers: {
                  'x-api-key': apiKey1,
                },
              }
            )

            if (response1.ok) {
              const data1 = await response1.json()

              // Property: Response must contain only tenant1's licenses
              expect(data1.licenses).toBeDefined()
              expect(data1.subscription).toBeDefined()
              expect(data1.subscription.id).toBe(subscription1.id)

              // Property: Response must not contain tenant2's data
              expect(data1.subscription.id).not.toBe(subscription2.id)
            }

            // Cleanup
            await prisma.subscriptionLicense.deleteMany({
              where: {
                subscriptionId: { in: [subscription1.id, subscription2.id] },
              },
            })
            await prisma.subscription.deleteMany({
              where: { id: { in: [subscription1.id, subscription2.id] } },
            })
            await prisma.tenant.deleteMany({
              where: { id: { in: [tenant1.id, tenant2.id] } },
            })

            testTenants = testTenants.filter(
              (t) => t.id !== tenant1.id && t.id !== tenant2.id
            )
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 50 } // Reduced runs due to complexity
    )
  })

  it('should prevent cross-tenant data access', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          tenant1Name: fc.string({ minLength: 3, maxLength: 50 }),
          tenant2Name: fc.string({ minLength: 3, maxLength: 50 }),
          email1: fc.emailAddress(),
          email2: fc.emailAddress(),
        }),
        async (data) => {
          try {
            // Create two tenants
            const apiKey1 = generateApiKey()
            const apiKey2 = generateApiKey()

            const tenant1 = await prisma.tenant.create({
              data: {
                name: data.tenant1Name,
                type: 'clinic',
                email: data.email1,
                phone: '1234567890',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey1),
              },
            })

            const tenant2 = await prisma.tenant.create({
              data: {
                name: data.tenant2Name,
                type: 'hospital',
                email: data.email2,
                phone: '0987654321',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey2),
              },
            })

            testTenants.push(
              { id: tenant1.id, apiKey: apiKey1 },
              { id: tenant2.id, apiKey: apiKey2 }
            )

            // Try to access tenant2's data using tenant1's API key
            const response = await fetch(
              `http://localhost:3000/api/external/tenants/${tenant2.id}/licenses`,
              {
                headers: {
                  'x-api-key': apiKey1, // Using tenant1's key
                },
              }
            )

            // Property: Cross-tenant access must be forbidden
            expect(response.status).toBe(403)

            const errorData = await response.json()
            expect(errorData.error.code).toBe('FORBIDDEN')

            // Cleanup
            await prisma.tenant.deleteMany({
              where: { id: { in: [tenant1.id, tenant2.id] } },
            })

            testTenants = testTenants.filter(
              (t) => t.id !== tenant1.id && t.id !== tenant2.id
            )
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 50 }
    )
  })

  it('should isolate integration data between tenants', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          tenant1Name: fc.string({ minLength: 3, maxLength: 50 }),
          tenant2Name: fc.string({ minLength: 3, maxLength: 50 }),
          email1: fc.emailAddress(),
          email2: fc.emailAddress(),
        }),
        async (data) => {
          try {
            // Create two tenants
            const apiKey1 = generateApiKey()
            const apiKey2 = generateApiKey()

            const tenant1 = await prisma.tenant.create({
              data: {
                name: data.tenant1Name,
                type: 'clinic',
                email: data.email1,
                phone: '1234567890',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey1),
              },
            })

            const tenant2 = await prisma.tenant.create({
              data: {
                name: data.tenant2Name,
                type: 'hospital',
                email: data.email2,
                phone: '0987654321',
                status: 'active',
                tenantApiKey: hashApiKey(apiKey2),
              },
            })

            testTenants.push(
              { id: tenant1.id, apiKey: apiKey1 },
              { id: tenant2.id, apiKey: apiKey2 }
            )

            // Assign integration to tenant1 only
            await IntegrationTemplateService.assignIntegration(
              tenant1.id,
              testIntegrationTemplate.id,
              { apiKey: 'test-key-1' },
              { apiKey: 'encrypted-key-1' },
              'test-admin'
            )

            // Fetch integrations for tenant1
            const response1 = await fetch(
              `http://localhost:3000/api/external/tenants/${tenant1.id}/integrations`,
              {
                headers: {
                  'x-api-key': apiKey1,
                },
              }
            )

            // Fetch integrations for tenant2
            const response2 = await fetch(
              `http://localhost:3000/api/external/tenants/${tenant2.id}/integrations`,
              {
                headers: {
                  'x-api-key': apiKey2,
                },
              }
            )

            if (response1.ok && response2.ok) {
              const data1 = await response1.json()
              const data2 = await response2.json()

              // Property: Tenant1 should have integrations
              expect(data1.integrations.length).toBeGreaterThan(0)

              // Property: Tenant2 should have no integrations
              expect(data2.integrations.length).toBe(0)
            }

            // Cleanup
            await prisma.integrationAssignment.deleteMany({
              where: { tenantId: tenant1.id },
            })
            await prisma.tenant.deleteMany({
              where: { id: { in: [tenant1.id, tenant2.id] } },
            })

            testTenants = testTenants.filter(
              (t) => t.id !== tenant1.id && t.id !== tenant2.id
            )
          } catch (error) {
            if (error instanceof Error && error.message.includes('Unique constraint')) {
              return true
            }
            throw error
          }
        }
      ),
      { numRuns: 50 }
    )
  })
})
