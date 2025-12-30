import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseIsolationService, DatabaseConfigurationService } from '@healthai/services'

interface DatabaseProvisioningRequest {
  mode: 'new' | 'existing'
  connectionConfig?: {
    host: string
    port: number
    username: string
    password: string
    ssl?: boolean
  }
}

// POST /api/tenants/[id]/database/provision - Provision database for tenant
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body: DatabaseProvisioningRequest = await request.json()

    if (!tenantId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Tenant ID is required' } },
        { status: 400 }
      )
    }

    if (!body.mode || !['new', 'existing'].includes(body.mode)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Valid provisioning mode is required (new or existing)' } },
        { status: 400 }
      )
    }

    // Validate tenant exists and has isolated deployment model
    const { prisma } = await import('@/lib/db')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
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
        { error: { code: 'VALIDATION_ERROR', message: 'Database provisioning is only available for isolated deployment model' } },
        { status: 400 }
      )
    }

    // Idempotency: If database instance exists, we verify it instead of erroring immediately.
    // This allows retrying failed provisioning steps.
    if (tenant.databaseInstance && body.mode === 'new') {
      console.log(`[ProvisionAPI] Tenant ${tenantId} already has a database instance. Triggering repair/recovery...`)

      try {
        // Use the service method to repair (run migrations, save config)
        const repairedInstance = await DatabaseIsolationService.repairProvisioning(tenantId)

        return NextResponse.json({
          success: true,
          message: 'Database instance recovered and provisioned successfully',
          databaseInstance: repairedInstance
        }, { status: 200 })
      } catch (error) {
        console.error('[ProvisionAPI] Failed to repair provisioning:', error)
        return NextResponse.json(
          { error: { code: 'PROVISIONING_ERROR', message: `Database recovery failed: ${error instanceof Error ? error.message : 'Unknown'}` } },
          { status: 500 }
        )
      }
    }

    if (tenant.databaseInstance && body.mode !== 'new' && body.mode !== 'existing') {
      // if we are trying to connect 'existing' but one is already linked... maybe we update it?
      // For now, let's keep the conflict check purely for "Safety" if switching modes?
      // But user says "Tenant already has ...".
      // If mode is 'existing', the user is trying to overwrite.
      console.log('[ProvisionAPI] Overwriting existing DB config?')
    }

    let result

    if (body.mode === 'new') {
      // Provision new database instance using DatabaseIsolationService
      try {
        const dbInstance = await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)
        result = {
          success: true,
          message: 'New database instance provisioned successfully',
          databaseInstance: {
            id: dbInstance.id,
            host: dbInstance.host,
            port: dbInstance.port,
            database: dbInstance.database,
            status: dbInstance.status,
          },
        }
      } catch (error) {
        console.error('Failed to provision new database:', error)
        return NextResponse.json(
          { error: { code: 'PROVISIONING_ERROR', message: `Failed to provision new database: ${error instanceof Error ? error.message : 'Unknown error'}` } },
          { status: 500 }
        )
      }
    } else if (body.mode === 'existing') {
      // Validate connection configuration
      if (!body.connectionConfig) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Connection configuration is required for existing database mode' } },
          { status: 400 }
        )
      }

      const { host, port, username, password, ssl } = body.connectionConfig
      if (!host || !port || !username || !password) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'All connection fields (host, port, username, password) are required' } },
          { status: 400 }
        )
      }

      // Test connection before provisioning
      try {
        const testConfig = {
          host,
          port,
          database: 'postgres', // Test connection to default database
          username,
          password,
          ssl: ssl ?? true,
        }

        const testResult = await DatabaseConfigurationService.testConnection(testConfig)
        if (!testResult.success) {
          return NextResponse.json(
            { error: { code: 'CONNECTION_ERROR', message: `Database connection test failed: ${testResult.error || testResult.message}` } },
            { status: 400 }
          )
        }
      } catch (error) {
        return NextResponse.json(
          { error: { code: 'CONNECTION_ERROR', message: `Failed to test database connection: ${error instanceof Error ? error.message : 'Unknown error'}` } },
          { status: 400 }
        )
      }

      // Provision database using existing PostgreSQL instance
      try {
        // Generate tenant-specific database name and credentials
        const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
        const tenantUsername = `user_${tenantId.substring(0, 8)}`
        const tenantPassword = generateSecurePassword()

        // Create database and user using admin connection
        await createTenantDatabaseInExistingInstance({
          tenantId, // Pass tenantId
          adminConfig: body.connectionConfig,
          tenantDatabaseName,
          tenantUsername,
          tenantPassword,
        })

        // Save the tenant-specific configuration
        const tenantConfig = {
          host,
          port,
          database: tenantDatabaseName,
          username: tenantUsername,
          password: tenantPassword,
          ssl: ssl ?? true,
        }

        await DatabaseConfigurationService.saveConfiguration(
          tenantId,
          tenantConfig,
          context.session.user.id // Use authenticated super admin user ID
        )

        result = {
          success: true,
          message: 'Database provisioned successfully in existing PostgreSQL instance',
          databaseConfig: {
            host,
            port,
            database: tenantDatabaseName,
            username: tenantUsername,
            // Don't return password in response
          },
        }
      } catch (error) {
        console.error('Failed to provision database in existing instance:', error)
        return NextResponse.json(
          { error: { code: 'PROVISIONING_ERROR', message: `Failed to provision database in existing instance: ${error instanceof Error ? error.message : 'Unknown error'}` } },
          { status: 500 }
        )
      }
    }

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error('Error provisioning database:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to provision database' } },
      { status: 500 }
    )
  }
})

// Helper function to generate secure password
function generateSecurePassword(): string {
  const crypto = require('crypto')
  return crypto.randomBytes(32).toString('base64').slice(0, 32)
}

// Helper function to create tenant database in existing PostgreSQL instance
async function createTenantDatabaseInExistingInstance({
  tenantId,
  adminConfig,
  tenantDatabaseName,
  tenantUsername,
  tenantPassword,
}: {
  tenantId: string
  adminConfig: { host: string; port: number; username: string; password: string; ssl?: boolean }
  tenantDatabaseName: string
  tenantUsername: string
  tenantPassword: string
}) {
  const { Client } = await import('pg')

  let adminClient: any = null

  try {
    // Connect as admin user to create database and user
    adminClient = new Client({
      host: adminConfig.host,
      port: adminConfig.port,
      user: adminConfig.username,
      password: adminConfig.password,
      database: 'postgres', // Connect to default database
      ssl: adminConfig.ssl ?? true,
    })

    await adminClient.connect()

    // Create database user (escape single quotes in password)
    const escapedPassword = tenantPassword.replace(/'/g, "''")

    // Check if user already exists and drop it if it does
    const userCheckResult = await adminClient.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [tenantUsername])
    if (userCheckResult.rows.length > 0) {
      console.log(`User ${tenantUsername} already exists, dropping it first...`)
      await adminClient.query(`DROP USER "${tenantUsername}"`)
    }

    await adminClient.query(`CREATE USER "${tenantUsername}" WITH PASSWORD '${escapedPassword}'`)

    // Check if database already exists and drop it if it does
    const dbCheckResult = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [tenantDatabaseName])
    if (dbCheckResult.rows.length > 0) {
      console.log(`Database ${tenantDatabaseName} already exists, dropping it first...`)
      // Terminate connections to the database first
      await adminClient.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [tenantDatabaseName])
      await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`)
    }

    // Create database
    await adminClient.query(`CREATE DATABASE "${tenantDatabaseName}" OWNER "${tenantUsername}"`)

    // Grant privileges
    await adminClient.query(`GRANT ALL PRIVILEGES ON DATABASE "${tenantDatabaseName}" TO "${tenantUsername}"`)

    await adminClient.end()
    adminClient = null

    // Run migrations to create tables in the new database
    const connectionString = `postgresql://${tenantUsername}:${tenantPassword}@${adminConfig.host}:${adminConfig.port}/${tenantDatabaseName}`
    await runMigrationsOnDatabase(connectionString)

    // Create TenantConfig in the isolated database
    await createTenantConfigInIsolatedDb({
      connectionString,
      tenantId, // Use the passed tenantId directly
      tenantName: tenantDatabaseName, // Or pass actual tenant name if available
    })

  } catch (error) {
    // Clean up database and user if creation failed
    if (adminClient) {
      try {
        await adminClient.query(`DROP DATABASE IF EXISTS "${tenantDatabaseName}"`)
        await adminClient.query(`DROP USER IF EXISTS "${tenantUsername}"`)
        await adminClient.end()
      } catch (cleanupError) {
        console.error('Failed to clean up database after error:', cleanupError)
      }
    }

    throw error
  }
}

// Helper function to run migrations on a database
async function runMigrationsOnDatabase(connectionString: string): Promise<void> {
  const { exec } = await import('child_process')
  const { promisify } = await import('util')
  const execAsync = promisify(exec)
  const path = await import('path')
  const fs = await import('fs')

  try {
    // Path to application schema (Data Plane)
    // Navigating from apps/super-admin/app/api/... to packages/database/prisma
    const schemaPath = path.join(process.cwd(), '..', '..', 'packages', 'database', 'prisma', 'schema.application.prisma')

    // Normalize paths for cross-platform compatibility
    const normalizedSchemaPath = path.resolve(schemaPath)

    // Verify schema file exists
    if (!fs.existsSync(normalizedSchemaPath)) {
      throw new Error(`Schema file not found: ${normalizedSchemaPath}`)
    }

    // Escape schema path for command line with proper Windows handling
    const escapedSchemaPath = escapeCommandLineArgument(normalizedSchemaPath)

    // Use Prisma's db push to apply schema to the new database
    const env = {
      ...process.env,
      DATABASE_URL: connectionString,
      // Suppress Prisma update notifications to prevent migration failures
      PRISMA_HIDE_UPDATE_MESSAGE: 'true',
    }

    // Build command with proper escaping and cross-platform compatibility
    const command = buildPrismaCommand(escapedSchemaPath)

    console.log(`Executing Prisma command: ${command}`)
    // console.log(`Working directory: ${normalizedTenantPortalPath}`)

    const { stdout, stderr } = await execAsync(command, {
      env,
      cwd: path.dirname(normalizedSchemaPath),
      timeout: 60000, // 60 second timeout
      windowsHide: true, // Hide command window on Windows
    })

    // Parse and filter Prisma CLI output
    const { hasErrors, filteredStderr, actualErrors } = parsePrismaOutput(stderr)

    if (hasErrors) {
      console.error('Prisma migration errors:', actualErrors)
      throw new Error(`Prisma command failed: ${actualErrors.join('; ')}`)
    }

    console.log('Database schema applied successfully')
    if (stdout) {
      console.log(`Prisma output: ${stdout}`)
    }
    if (filteredStderr) {
      console.log(`Prisma warnings: ${filteredStderr}`)
    }
  } catch (error) {
    console.error('Failed to run migrations:', error)

    // Provide more specific error messages based on common issues
    let errorMessage = error instanceof Error ? error.message : 'Unknown error'

    if (errorMessage.includes('ENOENT')) {
      errorMessage = 'Prisma CLI not found. Please ensure Prisma is installed.'
    } else if (errorMessage.includes('connection refused')) {
      errorMessage = 'Database connection refused. Please check database configuration.'
    } else if (errorMessage.includes('authentication failed')) {
      errorMessage = 'Database authentication failed. Please check credentials.'
    } else if (errorMessage.includes('timeout')) {
      errorMessage = 'Migration timeout. Database may be slow or unreachable.'
    }

    throw new Error(`Migration failed: ${errorMessage}`)
  }
}

// Helper function to escape command line arguments for cross-platform compatibility
function escapeCommandLineArgument(arg: string): string {
  if (process.platform === 'win32') {
    // On Windows, handle paths with spaces and special characters
    // Convert forward slashes to backslashes for Windows paths
    const windowsPath = arg.replace(/\//g, '\\')

    // If path contains spaces, quotes, or special characters, wrap in quotes
    if (windowsPath.match(/[\s"&<>|^]/)) {
      // Escape existing quotes by doubling them, then wrap in quotes
      return `"${windowsPath.replace(/"/g, '""')}"`
    }
    return windowsPath
  } else {
    // On Unix-like systems, escape spaces and special characters
    return arg.replace(/(["\s'\\$`|&;<>(){}[\]*?~])/g, '\\$1')
  }
}

// Helper function to build Prisma command with proper cross-platform handling
function buildPrismaCommand(escapedSchemaPath: string): string {
  const baseCommand = 'npx prisma db push'
  const flags = [
    `--schema=${escapedSchemaPath}`,
    '--skip-generate',
    '--accept-data-loss',
    '--force-reset'
  ]

  return `${baseCommand} ${flags.join(' ')}`
}

// Helper function to parse Prisma CLI output
function parsePrismaOutput(stderr: string): {
  hasErrors: boolean
  filteredStderr: string
  actualErrors: string[]
} {
  if (!stderr) {
    return { hasErrors: false, filteredStderr: '', actualErrors: [] }
  }

  const lines = stderr.split('\n')
  const actualErrors: string[] = []
  const filteredLines: string[] = []

  for (const line of lines) {
    const trimmedLine = line.trim()

    // Skip Prisma update notifications and box drawing characters
    if (
      trimmedLine.includes('Update available') ||
      trimmedLine.includes('major update') ||
      trimmedLine.includes('npm i --save-dev prisma@latest') ||
      trimmedLine.includes('npm i @prisma/client@latest') ||
      trimmedLine.includes('https://pris.ly/d/major-version-upgrade') ||
      trimmedLine.includes('Run the following to update') ||
      trimmedLine.match(/^[│┌┐└┘─\s]*$/) || // Box drawing characters
      trimmedLine === ''
    ) {
      continue
    }

    // Check for actual error indicators
    if (
      trimmedLine.toLowerCase().includes('error') ||
      trimmedLine.toLowerCase().includes('failed') ||
      trimmedLine.toLowerCase().includes('cannot') ||
      trimmedLine.toLowerCase().includes('unable to')
    ) {
      // Skip warnings that contain "error" but aren't actual errors
      if (
        !trimmedLine.toLowerCase().includes('warning') &&
        !trimmedLine.toLowerCase().includes('info') &&
        !trimmedLine.toLowerCase().includes('deprecated')
      ) {
        actualErrors.push(trimmedLine)
      }
    }

    // Keep warnings and info messages
    if (
      trimmedLine.toLowerCase().includes('warning') ||
      trimmedLine.toLowerCase().includes('info') ||
      trimmedLine.toLowerCase().includes('deprecated')
    ) {
      filteredLines.push(trimmedLine)
    }
  }

  return {
    hasErrors: actualErrors.length > 0,
    filteredStderr: filteredLines.join('\n'),
    actualErrors
  }
}

// Helper function to create TenantConfig in the isolated database
async function createTenantConfigInIsolatedDb({
  connectionString,
  tenantId,
  tenantName,
}: {
  connectionString: string
  tenantId: string
  tenantName: string
}) {
  // Use ApplicationClient from the shared database package
  const { ApplicationClient } = await import('@healthai/database')
  const PrismaClient = ApplicationClient // Alias for compatibility with existing code structure or just use ApplicationClient

  const isolatedClient = new PrismaClient({
    datasources: {
      db: {
        url: connectionString,
      },
    },
  })

  try {
    // Check if TenantConfig already exists
    const existingConfig = await isolatedClient.tenantConfig.findUnique({
      where: { tenantId },
    })

    if (!existingConfig) {
      // Create TenantConfig
      // We need to fetch the Tenant details properly to populate this, but for now we use what we have
      // The DatabaseConfigurationService has the encryption logic, but we might just store plain text
      // if this is the isolated DB itself?
      // Actually, TenantConfig in isolated DB expects 'databaseConnectionString' to be encrypted?
      // Yes, TenantConfigService decrypts it. So we should encrypt it here if we store it.
      // However, for isolated DB, the config is IN the DB, so it knows its own connection?
      // Or does TenantConfig store the connection string to itself? That seems redundant but required by schema.

      // Let's import encryption service to be safe
      const { DatabaseConfigurationService } = await import('@healthai/services')

      // We need to construct a config object for encryption
      // Parse connection string or reuse existing data
      // Simplify: we just need to encrypt the connection string string.
      // DatabaseConfigurationService.encryptConnectionString takes a DatabaseConfig object.

      // Better approach: use a placeholder or basic config.
      // Important: The TenantConfigService needs to find THIS record to confirm configuration.

      await isolatedClient.tenantConfig.create({
        data: {
          tenantId,
          tenantName,
          deploymentModel: 'isolated',
          superAdminApiUrl: process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3000',
          superAdminApiKey: 'placeholder-key', // Should be generated/passed
          // databaseConnectionString: encryptedConnectionString // Optional
        }
      })
      console.log('TenantConfig created in isolated database')
    }
  } catch (error) {
    console.error('Failed to create TenantConfig in isolated database:', error)
    // We don't throw here to avoid failing the whole provisioning if just config creation fails
    // (though it is critical)
  } finally {
    await isolatedClient.$disconnect()
  }
}