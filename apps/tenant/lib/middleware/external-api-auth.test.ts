import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit } from './external-api-auth'

// Mock environment variables
const mockEnv = {
  SUPER_ADMIN_API_KEY: 'test-super-admin-key',
  PATIENT_PORTAL_API_KEY: 'test-patient-portal-key',
  NODE_ENV: 'test'
}

describe('External API Authentication', () => {
  beforeEach(() => {
    // Reset environment variables
    vi.stubEnv('SUPER_ADMIN_API_KEY', mockEnv.SUPER_ADMIN_API_KEY)
    vi.stubEnv('PATIENT_PORTAL_API_KEY', mockEnv.PATIENT_PORTAL_API_KEY)
    vi.stubEnv('NODE_ENV', mockEnv.NODE_ENV)
    
    // Clear console logs
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('protectExternalApiRoute', () => {
    it('should reject requests without API key', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage')
      const response = await handler(request)
      
      expect(response.status).toBe(401)
      
      const body = await response.json()
      expect(body.error.code).toBe('UNAUTHORIZED')
      expect(body.error.message).toContain('Missing API key')
    })

    it('should reject requests with invalid API key', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'Authorization': 'Bearer invalid-key'
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(401)
      
      const body = await response.json()
      expect(body.error.code).toBe('UNAUTHORIZED')
      expect(body.error.message).toContain('Invalid API key')
    })

    it('should accept requests with valid super admin API key', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        expect(context.authenticatedCaller).toBe('super-admin')
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'Authorization': `Bearer ${mockEnv.SUPER_ADMIN_API_KEY}`
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(200)
    })

    it('should accept requests with valid patient portal API key', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        expect(context.authenticatedCaller).toBe('patient-portal')
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'X-API-Key': mockEnv.PATIENT_PORTAL_API_KEY
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(200)
    })

    it('should handle handler errors gracefully', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        throw new Error('Test error')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'Authorization': `Bearer ${mockEnv.SUPER_ADMIN_API_KEY}`
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(500)
      
      const body = await response.json()
      expect(body.error.code).toBe('INTERNAL_ERROR')
    })
  })

  describe('requireCaller', () => {
    it('should allow access for authorized caller', async () => {
      const handler = protectExternalApiRoute(
        requireCaller(['super-admin'])(async (request, context) => {
          return new Response('OK')
        })
      )

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'Authorization': `Bearer ${mockEnv.SUPER_ADMIN_API_KEY}`
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(200)
    })

    it('should deny access for unauthorized caller', async () => {
      const handler = protectExternalApiRoute(
        requireCaller(['super-admin'])(async (request, context) => {
          return new Response('OK')
        })
      )

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'X-API-Key': mockEnv.PATIENT_PORTAL_API_KEY
        }
      })
      
      const response = await handler(request)
      
      expect(response.status).toBe(403)
      
      const body = await response.json()
      expect(body.error.code).toBe('FORBIDDEN')
      expect(body.error.message).toContain('super-admin')
    })
  })

  describe('API key extraction', () => {
    it('should extract API key from Authorization header', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        expect(context.authenticatedCaller).toBe('super-admin')
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'Authorization': `Bearer ${mockEnv.SUPER_ADMIN_API_KEY}`
        }
      })
      
      const response = await handler(request)
      expect(response.status).toBe(200)
    })

    it('should extract API key from X-API-Key header', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        expect(context.authenticatedCaller).toBe('super-admin')
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage', {
        headers: {
          'X-API-Key': mockEnv.SUPER_ADMIN_API_KEY
        }
      })
      
      const response = await handler(request)
      expect(response.status).toBe(200)
    })
  })

  describe('Error response format', () => {
    it('should return standardized error response', async () => {
      const handler = protectExternalApiRoute(async (request, context) => {
        return new Response('OK')
      })

      const request = new NextRequest('http://localhost:3001/api/external/metrics/usage')
      const response = await handler(request)
      
      expect(response.status).toBe(401)
      
      const body = await response.json()
      expect(body).toHaveProperty('error')
      expect(body.error).toHaveProperty('code')
      expect(body.error).toHaveProperty('message')
      expect(body.error).toHaveProperty('timestamp')
      expect(body.error).toHaveProperty('requestId')
      
      expect(body.error.code).toBe('UNAUTHORIZED')
      expect(typeof body.error.timestamp).toBe('string')
      expect(typeof body.error.requestId).toBe('string')
    })
  })
})
