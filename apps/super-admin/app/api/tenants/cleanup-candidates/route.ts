import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'

/**
 * GET /api/tenants/cleanup-candidates
 * 
 * Retrieve all tenants that require cleanup attention
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 * 
 * Note: This is a simplified implementation for navigation integration.
 * The full cleanup orchestration service will be implemented in subsequent tasks.
 */
const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    console.log('🔍 API: Getting cleanup candidates...')

    const { prisma } = await import('@/lib/db')

    // Find tenants with potential provisioning issues
    const candidates: any[] = []

    // 1. Find isolated tenants effectively stuck in provisioning
    // (Has databaseInstance but Tenant.dedicatedDatabaseUrl is missing OR instance status is 'provisioning' for > 15 mins)
    const stuckProvisioning = await prisma.tenant.findMany({
      where: {
        deploymentModel: 'isolated',
        databaseInstance: {
          isNot: null
        },
        OR: [
          { dedicatedDatabaseUrl: null },
          {
            databaseInstance: {
              status: 'provisioning',
              createdAt: { // Changed from provisionedAt to createdAt
                lt: new Date(Date.now() - 15 * 60 * 1000) // Older than 15 mins
              }
            }
          }
        ]
      },
      include: {
        databaseInstance: true
      }
    })

    // Map stuck tenants to candidate format
    for (const tenant of stuckProvisioning) {
      if (!tenant.databaseInstance) continue;

      candidates.push({
        tenantId: tenant.id,
        tenantName: tenant.name,
        detectedAt: new Date().toISOString(),
        state: 'stuck', // stuck in provisioning
        issues: [{
          type: 'PROVISIONING_STUCK',
          severity: 'high',
          description: !tenant.dedicatedDatabaseUrl
            ? 'Database instance exists but tenant configuration is missing (Connection failed)'
            : 'Database provisioning has been running for too long',
          detectedAt: new Date().toISOString(),
          autoFixable: true
        }],
        priority: 'high',
        recommendedAction: {
          type: 'recover' // This triggers the repairProvisioning we added
        }
      })
    }

    console.log(`✅ API: Found ${candidates.length} cleanup candidates`)

    return NextResponse.json({
      success: true,
      data: candidates,
      metadata: {
        total: candidates.length,
        byState: {
          partial: 0,
          orphaned: 0,
          failed: 0,
          stuck: candidates.length,
        },
        byPriority: {
          low: 0,
          medium: 0,
          high: candidates.length,
          critical: 0,
        },
        lastScan: new Date().toISOString(),
      },
    })

  } catch (error) {
    console.error('❌ API: Error getting cleanup candidates:', error)

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'CLEANUP_CANDIDATES_FETCH_FAILED',
          message: 'Failed to retrieve cleanup candidates',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    )
  }
})

export { GET }
