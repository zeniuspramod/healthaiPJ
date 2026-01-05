import { NextRequest, NextResponse } from 'next/server'
import { AuditService } from '@healthai/services'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

/**
 * Enhanced tenant diagnostics endpoint for pre-deletion analysis
 * Requirements: 2.1 - Add pre-deletion diagnostics using existing check-tenant-database-state.js script
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: tenantId } = await params
    const body = await request.json()
    const { includePostgreSQLCheck = false } = body

    console.log(`🔍 Running enhanced diagnostics for tenant ${tenantId}`)

    // Get tenant information
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true,
        databasePassword: true,
        databaseSSL: true,
        dedicatedDatabaseUrl: true,
        databaseInstance: true,
        createdAt: true,
        updatedAt: true,
      }
    })

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      )
    }

    // Initialize diagnostic result
    const diagnosticResult = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel || 'shared',
      databaseConfigured: false,
      databaseConnectable: false,
      postgresqlResourcesExist: false,
      state: 'clean' as 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck',
      issues: [] as Array<{
        type: string
        severity: 'warning' | 'error' | 'critical'
        description: string
        autoFixable: boolean
      }>,
      recommendations: [] as Array<{
        type: string
        description: string
        automated: boolean
        riskLevel: 'low' | 'medium' | 'high'
      }>,
      lastChecked: new Date()
    }

    // Skip database checks for shared deployment
    if (tenant.deploymentModel !== 'isolated') {
      diagnosticResult.state = 'clean'
      diagnosticResult.recommendations.push({
        type: 'none',
        description: 'Shared deployment - no database configuration needed',
        automated: false,
        riskLevel: 'low'
      })

      return NextResponse.json(diagnosticResult)
    }

    // Check database configuration completeness
    const hasPartialConfig = !!(tenant.databaseHost || tenant.databasePassword || tenant.dedicatedDatabaseUrl)
    const hasCompleteConfig = !!(tenant.databaseHost && tenant.databasePort && tenant.databaseName && tenant.databaseUsername)

    diagnosticResult.databaseConfigured = hasCompleteConfig

    // Analyze configuration state
    if (!hasPartialConfig) {
      // Clean state - ready for provisioning
      diagnosticResult.state = 'clean'
      diagnosticResult.recommendations.push({
        type: 'provision',
        description: 'Ready for database provisioning',
        automated: true,
        riskLevel: 'low'
      })
    } else if (hasPartialConfig && !hasCompleteConfig) {
      // Partial configuration detected
      diagnosticResult.state = 'partial'
      diagnosticResult.issues.push({
        type: 'failed_provisioning',
        severity: 'warning',
        description: 'Partial database configuration detected - likely failed provisioning',
        autoFixable: true
      })
      diagnosticResult.recommendations.push({
        type: 'cleanup',
        description: 'Run cleanup script to reset state or attempt recovery',
        automated: true,
        riskLevel: 'low'
      })
    } else if (hasCompleteConfig) {
      // Complete configuration - assume connected for now
      // TODO: Implement actual connection validation in tasks 9-10
      diagnosticResult.databaseConnectable = true
      diagnosticResult.state = 'clean'

      if (!tenant.dedicatedDatabaseUrl) {
        diagnosticResult.issues.push({
          type: 'database_config_mismatch',
          severity: 'warning',
          description: 'Missing encrypted connection string',
          autoFixable: true
        })
      }
    }

    // Check for database instance record mismatch
    if (tenant.databaseInstance && !tenant.databaseHost) {
      diagnosticResult.state = 'orphaned'
      diagnosticResult.issues.push({
        type: 'database_config_mismatch',
        severity: 'warning',
        description: 'Database instance record exists but tenant configuration is missing',
        autoFixable: true
      })
    } else if (tenant.databaseHost && !tenant.databaseInstance) {
      diagnosticResult.issues.push({
        type: 'database_config_mismatch',
        severity: 'warning',
        description: 'Tenant configuration exists but database instance record is missing',
        autoFixable: true
      })
    }

    // Optional PostgreSQL resource check
    // TODO: Implement actual PostgreSQL resource detection in tasks 9-10
    if (includePostgreSQLCheck && hasCompleteConfig) {
      diagnosticResult.postgresqlResourcesExist = false // Assume no orphaned resources for now
    }

    // Check configuration history for patterns
    try {
      const recentHistory = await prisma.databaseConfigHistory.findMany({
        where: { tenantId: tenantId },
        orderBy: { timestamp: 'desc' },
        take: 5
      })

      const failedAttempts = recentHistory.filter(h =>
        h.action.includes('failed') || h.action.includes('error')
      ).length

      if (failedAttempts >= 3) {
        diagnosticResult.state = 'stuck'
        diagnosticResult.issues.push({
          type: 'stuck_deletion',
          severity: 'error',
          description: `Multiple failed attempts detected (${failedAttempts} recent failures)`,
          autoFixable: false
        })
        diagnosticResult.recommendations.push({
          type: 'force_delete',
          description: 'Consider force deletion with manual cleanup',
          automated: false,
          riskLevel: 'high'
        })
      }
    } catch (error) {
      console.warn('Could not check configuration history:', error)
    }

    // Log diagnostic operation
    // Log diagnostic operation
    const session = await getCurrentUser()
    const adminId = session?.user?.id

    if (adminId) {
      try {
        await AuditService.logSuperAdminAction(
          adminId,
          'tenant_diagnostics',
          'tenant',
          tenantId,
          {
            afterState: {
              state: diagnosticResult.state,
              issuesCount: diagnosticResult.issues.length,
              includePostgreSQLCheck
            },
            severity: diagnosticResult.state === 'failed' || diagnosticResult.state === 'stuck' ? 'warning' : 'info'
          }
        )
      } catch (auditError) {
        console.warn('Failed to log diagnostic audit:', auditError)
      }
    } else {
      console.warn('Skipping diagnostic audit log: No authenticated user found')
    }

    console.log(`✅ Diagnostics completed for tenant ${tenantId}: state=${diagnosticResult.state}, issues=${diagnosticResult.issues.length}`)

    return NextResponse.json(diagnosticResult)

  } catch (error) {
    console.error('Diagnostics endpoint error:', error)

    return NextResponse.json(
      {
        error: 'Diagnostics failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}