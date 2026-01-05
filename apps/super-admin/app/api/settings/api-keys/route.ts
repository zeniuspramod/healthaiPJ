import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { apiKeyManagementService } from '@/lib/services/api-key-management-service'
import { z } from 'zod'

// Request validation schema
const createAPIKeySchema = z.object({
  label: z.string().optional(),
})

// POST /api/settings/api-keys - Generate new Super Admin API key
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const body = await request.json()
    
    // Validate request body
    const validation = createAPIKeySchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'Invalid request data',
            details: validation.error.issues 
          } 
        },
        { status: 400 }
      )
    }

    const { label } = validation.data
    const session = context.session

    // Generate new Super Admin API key
    const result = await apiKeyManagementService.generateSuperAdminAPIKey(
      session.user.id,
      label
    )

    return NextResponse.json({
      success: true,
      data: {
        keyId: result.keyId,
        key: result.key, // Only returned once
        label: result.label,
        createdAt: result.createdAt,
        expiresAt: result.expiresAt,
      },
    })
  } catch (error) {
    console.error('Error generating Super Admin API key:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to generate API key' 
        } 
      },
      { status: 500 }
    )
  }
})

// GET /api/settings/api-keys - List active Super Admin API keys
export const GET = withSuperAdmin(async (request: Request) => {
  try {
    // Get list of active API keys with usage statistics
    const apiKeys = await apiKeyManagementService.listSuperAdminAPIKeys()
    
    // Get usage statistics for each key
    const keysWithStats = await Promise.all(
      apiKeys.map(async (key) => {
        const stats = await apiKeyManagementService.getAPIKeyUsageStats(key.id)
        return {
          id: key.id,
          label: key.label,
          createdAt: key.createdAt,
          lastUsedAt: key.lastUsedAt,
          expiresAt: key.expiresAt,
          isActive: key.isActive,
          usageCount: key.usageCount,
          stats: {
            totalRequests: stats.totalRequests,
            requestsLast30Days: stats.requestsLast30Days,
            averageRequestsPerDay: stats.averageRequestsPerDay,
          },
        }
      })
    )

    return NextResponse.json({
      success: true,
      data: keysWithStats,
    })
  } catch (error) {
    console.error('Error listing Super Admin API keys:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to list API keys' 
        } 
      },
      { status: 500 }
    )
  }
})
