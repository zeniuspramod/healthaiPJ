import { prisma } from '@/lib/db'
import { Prisma, DatabaseInstance } from '@healthai/database'
import crypto from 'crypto'
import { Client } from 'pg'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface MigrationResult {
  success: boolean
  recordsCopied: number
  duration: number
  errors?: string[]
}

export interface DatabaseConnection {
  type: 'shared' | 'dedicated'
  connectionString: string
  tenantId: string
  requiresTenantFilter: boolean
}

export interface ConnectionTestResult {
  success: boolean
  latency?: number
  error?: string
  timestamp: Date
}

export interface DataCopyResult {
  success: boolean
  tables: Array<{
    name: string
    recordsCopied: number
  }>
  totalRecords: number
  duration: number
  errors?: string[]
}

export interface DatabaseProvisioningConfig {
  mode: 'schema' | 'database' // schema = PostgreSQL schema, database = separate database
  host?: string
  port?: number
  adminUser?: string
  adminPassword?: string
}

// ============================================
// SERVICE CLASS
// ============================================

export class DatabaseIsolationService {
  /**
   * Get provisioning configuration from environment
   */
  private static getProvisioningConfig(): DatabaseProvisioningConfig {
    const mode = (process.env.DB_PROVISIONING_MODE || 'schema') as 'schema' | 'database'

    return {
      mode,
      host: process.env.DEDICATED_DB_HOST || process.env.DATABASE_HOST || 'localhost',
      port: parseInt(process.env.DEDICATED_DB_PORT || process.env.DATABASE_PORT || '5432'),
      adminUser: process.env.DB_ADMIN_USER || 'postgres',
      adminPassword: process.env.DB_ADMIN_PASSWORD,
    }
  }

  /**
   * Provision a dedicated database for a tenant
   * Supports two modes:
   * 1. 'schema' mode: Creates a PostgreSQL schema within the same database (default)
   * 2. 'database' mode: Creates a completely separate PostgreSQL database
   * 
   * Requirements: 6.4, 21.2, 21.3
   */
  static async provisionDedicatedDatabase(tenantId: string): Promise<DatabaseInstance> {
    // Validate tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    // Check if tenant already has a dedicated database
    if (tenant.databaseInstance) {
      throw new Error('Tenant already has a dedicated database')
    }

    const config = this.getProvisioningConfig()

    if (config.mode === 'database') {
      return this.provisionSeparateDatabase(tenantId, config)
    } else {
      return this.provisionDatabaseSchema(tenantId, config)
    }
  }

  /**
   * Provision a separate PostgreSQL database for a tenant
   * This provides true physical isolation
   */
  private static async provisionSeparateDatabase(
    tenantId: string,
    config: DatabaseProvisioningConfig
  ): Promise<DatabaseInstance> {
    // Generate unique database name
    const databaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const username = `user_${tenantId.substring(0, 8)}`
    const password = this.generateSecurePassword()
    const encryptedPassword = this.encryptPassword(password)

    let adminClient: Client | null = null

    try {
      // Validate configuration
      if (!config.host || !config.port || !config.adminUser || !config.adminPassword) {
        throw new Error('Invalid database configuration: missing required fields')
      }

      // Ensure port is an integer
      const port = parseInt(String(config.port), 10)
      if (isNaN(port) || port <= 0 || port > 65535) {
        throw new Error(`Invalid port number: ${config.port}`)
      }

      // Connect as admin user to create database and user
      adminClient = new Client({
        host: config.host,
        port: port,
        user: config.adminUser,
        password: config.adminPassword,
        database: 'postgres', // Connect to default database
      })

      await adminClient.connect()
      console.log(`Creating database user: ${username}`)

      // Create database user (escape single quotes in password)
      const escapedPassword = password.replace(/'/g, "''")
      await adminClient.query(`CREATE USER "${username}" WITH PASSWORD '${escapedPassword}'`)
      console.log(`✓ User created`)

      // Create database
      console.log(`Creating database: ${databaseName}`)
      await adminClient.query(`CREATE DATABASE "${databaseName}" OWNER "${username}"`)
      console.log(`✓ Database created`)

      // Grant privileges
      await adminClient.query(`GRANT ALL PRIVILEGES ON DATABASE "${databaseName}" TO "${username}"`)
      console.log(`✓ Privileges granted`)

      await adminClient.end()
      adminClient = null
      console.log(`Running migrations...`)

      // Create database instance record
      const dbInstance = await prisma.databaseInstance.create({
        data: {
          tenantId,
          host: config.host,
          port: port,
          database: databaseName,
          username,
          password: encryptedPassword,
          status: 'provisioning',
          version: '15.0', // Default PostgreSQL version
        },
      })

      // Build connection string for the new database with proper URL encoding
      const connectionString = this.buildConnectionString({
        host: config.host,
        port: port,
        database: databaseName,
        username,
        password,
      })

      // Validate connection string before using it
      this.validateConnectionString(connectionString)

      // Run migrations to create tables in the new database
      await this.runMigrationsOnDatabase(connectionString)

      // Update tenant with encrypted connection string using DatabaseEncryptionService
      const { DatabaseEncryptionService } = await import('./database-encryption-service')
      const dbConfig = {
        host: config.host,
        port: port,
        database: databaseName,
        username,
        password,
        ssl: false, // Disable SSL for localhost
      }
      const encryptedData = DatabaseEncryptionService.encryptConfig(dbConfig)
      const serializedEncrypted = DatabaseEncryptionService.serialize(encryptedData)

      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          databaseHost: config.host,
          databasePort: port,
          databaseName: databaseName,
          databaseUsername: username,
          databasePassword: serializedEncrypted,
          databaseSSL: false,
          dedicatedDatabaseUrl: serializedEncrypted,
        },
      })

      // Update status to active after successful migration
      const updatedInstance = await prisma.databaseInstance.update({
        where: { id: dbInstance.id },
        data: { status: 'active' },
      })

      return updatedInstance
    } catch (error) {
      // Clean up database and user if creation failed
      if (adminClient) {
        try {
          await adminClient.query(`DROP DATABASE IF EXISTS "${databaseName}"`)
          await adminClient.query(`DROP USER IF EXISTS "${username}"`)
          await adminClient.end()
        } catch (cleanupError) {
          console.error('Failed to clean up database after error:', cleanupError)
        }
      }

      throw new Error(`Failed to provision dedicated database: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Provision a PostgreSQL schema within the shared database
   * This provides logical isolation but shares the same database instance
   */
  private static async provisionDatabaseSchema(
    tenantId: string,
    config: DatabaseProvisioningConfig
  ): Promise<DatabaseInstance> {
    // Generate unique schema name (PostgreSQL schema, not database)
    const schemaName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`

    // For schema mode, use the admin credentials (no separate user needed)
    const username = config.adminUser || 'postgres'
    const password = config.adminPassword || 'postgres'
    const encryptedPassword = this.encryptPassword(password)

    // Validate configuration
    if (!config.host || !config.port || !username || !password) {
      throw new Error('Invalid database configuration: missing required fields')
    }

    // Ensure port is an integer
    const port = parseInt(String(config.port), 10)
    if (isNaN(port) || port <= 0 || port > 65535) {
      throw new Error(`Invalid port number: ${config.port}`)
    }

    try {
      // Create the PostgreSQL schema using direct connection
      const adminClient = new Client({
        host: config.host,
        port: port,
        user: username,
        password,
        database: 'postgres', // Connect to postgres database to create schema
      })

      await adminClient.connect()
      await adminClient.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`)
      await adminClient.end()

      // Create database instance record
      const dbInstance = await prisma.databaseInstance.create({
        data: {
          tenantId,
          host: config.host,
          port: port,
          database: schemaName, // Store schema name
          username,
          password: encryptedPassword,
          status: 'provisioning',
          version: '15.0', // Default PostgreSQL version
        },
      })

      // Run migrations to create tables in the new schema
      await this.runMigrations(dbInstance.id)

      // Build connection string for the schema
      const connectionString = this.buildConnectionString({
        host: config.host,
        port: port,
        database: 'postgres',
        username,
        password,
      }) + `?schema=${encodeURIComponent(schemaName)}`

      // Encrypt and store connection string in tenant record using DatabaseEncryptionService
      const { DatabaseEncryptionService } = await import('./database-encryption-service')
      const dbConfig = {
        host: config.host,
        port: port,
        database: 'postgres', // Connect to main postgres database for schema mode
        username,
        password,
        ssl: false, // Disable SSL for localhost
      }
      const encryptedData = DatabaseEncryptionService.encryptConfig(dbConfig)
      const serializedEncrypted = DatabaseEncryptionService.serialize(encryptedData)

      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          databaseHost: config.host,
          databasePort: port,
          databaseName: schemaName,
          databaseUsername: username,
          databasePassword: serializedEncrypted,
          databaseSSL: false,
          dedicatedDatabaseUrl: serializedEncrypted,
        },
      })

      // Update status to active after successful migration
      const updatedInstance = await prisma.databaseInstance.update({
        where: { id: dbInstance.id },
        data: { status: 'active' },
      })

      return updatedInstance
    } catch (error) {
      // Clean up schema if creation failed
      try {
        await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`)
      } catch (cleanupError) {
        console.error('Failed to clean up schema after error:', cleanupError)
      }

      throw new Error(`Failed to provision dedicated database: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Run migrations on a separate database using a connection string
   * Used for 'database' mode provisioning
   * 
   * Uses Prisma CLI to apply the tenant portal schema
   */
  private static async runMigrationsOnDatabase(connectionString: string): Promise<void> {
    const { exec } = await import('child_process')
    const { promisify } = await import('util')
    const execAsync = promisify(exec)
    const path = await import('path')
    const fs = await import('fs')

    try {
      // Path to tenant portal schema
      const tenantPortalPath = path.join(process.cwd(), '..', 'tenant-portal')
      const schemaPath = path.join(tenantPortalPath, 'prisma', 'schema.prisma')

      // Normalize paths for cross-platform compatibility
      const normalizedTenantPortalPath = path.resolve(tenantPortalPath)
      const normalizedSchemaPath = path.resolve(schemaPath)

      // Verify schema file exists
      if (!fs.existsSync(normalizedSchemaPath)) {
        throw new Error(`Schema file not found: ${normalizedSchemaPath}`)
      }

      // Escape schema path for command line with proper Windows handling
      const escapedSchemaPath = this.escapeCommandLineArgumentEnhanced(normalizedSchemaPath)

      // Validate connection string before using it
      this.validateConnectionString(connectionString)

      // Use Prisma's db push to apply schema to the new database
      // This is faster than migrations and works for new databases
      const env = {
        ...process.env,
        DATABASE_URL: connectionString,
        // Suppress Prisma update notifications to prevent migration failures
        PRISMA_HIDE_UPDATE_MESSAGE: 'true',
      }

      console.log(`   Applying tenant portal schema from: ${normalizedSchemaPath}`)

      // Build command with proper escaping and cross-platform compatibility
      const command = this.buildPrismaCommand(escapedSchemaPath)

      console.log(`   Executing command: ${command}`)
      console.log(`   Working directory: ${normalizedTenantPortalPath}`)

      const { stdout, stderr } = await execAsync(command, {
        env,
        cwd: normalizedTenantPortalPath,
        timeout: 60000, // 60 second timeout
        windowsHide: true, // Hide command window on Windows
      })

      // Parse and filter Prisma CLI output
      const { hasErrors, filteredStderr, actualErrors } = this.parsePrismaOutput(stderr)

      if (hasErrors) {
        console.error('Prisma migration errors:', actualErrors)
        throw new Error(`Prisma command failed: ${actualErrors.join('; ')}`)
      }

      console.log(`   ✓ Schema applied successfully`)
      if (stdout) {
        console.log(`   Prisma output: ${stdout}`)
      }
      if (filteredStderr) {
        console.log(`   Prisma warnings: ${filteredStderr}`)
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

  /**
   * Escape command line arguments for cross-platform compatibility
   */
  private static escapeCommandLineArgument(arg: string): string {
    // On Windows, wrap paths with spaces in quotes
    if (process.platform === 'win32') {
      if (arg.includes(' ')) {
        return `"${arg.replace(/"/g, '\\"')}"` // Escape existing quotes and wrap in quotes
      }
    } else {
      // On Unix-like systems, escape spaces and special characters
      return arg.replace(/(["\s'$`\\])/g, '\\$1')
    }
    return arg
  }

  /**
   * Build Prisma command with proper cross-platform handling
   */
  private static buildPrismaCommand(escapedSchemaPath: string): string {
    const baseCommand = 'npx prisma db push'
    const flags = [
      `--schema=${escapedSchemaPath}`,
      '--skip-generate',
      '--accept-data-loss',
      '--force-reset'
    ]

    return `${baseCommand} ${flags.join(' ')}`
  }

  /**
   * Parse Prisma CLI output to separate actual errors from warnings/info messages
   */
  private static parsePrismaOutput(stderr: string): {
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

  /**
   * Enhanced command line argument escaping for cross-platform compatibility
   * Handles Windows backslashes and special characters properly
   */
  private static escapeCommandLineArgumentEnhanced(arg: string): string {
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

  /**
   * Initialize a dedicated database with schema migrations
   * Creates all necessary tables in the tenant's schema
   * Used for 'schema' mode provisioning
   */
  static async runMigrations(databaseId: string): Promise<MigrationResult> {
    const startTime = Date.now()

    const dbInstance = await prisma.databaseInstance.findUnique({
      where: { id: databaseId },
    })

    if (!dbInstance) {
      throw new Error('Database instance not found')
    }

    const schemaName = dbInstance.database
    const password = this.decryptPassword(dbInstance.password)

    // Connect directly to the database to create tables in the schema
    const connectionString = this.buildConnectionString({
      host: dbInstance.host,
      port: dbInstance.port,
      database: 'postgres',
      username: dbInstance.username,
      password,
    })
    const client = new Client({ connectionString })

    try {
      await client.connect()

      // Set search_path to the tenant schema
      await client.query(`SET search_path TO "${schemaName}"`)

      // Get table definitions with schema prefix
      const tables = this.getTableDefinitions(schemaName)

      // Execute each table creation
      for (const tableSQL of tables) {
        await client.query(tableSQL)
      }

      // Create indexes for better performance
      const indexes = this.getIndexDefinitions(schemaName)

      for (const indexSQL of indexes) {
        await client.query(indexSQL)
      }

      await client.end()

      // Mark database as active
      await prisma.databaseInstance.update({
        where: { id: databaseId },
        data: {
          status: 'active',
        },
      })

      const duration = Date.now() - startTime

      return {
        success: true,
        recordsCopied: 0, // No data copied yet
        duration,
      }
    } catch (error) {
      // Try to close connection
      if (client) {
        try {
          await client.end()
        } catch (endError) {
          console.error('Failed to close client connection:', endError)
        }
      }

      // Mark database as error state
      await prisma.databaseInstance.update({
        where: { id: databaseId },
        data: {
          status: 'error',
        },
      })

      return {
        success: false,
        recordsCopied: 0,
        duration: Date.now() - startTime,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }

  /**
   * Get table definitions for tenant database
   * If schemaName is provided, tables are created in that schema
   * Otherwise, tables are created in the default public schema
   */
  private static getTableDefinitions(schemaName?: string): string[] {
    const prefix = schemaName ? `"${schemaName}".` : ''

    return [
      // Patients table
      `CREATE TABLE IF NOT EXISTS ${prefix}"patients" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "mrn" TEXT NOT NULL,
        "firstName" TEXT NOT NULL,
        "lastName" TEXT NOT NULL,
        "dateOfBirth" TIMESTAMP(3) NOT NULL,
        "gender" TEXT NOT NULL,
        "email" TEXT,
        "phone" TEXT NOT NULL,
        "address" TEXT,
        "emergencyContactName" TEXT,
        "emergencyContactPhone" TEXT,
        "bloodType" TEXT,
        "allergies" TEXT,
        "chronicConditions" TEXT,
        "currentMedications" TEXT,
        "insuranceProvider" TEXT,
        "insurancePolicyNumber" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,

      // Appointments table
      `CREATE TABLE IF NOT EXISTS ${prefix}"appointments" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "patientId" TEXT NOT NULL,
        "doctorId" TEXT NOT NULL,
        "appointmentDate" TIMESTAMP(3) NOT NULL,
        "duration" INTEGER NOT NULL DEFAULT 30,
        "status" TEXT NOT NULL DEFAULT 'scheduled',
        "type" TEXT NOT NULL,
        "reason" TEXT,
        "notes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,

      // Staff Members table
      `CREATE TABLE IF NOT EXISTS ${prefix}"staff_members" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "firstName" TEXT NOT NULL,
        "lastName" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "phone" TEXT NOT NULL,
        "role" TEXT NOT NULL,
        "specialization" TEXT,
        "licenseNumber" TEXT,
        "department" TEXT,
        "hireDate" TIMESTAMP(3) NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'active',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,

      // Clinical Records table
      `CREATE TABLE IF NOT EXISTS ${prefix}"clinical_records" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "patientId" TEXT NOT NULL,
        "doctorId" TEXT NOT NULL,
        "appointmentId" TEXT,
        "recordDate" TIMESTAMP(3) NOT NULL,
        "chiefComplaint" TEXT,
        "diagnosis" TEXT,
        "treatment" TEXT,
        "notes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,

      // Prescriptions table
      `CREATE TABLE IF NOT EXISTS ${prefix}"prescriptions" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "patientId" TEXT NOT NULL,
        "doctorId" TEXT NOT NULL,
        "medication" TEXT NOT NULL,
        "dosage" TEXT NOT NULL,
        "frequency" TEXT NOT NULL,
        "duration" TEXT NOT NULL,
        "instructions" TEXT,
        "status" TEXT NOT NULL DEFAULT 'active',
        "prescribedDate" TIMESTAMP(3) NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,

      // Tenant Config table
      `CREATE TABLE IF NOT EXISTS ${prefix}"tenant_config" (
        id TEXT PRIMARY KEY,
        "tenantId" TEXT UNIQUE NOT NULL,
        "tenantName" TEXT NOT NULL,
        "deploymentModel" TEXT NOT NULL DEFAULT 'shared',
        "databaseConnectionString" TEXT,
        "superAdminApiUrl" TEXT NOT NULL,
        "superAdminApiKey" TEXT NOT NULL,
        "timezone" TEXT NOT NULL DEFAULT 'UTC',
        "workingHoursStart" TEXT NOT NULL DEFAULT '09:00',
        "workingHoursEnd" TEXT NOT NULL DEFAULT '17:00',
        "appointmentDuration" INTEGER NOT NULL DEFAULT 30,
        "cachedLicenses" JSONB,
        "cachedIntegrations" JSONB,
        "lastLicenseSync" TIMESTAMP(3),
        "lastIntegrationSync" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      )`,
    ]
  }

  /**
   * Get index definitions for tenant database
   */
  private static getIndexDefinitions(schemaName?: string): string[] {
    const prefix = schemaName ? `"${schemaName}".` : ''

    return [
      `CREATE INDEX IF NOT EXISTS "idx_patients_tenant" ON ${prefix}"patients"("tenantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_patients_mrn" ON ${prefix}"patients"("mrn")`,
      `CREATE INDEX IF NOT EXISTS "idx_appointments_tenant" ON ${prefix}"appointments"("tenantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_appointments_patient" ON ${prefix}"appointments"("patientId")`,
      `CREATE INDEX IF NOT EXISTS "idx_appointments_doctor" ON ${prefix}"appointments"("doctorId")`,
      `CREATE INDEX IF NOT EXISTS "idx_appointments_date" ON ${prefix}"appointments"("appointmentDate")`,
      `CREATE INDEX IF NOT EXISTS "idx_staff_tenant" ON ${prefix}"staff_members"("tenantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_staff_user" ON ${prefix}"staff_members"("userId")`,
      `CREATE INDEX IF NOT EXISTS "idx_clinical_tenant" ON ${prefix}"clinical_records"("tenantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_clinical_patient" ON ${prefix}"clinical_records"("patientId")`,
      `CREATE INDEX IF NOT EXISTS "idx_prescriptions_tenant" ON ${prefix}"prescriptions"("tenantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_prescriptions_patient" ON ${prefix}"prescriptions"("patientId")`,
      `CREATE INDEX IF NOT EXISTS "idx_tenant_config_tenant" ON ${prefix}"tenant_config"("tenantId")`,
    ]
  }

  /**
   * Get database connection for a tenant
   * Routes to shared or dedicated database based on tenant configuration
   * Supports both 'schema' and 'database' provisioning modes
   */
  static async getTenantDatabaseConnection(tenantId: string): Promise<DatabaseConnection> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    if (tenant.deploymentModel === 'isolated') {
      // Check if we have a dedicated database URL stored in tenant record
      if (tenant.dedicatedDatabaseUrl) {
        // Decrypt the connection string
        const connectionString = this.decryptPassword(tenant.dedicatedDatabaseUrl)

        return {
          type: 'dedicated',
          connectionString,
          tenantId,
          requiresTenantFilter: false, // No tenant filtering needed in dedicated DB
        }
      }

      // Fall back to database instance if available
      if (tenant.databaseInstance) {
        const db = tenant.databaseInstance
        const password = this.decryptPassword(db.password)

        const connectionString = this.buildConnectionString({
          host: db.host,
          port: db.port,
          database: db.database,
          username: db.username,
          password,
        })

        return {
          type: 'dedicated',
          connectionString,
          tenantId,
          requiresTenantFilter: false, // No tenant filtering needed in dedicated DB
        }
      }
    }

    // Use shared database
    return {
      type: 'shared',
      connectionString: process.env.DATABASE_URL || '',
      tenantId,
      requiresTenantFilter: true, // Must filter by tenant ID
    }
  }

  /**
   * Test database connection for a tenant
   * Actually connects to the database and executes a test query
   */
  static async testDatabaseConnection(tenantId: string): Promise<ConnectionTestResult> {
    const startTime = Date.now()
    let client: Client | null = null

    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)

      // Create a connection to the database
      client = new Client({ connectionString: connection.connectionString })
      await client.connect()

      // Execute a simple query to test the connection
      await client.query('SELECT 1')

      // Close the connection
      await client.end()
      client = null

      const latency = Date.now() - startTime

      return {
        success: true,
        latency,
        timestamp: new Date(),
      }
    } catch (error) {
      // Try to close the connection if it's still open
      if (client) {
        try {
          await client.end()
        } catch (endError) {
          console.error('Failed to close client connection:', endError)
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      }
    }
  }

  /**
   * Copy tenant data from shared database to dedicated database
   */
  static async copyTenantData(
    sourceTenantId: string,
    targetDatabaseId: string
  ): Promise<DataCopyResult> {
    const startTime = Date.now()

    const [tenant, dbInstance] = await Promise.all([
      prisma.tenant.findUnique({
        where: { id: sourceTenantId },
      }),
      prisma.databaseInstance.findUnique({
        where: { id: targetDatabaseId },
      }),
    ])

    if (!tenant) {
      throw new Error('Source tenant not found')
    }

    if (!dbInstance) {
      throw new Error('Target database instance not found')
    }

    if (dbInstance.tenantId !== sourceTenantId) {
      throw new Error('Database instance does not belong to the source tenant')
    }

    try {
      // In a real implementation, you would:
      // 1. Connect to both databases
      // 2. For each table with tenantId:
      //    - SELECT * FROM table WHERE tenantId = sourceTenantId
      //    - INSERT INTO target_db.table VALUES (...)
      // 3. Verify data integrity
      // 4. Update counts

      // For now, we'll simulate the copy
      const tables = [
        { name: 'patients', recordsCopied: 0 },
        { name: 'appointments', recordsCopied: 0 },
        { name: 'staff_members', recordsCopied: 0 },
        { name: 'integrations', recordsCopied: 0 },
      ]

      const totalRecords = tables.reduce((sum, t) => sum + t.recordsCopied, 0)
      const duration = Date.now() - startTime

      return {
        success: true,
        tables,
        totalRecords,
        duration,
      }
    } catch (error) {
      return {
        success: false,
        tables: [],
        totalRecords: 0,
        duration: Date.now() - startTime,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }

  /**
   * Migrate a tenant from shared database to dedicated database
   * Provisions new database, copies data, and updates tenant configuration
   */
  static async migrateToDedicatedDatabase(tenantId: string): Promise<MigrationResult> {
    const startTime = Date.now()
    const errors: string[] = []

    try {
      // 1. Validate tenant is using shared database
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          databaseInstance: true,
        },
      })

      if (!tenant) {
        throw new Error('Tenant not found')
      }

      if (tenant.deploymentModel !== 'shared') {
        throw new Error('Tenant is not using shared deployment')
      }

      if (tenant.databaseInstance) {
        throw new Error('Tenant already has a dedicated database')
      }

      // 2. Provision dedicated database
      const dbInstance = await this.provisionDedicatedDatabase(tenantId)

      // 3. Run migrations on new database
      const migrationResult = await this.runMigrations(dbInstance.id)
      if (!migrationResult.success) {
        errors.push(...(migrationResult.errors || []))
        throw new Error('Failed to run migrations on dedicated database')
      }

      // 4. Copy tenant data
      const copyResult = await this.copyTenantData(tenantId, dbInstance.id)
      if (!copyResult.success) {
        errors.push(...(copyResult.errors || []))
        throw new Error('Failed to copy tenant data')
      }

      // 5. Update tenant configuration
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          deploymentModel: 'isolated',
        },
      })

      // 6. Update database instance status
      await prisma.databaseInstance.update({
        where: { id: dbInstance.id },
        data: {
          status: 'active',
        },
      })

      const duration = Date.now() - startTime

      return {
        success: true,
        recordsCopied: copyResult.totalRecords,
        duration,
      }
    } catch (error) {
      // Rollback: Delete database instance if created
      try {
        await prisma.databaseInstance.deleteMany({
          where: {
            tenantId,
            status: { in: ['provisioning', 'migrating', 'error'] },
          },
        })
      } catch (rollbackError) {
        errors.push(
          `Rollback error: ${rollbackError instanceof Error ? rollbackError.message : 'Unknown error'}`
        )
      }

      errors.push(error instanceof Error ? error.message : 'Unknown error')

      return {
        success: false,
        recordsCopied: 0,
        duration: Date.now() - startTime,
        errors,
      }
    }
  }

  /**
   * Clean up dedicated database resources for a tenant
   * Alias for deprovisionDedicatedDatabase for backward compatibility
   */
  static async cleanupDedicatedDatabase(tenantId: string): Promise<void> {
    return this.deprovisionDedicatedDatabase(tenantId);
  }

  /**
   * Deprovision a dedicated database for a tenant
   * Removes the database and cleans up resources
   * WARNING: This will permanently delete all tenant data!
   */
  static async deprovisionDedicatedDatabase(tenantId: string): Promise<void> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    if (!tenant.databaseInstance) {
      throw new Error('Tenant does not have a dedicated database')
    }

    const config = this.getProvisioningConfig()
    const dbInstance = tenant.databaseInstance

    if (config.mode === 'database') {
      // Drop the entire database
      let adminClient: Client | null = null

      try {
        // Ensure port is an integer
        const port = parseInt(String(config.port), 10)
        if (isNaN(port) || port <= 0 || port > 65535) {
          throw new Error(`Invalid port number: ${config.port}`)
        }

        adminClient = new Client({
          host: config.host,
          port: port,
          user: config.adminUser,
          password: config.adminPassword,
          database: 'postgres',
        })

        await adminClient.connect()

        // Terminate all connections to the database
        await adminClient.query(`
          SELECT pg_terminate_backend(pg_stat_activity.pid)
          FROM pg_stat_activity
          WHERE pg_stat_activity.datname = '${dbInstance.database}'
            AND pid <> pg_backend_pid()
        `)

        // Drop the database
        await adminClient.query(`DROP DATABASE IF EXISTS "${dbInstance.database}"`)

        // Drop the user
        await adminClient.query(`DROP USER IF EXISTS "${dbInstance.username}"`)

        await adminClient.end()
      } catch (error) {
        if (adminClient) {
          try {
            await adminClient.end()
          } catch (endError) {
            console.error('Failed to close admin connection:', endError)
          }
        }
        throw new Error(`Failed to deprovision database: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    } else {
      // Drop the schema
      try {
        await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${dbInstance.database}" CASCADE`)
      } catch (error) {
        throw new Error(`Failed to drop schema: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // Delete the database instance record
    await prisma.databaseInstance.delete({
      where: { id: dbInstance.id },
    })

    // Clear the tenant's dedicated database URL
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        dedicatedDatabaseUrl: null,
        deploymentModel: 'shared',
      },
    })
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Build a properly formatted PostgreSQL connection string with URL encoding
   */
  private static buildConnectionString(config: {
    host: string
    port: number
    database: string
    username: string
    password: string
  }): string {
    // URL encode the password to handle special characters
    const encodedPassword = encodeURIComponent(config.password)
    const encodedUsername = encodeURIComponent(config.username)
    const encodedDatabase = encodeURIComponent(config.database)

    return `postgresql://${encodedUsername}:${encodedPassword}@${config.host}:${config.port}/${encodedDatabase}`
  }

  /**
   * Validate a connection string format
   */
  private static validateConnectionString(connectionString: string): void {
    try {
      const url = new URL(connectionString)

      if (url.protocol !== 'postgresql:') {
        throw new Error('Invalid protocol: must be postgresql:')
      }

      if (!url.hostname) {
        throw new Error('Missing hostname')
      }

      if (!url.port) {
        throw new Error('Missing port')
      }

      const port = parseInt(url.port, 10)
      if (isNaN(port) || port <= 0 || port > 65535) {
        throw new Error(`Invalid port: ${url.port}`)
      }

      if (!url.pathname || url.pathname === '/') {
        throw new Error('Missing database name')
      }

      if (!url.username) {
        throw new Error('Missing username')
      }

      if (!url.password) {
        throw new Error('Missing password')
      }
    } catch (error) {
      throw new Error(`Invalid connection string: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate a secure random password
   */
  private static generateSecurePassword(): string {
    return crypto.randomBytes(32).toString('base64').slice(0, 32)
  }

  /**
   * Encrypt a password for storage
   * In production, use a proper encryption library
   */
  private static encryptPassword(password: string): string {
    // In production, use proper encryption (e.g., AWS KMS, HashiCorp Vault)
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'

    // Create a 32-byte key from the encryption key
    const keyBuffer = crypto.createHash('sha256').update(key).digest()

    // Generate a random IV
    const iv = crypto.randomBytes(16)

    // Create cipher
    const cipher = crypto.createCipheriv('aes-256-cbc', keyBuffer, iv)
    let encrypted = cipher.update(password, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    // Prepend IV to encrypted data
    return iv.toString('hex') + ':' + encrypted
  }

  /**
   * Decrypt a password from storage
   */
  private static decryptPassword(encryptedPassword: string): string {
    // In production, use proper decryption
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'

    // Create a 32-byte key from the encryption key
    const keyBuffer = crypto.createHash('sha256').update(key).digest()

    // Extract IV and encrypted data
    const parts = encryptedPassword.split(':')
    const iv = Buffer.from(parts[0], 'hex')
    const encryptedText = parts[1]

    // Create decipher
    const decipher = crypto.createDecipheriv('aes-256-cbc', keyBuffer, iv)
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }
}
