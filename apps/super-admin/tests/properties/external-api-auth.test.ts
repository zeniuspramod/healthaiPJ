/**
 * Property-Based Test for External API Authentication Enforcement
 * 
 * **Feature: portal-separation, Property 7: External API authentication enforcement**
 * 
 * Property: For any request to external API endpoints (/api/external/*), the system 
 * SHALL verify authentication tokens before processing the request and reject 
 * unauthenticated requests.
 * 
 * Validates: Requirements 8.3
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { NextRequest } from 'next/server'
import { verifyApiKey, generateApiKey, hashApiKey } from '@/lib/api-auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

describe('Property 7: External API Authentication Enforcement', () => {
  it('should reject requests without API key', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          path: fc.constantFrom(
            '/api/external/tenants/123/licenses',
            '/api/external/tenants/456/integrations',
            '/api/external/tenants/789/features',
            '/api/external/tenants/abc/metrics'
          ),
          method: fc.constantFrom('GET', 'POST'),
        }),
        async (data) => {
          // Create request without API key
          const request = new NextRequest(
            new URL(data.path, 'http://localhost:3000'),
            {
              method: data.method,
            }
          )

          // Verify API key should return null
          const authContext = await verifyApiKey(request)

          // Property: Requests without API key must be rejected
          expect(authContext).toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should reject requests with invalid API key', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          path: fc.constantFrom(
            '/api/external/tenants/123/licenses',
            '/api/external/tenants/456/integrations'
          ),
          invalidKey: fc.string({ minLength: 10, maxLength: 64 }),
        }),
        async (data) => {
          // Create request with invalid API key
          const request = new NextRequest(
            new URL(data.path, 'http://localhost:3000'),
            {
              method: 'GET',
              headers: {
                'x-api-key': data.invalidKey,
              },
            }
          )

          // Verify API key should return null for invalid keys
          const authContext = await verifyApiKey(request)

          // Property: Requests with invalid API key must be rejected
          expect(authContext).toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should accept requests with valid API key', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          tenantName: fc.string({ minLength: 3, maxLength: 50 }),
          email: fc.emailAddress(),
        }),
        async (data) => {
          try {
            // Generate valid API key
            const apiKey = generateApiKey()
            const hashedKey = hashApiKey(apiKey)

            // Create test tenant with API key
            const tenant = await prisma.tenant.create({
              data: {
                name: data.tenantName,
                type: 'clinic',
                email: data.email,
                phone: '1234567890',
                status: 'active',
                tenantApiKey: hashedKey,
              },
            })

            // Create request with valid API key
            const request = new NextRequest(
              new URL(`/api/external/tenants/${tenant.id}/licenses`, 'http://localhost:3000'),
              {
                method: 'GET',
                headers: {
                  'x-api-key': apiKey,
                },
              }
            )

            // Verify API key should return auth context
            const authContext = await verifyApiKey(request)

            // Property: Requests with valid API key must be accepted
            expect(authContext).not.toBeNull()
            expect(authContext?.tenantId).toBe(tenant.id)

            // Cleanup
            await prisma.tenant.delete({ where: { id: tenant.id } })
          } catch (error) {
            // Skip duplicate email errors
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

  it('should reject requests for suspended tenants', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          tenantName: fc.string({ minLength: 3, maxLength: 50 }),
          email: fc.emailAddress(),
        }),
        async (data) => {
          try {
            // Generate valid API key
            const apiKey = generateApiKey()
            const hashedKey = hashApiKey(apiKey)

            // Create suspended tenant
            const tenant = await prisma.tenant.create({
              data: {
                name: data.tenantName,
                type: 'clinic',
                email: data.email,
                phone: '1234567890',
                status: 'suspended', // Suspended status
                tenantApiKey: hashedKey,
              },
            })

            // Create request with valid API key but suspended tenant
            const request = new NextRequest(
              new URL(`/api/external/tenants/${tenant.id}/licenses`, 'http://localhost:3000'),
              {
                method: 'GET',
                headers: {
                  'x-api-key': apiKey,
                },
              }
            )

            // Verify API key should return null for suspended tenants
            const authContext = await verifyApiKey(request)

            // Property: Requests from suspended tenants must be rejected
            expect(authContext).toBeNull()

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

  it('should enforce API key format requirements', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          malformedKey: fc.oneof(
            fc.constant(''),
            fc.constant('short'),
            fc.constant('   '),
            fc.string({ minLength: 1, maxLength: 5 })
          ),
        }),
        async (data) => {
          // Create request with malformed API key
          const request = new NextRequest(
            new URL('/api/external/tenants/123/licenses', 'http://localhost:3000'),
            {
              method: 'GET',
              headers: {
                'x-api-key': data.malformedKey,
              },
            }
          )

          // Verify API key should return null for malformed keys
          const authContext = await verifyApiKey(request)

          // Property: Malformed API keys must be rejected
          expect(authContext).toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })
})
