import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { apiKeyManagementService } from '@/lib/services/api-key-management-service'
import { z } from 'zod'

// Request validation schema for PATCH
const updateAPIKeySchema = z.object({
  label: z.string().min(1, 'Label cannot be empty'),
})

// DELETE /api/settings/api-keys/[id] - Revoke Super Admin API key
export const DELETE = withSuperAdmin(async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const { id: keyId } = await params

    if (!keyId) {
      return NextResponse.json(
        { 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'API key ID is required' 
          } 
        },
        { status: 400 }
      )
    }

    // Check if the API key exists and is active
    const apiKeys = await apiKeyManagementService.listSuperAdminAPIKeys()
    const existingKey = apiKeys.find(key => key.id === keyId)

    if (!existingKey) {
      return NextResponse.json(
        { 
          error: { 
            code: 'NOT_FOUND', 
            message: 'API key not found' 
          } 
        },
        { status: 404 }
      )
    }

    if (!existingKey.isActive) {
      return NextResponse.json(
        { 
          error: { 
            code: 'ALREADY_REVOKED', 
            message: 'API key is already revoked' 
          } 
        },
        { status: 400 }
      )
    }

    // Revoke the API key
    await apiKeyManagementService.revokeSuperAdminAPIKey(keyId)

    return NextResponse.json({
      success: true,
      message: 'API key revoked successfully',
    })
  } catch (error) {
    console.error('Error revoking Super Admin API key:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to revoke API key' 
        } 
      },
      { status: 500 }
    )
  }
})

// PATCH /api/settings/api-keys/[id] - Update API key label
export const PATCH = withSuperAdmin(async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const { id: keyId } = await params

    if (!keyId) {
      return NextResponse.json(
        { 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'API key ID is required' 
          } 
        },
        { status: 400 }
      )
    }

    const body = await request.json()
    
    // Validate request body
    const validation = updateAPIKeySchema.safeParse(body)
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

    // Check if the API key exists and is active
    const apiKeys = await apiKeyManagementService.listSuperAdminAPIKeys()
    const existingKey = apiKeys.find(key => key.id === keyId)

    if (!existingKey) {
      return NextResponse.json(
        { 
          error: { 
            code: 'NOT_FOUND', 
            message: 'API key not found' 
          } 
        },
        { status: 404 }
      )
    }

    if (!existingKey.isActive) {
      return NextResponse.json(
        { 
          error: { 
            code: 'INACTIVE_KEY', 
            message: 'Cannot update label of inactive API key' 
          } 
        },
        { status: 400 }
      )
    }

    // Update the API key label
    await apiKeyManagementService.updateAPIKeyLabel(keyId, label)

    return NextResponse.json({
      success: true,
      message: 'API key label updated successfully',
      data: {
        id: keyId,
        label,
      },
    })
  } catch (error) {
    console.error('Error updating Super Admin API key label:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to update API key label' 
        } 
      },
      { status: 500 }
    )
  }
})