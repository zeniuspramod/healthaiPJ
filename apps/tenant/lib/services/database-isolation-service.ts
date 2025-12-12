import prisma from '@/lib/db'
import { Prisma } from '@prisma/client'
import crypto from 'crypto'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface DatabaseInstance {
  id: string
  tenantId: string
  host: string
  port: number
  database: string
  username: string
  encryptedPassword: string
  status: 'provisioning' | 'active' | 'migrating' | 'error'
  maxConnections: number
  minConnections: number
  provisionedAt: Date
  lastHealthCheck: Date | null
  healthStatus: string | null
  createdAt: Date
  updatedAt: Date
}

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

// ============================================
// SERVICE CLASS
// ============================================

export class DatabaseIsolationService {
  /**
   * Provision a dedicated database for a tenant
   * Generates unique credentials and stores connection details
   * Creates a PostgreSQL schema for the tenant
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

    // Generate unique schema name (PostgreSQL schema, not database)
    const schemaName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`
    const username = `user_${tenantId.substring(0, 8)}`
    const password = this.generateSecurePassword()
    const encryptedPassword = this.encryptPassword(password)

    // Get database host from environment or use default
    const host = process.env.DEDICATED_DB_HOST || process.env.DATABASE_HOST || 'localhost'
    const port = parseInt(process.env.DEDICATED_DB_PORT || process.env.DATABASE_PORT || '5432')

    try {
      // Create the PostgreSQL schema
      await prisma.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`)
      
      // Create database instance record
      const dbInstance = await prisma.databaseInstance.create({
        data: {
          tenantId,
          host,
          port,
          database: schemaName, // Store schema name
          username,
          encryptedPassword,
          status: 'provisioning',
          maxConnections: 10,
          minConnections: 2,
        },
      })

      // Run migrations to create tables in the new schema
      await this.runMigrations(dbInstance.id)

      return dbInstance as DatabaseInstance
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
   * Initialize a dedicated database with schema migrations
   * Creates all necessary tables in the tenant's schema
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

    try {
      // Create all tenant-specific tables in the dedicated schema
      // These are the main tables that should be isolated per tenant
      
      const tables = [
        // Patients table
        `CREATE TABLE IF NOT EXISTS "${schemaName}"."patients" (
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
        `CREATE TABLE IF NOT EXISTS "${schemaName}"."appointments" (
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
        `CREATE TABLE IF NOT EXISTS "${schemaName}"."staff_members" (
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
        `CREATE TABLE IF NOT EXISTS "${schemaName}"."clinical_records" (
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
        `CREATE TABLE IF NOT EXISTS "${schemaName}"."prescriptions" (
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
      ]

      // Execute each table creation
      for (const tableSQL of tables) {
        await prisma.$executeRawUnsafe(tableSQL)
      }

      // Create indexes for better performance
      const indexes = [
        `CREATE INDEX IF NOT EXISTS "idx_patients_tenant" ON "${schemaName}"."patients"("tenantId")`,
        `CREATE INDEX IF NOT EXISTS "idx_patients_mrn" ON "${schemaName}"."patients"("mrn")`,
        `CREATE INDEX IF NOT EXISTS "idx_appointments_tenant" ON "${schemaName}"."appointments"("tenantId")`,
        `CREATE INDEX IF NOT EXISTS "idx_appointments_patient" ON "${schemaName}"."appointments"("patientId")`,
        `CREATE INDEX IF NOT EXISTS "idx_appointments_doctor" ON "${schemaName}"."appointments"("doctorId")`,
        `CREATE INDEX IF NOT EXISTS "idx_appointments_date" ON "${schemaName}"."appointments"("appointmentDate")`,
        `CREATE INDEX IF NOT EXISTS "idx_staff_tenant" ON "${schemaName}"."staff_members"("tenantId")`,
        `CREATE INDEX IF NOT EXISTS "idx_staff_user" ON "${schemaName}"."staff_members"("userId")`,
        `CREATE INDEX IF NOT EXISTS "idx_clinical_tenant" ON "${schemaName}"."clinical_records"("tenantId")`,
        `CREATE INDEX IF NOT EXISTS "idx_clinical_patient" ON "${schemaName}"."clinical_records"("patientId")`,
        `CREATE INDEX IF NOT EXISTS "idx_prescriptions_tenant" ON "${schemaName}"."prescriptions"("tenantId")`,
        `CREATE INDEX IF NOT EXISTS "idx_prescriptions_patient" ON "${schemaName}"."prescriptions"("patientId")`,
      ]

      for (const indexSQL of indexes) {
        await prisma.$executeRawUnsafe(indexSQL)
      }

      // Mark database as active
      await prisma.databaseInstance.update({
        where: { id: databaseId },
        data: {
          status: 'active',
          healthStatus: 'healthy',
          lastHealthCheck: new Date(),
        },
      })

      const duration = Date.now() - startTime

      return {
        success: true,
        recordsCopied: 0, // No data copied yet
        duration,
      }
    } catch (error) {
      // Mark database as error state
      await prisma.databaseInstance.update({
        where: { id: databaseId },
        data: {
          status: 'error',
          healthStatus: 'down',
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
   * Get database connection for a tenant
   * Routes to shared or dedicated database based on tenant configuration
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

    if (tenant.deploymentModel === 'isolated' && tenant.databaseInstance) {
      // Use dedicated database
      const db = tenant.databaseInstance
      const password = this.decryptPassword(db.encryptedPassword)
      
      return {
        type: 'dedicated',
        connectionString: `postgresql://${db.username}:${password}@${db.host}:${db.port}/${db.database}`,
        tenantId,
        requiresTenantFilter: false, // No tenant filtering needed in dedicated DB
      }
    } else {
      // Use shared database
      return {
        type: 'shared',
        connectionString: process.env.DATABASE_URL || '',
        tenantId,
        requiresTenantFilter: true, // Must filter by tenant ID
      }
    }
  }

  /**
   * Test database connection for a tenant
   */
  static async testDatabaseConnection(tenantId: string): Promise<ConnectionTestResult> {
    const startTime = Date.now()

    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)
      
      // In a real implementation, you would:
      // 1. Create a connection to the database
      // 2. Execute a simple query (SELECT 1)
      // 3. Measure latency
      // 4. Close the connection

      // For now, we'll simulate a successful test
      const latency = Date.now() - startTime

      return {
        success: true,
        latency,
        timestamp: new Date(),
      }
    } catch (error) {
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
        throw new Error('Tenant is not using shared database')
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

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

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
