/**
 * API Authentication Middleware
 * 
 * Provides authentication for external API endpoints that are called by
 * tenant and patient portals.
 */

import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@healthai/database'
import crypto from 'crypto'

const prisma = new PrismaClient()

export interface ApiAuthContext {
  tenantId: string
  apiKeyId: string
}

/**
 * Verify API key from request headers
 */
export async function verifyApiKey(request: NextRequest): Promise<ApiAuthContext | null> {
  const apiKey = request.headers.get('x-api-key')

  if (!apiKey) {
    return null
  }

  try {
    // Hash the provided API key
    const hashedKey = crypto
      .createHash('sha256')
      .update(apiKey)
      .digest('hex')

    // Find tenant with matching API key
    const tenant = await prisma.tenant.findFirst({
      where: {
        tenantApiKeyHash: hashedKey,
        status: 'active',
      },
      select: {
        id: true,
        tenantApiKeyHash: true,
      },
    })

    if (!tenant) {
      return null
    }

    return {
      tenantId: tenant.id,
      apiKeyId: tenant.tenantApiKeyHash!,
    }
  } catch (error) {
    console.error('API key verification error:', error)
    return null
  }
}

/**
 * Middleware to protect external API routes
 */
export function withApiAuth(
  handler: (request: NextRequest, context: ApiAuthContext) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const authContext = await verifyApiKey(request)

    if (!authContext) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid or missing API key',
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
          },
        },
        { status: 401 }
      )
    }

    try {
      return await handler(request, authContext)
    } catch (error) {
      console.error('API handler error:', error)
      return NextResponse.json(
        {
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
            timestamp: new Date().toISOString(),
            requestId: crypto.randomUUID(),
          },
        },
        { status: 500 }
      )
    }
  }
}

/**
 * Generate a new API key
 */
export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Hash an API key for storage
 */
export function hashApiKey(apiKey: string): string {
  return crypto
    .createHash('sha256')
    .update(apiKey)
    .digest('hex')
}
