import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'
import { Client } from 'pg'

interface DatabaseRecoveryRequest {
  action: 'diagnose' | 'recover' | 'cleanup'
  connectionConfig?: {
    host: string
    port: number
    username: string
    password: string
    ssl?: boolean
  }
}

interface PartialProvisioningState {
  isPartiallyProvisioned: boolean
  postgresqlResourcesExist: boolean
  configurationSaved: boolean
  tenantDatabaseName: string
  tenantUsername: string
  canRecover: boolean
  canCleanup: boolean
  recommendation: 'recover' | 'cleanup' | 'none'
}

// POST /api/tenants/[id]/database/recover - Handle partial provisioning recovery
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body: DatabaseRecoveryRequest = await request.json()

    if (!tenantId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Tenant ID is required' } },
        { status: 400 }
      )
    }

    if (!body.action || !['diagnose', 'recover', 'cleanup'].includes(body.action)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Valid action is required (diagnose, recover, cleanup)' } },
        { status: 400 }
      )
    }

    // Get tenant information
    const { prisma } = await import('@/lib/db')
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
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    if (tenant.deploymentModel !== 'isolated') {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Recovery is only available for isolated deployment model' } },
        { status: 400 }
      )
    }

    const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const tenantUsername = `user_${tenantId.substring(0, 8)}`

    if (body.action === 'diagnose') {
      // Diagnose partial provisioning state
      if (!body.connectionConfig) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Connection configuration is required for diagnosis' } },
          { status: 400 }
        )
      }

      const state = await diagnosePartialProvisioning(
        tenant,
        tenantDatabaseName,
        tenantUsername,
        body.connectionConfig
      )

      return NextResponse.json({
        success: true,
        state,
      })
    }

    if (body.action === 'recover') {
      // Attempt to recover from partial provisioning
      if (!body.connectionConfig) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Connection configuration is required for recovery' } },
          { status: 400 }
        )
      }

      // First diagnose to ensure we can recover
      const state = await diagnosePartialProvisioning(
        tenant,
        tenantDatabaseName,
        tenantUsername,
        body.connectionConfig
      )

      if (!state.canRecover) {
        return NextResponse.json(
          { error: { code: 'RECOVERY_ERROR', message: 'Cannot recover from current state. Consider cleanup instead.' } },
          { status: 400 }
        )
      }

      // Perform recovery
      const recoveryResult = await recoverPartialProvisioning(
        tenantId,
        tenantDatabaseName,
        tenantUsername,
        body.connectionConfig,
        context.session.user.id
      )

      if (recoveryResult.success) {
        return NextResponse.json({
          success: true,
          message: 'Database configuration recovered successfully',
          databaseConfig: recoveryResult.config,
        })
      } else {
        return NextResponse.json(
          { error: { code: 'RECOVERY_ERROR', message: recoveryResult.error } },
          { status: 500 }
        )
      }
    }

    if (body.action === 'cleanup') {
      // Clean up PostgreSQL resources
      if (!body.connectionConfig) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Connection configuration is required for cleanup' } },
          { status: 400 }
        )
      }

      const cleanupResult = await cleanupPostgreSQLResources(
        tenantDatabaseName,
        tenantUsername,
        body.connectionConfig
      )

      if (cleanupResult.success) {
        return NextResponse.json({
          success: true,
          message: 'PostgreSQL resources cleaned up successfully',
        })
      } else {
        return NextResponse.json(
          { error: { code: 'CLEANUP_ERROR', message: cleanupResult.error } },
          { status: 500 }
        )
      }
    }

    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Invalid action' } },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error in database recovery:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to process recovery request' } },
      { status: 500 }
    )
  }
})

// Helper function to diagnose partial provisioning state
async function diagnosePartialProvisioning(
  tenant: any,
  tenantDatabaseName: string,
  tenantUsername: string,
  connectionConfig: any
): Promise<PartialProvisioningState> {
  const configurationSaved = !!(tenant.databaseHost || tenant.dedicatedDatabaseUrl)
  
  let postgresqlResourcesExist = false
  let canRecover = false
  let canCleanup = false

  try {
    const adminClient = new Client({
      host: connectionConfig.host,
      port: connectionConfig.port,
      user: connectionConfig.username,
      password: connectionConfig.password,
      database: 'postgres',
      ssl: connectionConfig.ssl ?? true,
    })

    await adminClient.connect()

    // Check if database exists
    const dbResult = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [tenantDatabaseName]
    )
    const databaseExists = dbResult.rows.length > 0

    // Check if user exists
    const userResult = await adminClient.query(
      `SELECT 1 FROM pg_roles WHERE rolname = $1`,
      [tenantUsername]
    )
    const userExists = userResult.rows.length > 0

    await adminClient.end()

    postgresqlResourcesExist = databaseExists && userExists
    canRecover = postgresqlResourcesExist && !configurationSaved
    canCleanup = postgresqlResourcesExist
  } catch (error) {
    console.error('Failed to check PostgreSQL resources:', error)
  }

  const isPartiallyProvisioned = postgresqlResourcesExist && !configurationSaved

  let recommendation: 'recover' | 'cleanup' | 'none' = 'none'
  if (isPartiallyProvisioned) {
    recommendation = 'recover' // Try recovery first
  } else if (postgresqlResourcesExist && configurationSaved) {
    recommendation = 'none' // Already fully provisioned
  } else if (postgresqlResourcesExist && !configurationSaved) {
    recommendation = 'cleanup' // Clean up and start fresh
  }

  return {
    isPartiallyProvisioned,
    postgresqlResourcesExist,
    configurationSaved,
    tenantDatabaseName,
    tenantUsername,
    canRecover,
    canCleanup,
    recommendation,
  }
}

// Helper function to recover from partial provisioning
async function recoverPartialProvisioning(
  tenantId: string,
  tenantDatabaseName: string,
  tenantUsername: string,
  connectionConfig: any,
  superAdminUserId: string
): Promise<{ success: boolean; config?: any; error?: string }> {
  try {
    // Generate new password for the tenant user
    const crypto = require('crypto')
    const newTenantPassword = crypto.randomBytes(32).toString('base64').slice(0, 32)

    // Update PostgreSQL user password
    const adminClient = new Client({
      host: connectionConfig.host,
      port: connectionConfig.port,
      user: connectionConfig.username,
      password: connectionConfig.password,
      database: 'postgres',
      ssl: connectionConfig.ssl ?? true,
    })

    await adminClient.connect()

    const escapedPassword = newTenantPassword.replace(/'/g, "''")
    await adminClient.query(`ALTER USER "${tenantUsername}" WITH PASSWORD '${escapedPassword}'`)

    await adminClient.end()

    // Save configuration using the existing service
    const tenantConfig = {
      host: connectionConfig.host,
      port: connectionConfig.port,
      database: tenantDatabaseName,
      username: tenantUsername,
      password: newTenantPassword,
      ssl: connectionConfig.ssl ?? true,
    }

    await DatabaseConfigurationService.saveConfiguration(
      tenantId,
      tenantConfig,
      superAdminUserId
    )

    // Test the recovered connection
    const testResult = await DatabaseConfigurationService.testConnection(tenantConfig)
    if (!testResult.success) {
      throw new Error(`Connection test failed: ${testResult.error}`)
    }

    return {
      success: true,
      config: {
        host: tenantConfig.host,
        port: tenantConfig.port,
        database: tenantConfig.database,
        username: tenantConfig.username,
        // Don't return password
      },
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

// Helper function to clean up PostgreSQL resources
async function cleanupPostgreSQLResources(
  tenantDatabaseName: string,
  tenantUsername: string,
  connectionConfig: any
): Promise<{ success: boolean; error?: string }> {
  try {
    const adminClient = new Client({
      host: connectionConfig.host,
      port: connectionConfig.port,
      user: connectionConfig.username,
      password: connectionConfig.password,
      database: 'postgres',
      ssl: connectionConfig.ssl ?? true,
    })

    await adminClient.connect()

    // Terminate connections to the database
    try {
      await adminClient.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [tenantDatabaseName])
    } catch (error) {
      // Ignore errors if database doesn't exist
    }

    // Drop database if exists
    try {
      await adminClient.query(`DROP DATABASE IF EXISTS "${tenantDatabaseName}"`)
    } catch (error) {
      console.error('Failed to drop database:', error)
    }

    // Drop user if exists
    try {
      await adminClient.query(`DROP USER IF EXISTS "${tenantUsername}"`)
    } catch (error) {
      console.error('Failed to drop user:', error)
    }

    await adminClient.end()

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}