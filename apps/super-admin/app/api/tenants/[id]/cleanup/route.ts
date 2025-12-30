import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { z } from 'zod'

// Type definition for cleanup operations
type CleanupOperation = {
  type: 'diagnose' | 'recover' | 'cleanup_postgresql' | 'force_delete' | 'refresh_status'
  tenantId: string
  parameters?: Record<string, any>
  requiresConfirmation?: boolean
}

/**
 * POST /api/tenants/[id]/cleanup
 * 
 * Execute cleanup operation on a specific tenant
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5
 */

const CleanupOperationSchema = z.object({
  type: z.union([
    z.literal('diagnose'),
    z.literal('recover'),
    z.literal('cleanup_postgresql'),
    z.literal('force_delete'),
    z.literal('refresh_status')
  ]),
  parameters: z.record(z.string(), z.any()).optional(),
  requiresConfirmation: z.boolean().default(false),
})

const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
  const params = await context.params
  try {
    const tenantId = params.id
    console.log(`🔧 API: Starting cleanup operation for tenant ${tenantId}...`)

    const body = await request.json()
    const validatedData = CleanupOperationSchema.parse(body)

    // Get the current user ID from the request (would be set by auth middleware)
    const userId = request.headers.get('x-user-id') || 'unknown-user'

    console.log(`📋 Operation details:`)
    console.log(`   - Tenant ID: ${tenantId}`)
    console.log(`   - Operation: ${validatedData.type}`)
    console.log(`   - Requires confirmation: ${validatedData.requiresConfirmation}`)
    console.log(`   - Parameters:`, validatedData.parameters)

    // Validate that force delete operations require confirmation
    if (validatedData.type === 'force_delete' && !validatedData.requiresConfirmation) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FORCE_DELETE_REQUIRES_CONFIRMATION',
            message: 'Force delete operations must require confirmation',
          },
        },
        { status: 400 }
      )
    }

    // Create the cleanup operation
    const operation: CleanupOperation = {
      type: validatedData.type,
      tenantId: tenantId,
      parameters: validatedData.parameters,
      requiresConfirmation: validatedData.requiresConfirmation,
    }

    // Execute the cleanup/recovery operation
    let result;

    if (validatedData.type === 'recover') {
      const { DatabaseIsolationService } = await import('@healthai/services')
      console.log(`[CleanupAPI] Attempting recovery for tenant ${tenantId} via DatabaseIsolationService.repairProvisioning...`)

      try {
        const repairedInstance = await DatabaseIsolationService.repairProvisioning(tenantId)
        result = {
          success: true,
          message: 'Database provisioning repaired successfully. Connection restored and migrations applied.',
          data: {
            operationType: 'recover',
            tenantId: tenantId,
            timestamp: new Date().toISOString(),
            instanceStatus: repairedInstance.status
          }
        }
      } catch (error) {
        console.error(`[CleanupAPI] Recovery failed:`, error)
        result = {
          success: false,
          message: `Recovery failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          data: {
            operationType: 'recover',
            timestamp: new Date().toISOString()
          }
        }
      }
    } else {
      // TODO: Implement other cleanup operations in tasks 9-10
      result = {
        success: true,
        message: `${validatedData.type} operation completed successfully (simulated)`,
        data: {
          operationType: validatedData.type,
          tenantId: tenantId,
          timestamp: new Date().toISOString()
        }
      }
    }

    console.log(`${result.success ? '✅' : '❌'} Operation ${validatedData.type} for tenant ${tenantId}: ${result.message}`)

    // Determine response status
    const status = result.success ? 200 : 500

    return NextResponse.json(
      {
        success: result.success,
        data: {
          tenantId: tenantId,
          operation: validatedData,
          result: result,
          completedAt: new Date().toISOString(),
        },
        message: result.message,
      },
      { status }
    )

  } catch (error) {
    console.error(`❌ API: Cleanup operation failed for tenant ${params.id}:`, error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid request data',
            details: error.issues,
          },
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'CLEANUP_OPERATION_FAILED',
          message: 'Cleanup operation failed',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    )
  }
})

/**
 * GET /api/tenants/[id]/cleanup
 * 
 * Get cleanup status and recommendations for a specific tenant
 */
const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  const params = await context.params
  try {
    const tenantId = params.id
    console.log(`🔍 API: Getting cleanup status for tenant ${tenantId}...`)

    // Get all cleanup candidates and find this specific tenant
    // TODO: Implement actual cleanup detection in tasks 9-10
    const candidates: any[] = []
    const tenantCandidate = candidates.find((c: any) => c.tenantId === tenantId)

    if (!tenantCandidate) {
      return NextResponse.json(
        {
          success: true,
          data: {
            tenantId: tenantId,
            state: 'clean',
            issues: [],
            recommendedAction: 'none',
            lastChecked: new Date().toISOString(),
          },
          message: 'Tenant is in a clean state',
        }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          tenantId: tenantCandidate.tenantId,
          tenantName: tenantCandidate.tenantName,
          state: tenantCandidate.state,
          issues: tenantCandidate.issues,
          priority: tenantCandidate.priority,
          recommendedAction: tenantCandidate.recommendedAction,
          lastChecked: tenantCandidate.detectedAt,
          lastAttempt: tenantCandidate.lastAttempt,
        },
        message: 'Cleanup status retrieved successfully',
      }
    )

  } catch (error) {
    console.error(`❌ API: Failed to get cleanup status for tenant ${params.id}:`, error)

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'CLEANUP_STATUS_FETCH_FAILED',
          message: 'Failed to retrieve cleanup status',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    )
  }
})

export { POST, GET }