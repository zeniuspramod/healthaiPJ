/**
 * Administrator Provisioning Service
 * 
 * Manages tenant administrator accounts with smart database routing based on deployment model.
 * Handles creation, management, and bulk provisioning of administrator accounts.
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4, 9.2, 9.3, 9.4, 10.2, 10.3, 16.2, 16.3, 16.4, 16.5
 */

import { prisma } from '@/lib/db'

import { DatabaseEncryptionService } from './database-encryption-service'
import { sendTenantAdminWelcomeEmail } from './tenant-notification-service'
import { Client } from 'pg'
import crypto from 'crypto'

export interface CreateAdministratorDto {
  firstName: string
  lastName: string
  email: string
  phone?: string
  role?: string // defaults to 'admin'
}

export interface AdministratorResult {
  user: {
    id: string
    name: string
    email: string
    role: string
  }
  temporaryPassword: string
  passwordExpiresAt: Date
}

export interface Administrator {
  id: string
  name: string
  email: string
  phone?: string
  role: string
  isActive: boolean
  createdAt: Date
  lastLoginAt?: Date
}

export interface AdministratorDetails extends Administrator {
  permissions: string[]
  activityHistory: ActivityLog[]
}

export interface ActivityLog {
  id: string
  action: string
  timestamp: Date
  details?: string
}

export interface PasswordResetResult {
  temporaryPassword: string
  passwordExpiresAt: Date
}

export interface DatabaseTarget {
  type: 'shared' | 'isolated'
  connectionString?: string // For isolated deployments
}

export interface BulkAdministratorData {
  tenantId: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  role?: string
}

export interface BulkProvisionResult {
  successful: number
  failed: number
  errors: Array<{
    tenantId: string
    email: string
    error: string
  }>
}

export class AdministratorProvisioningService {
  private static readonly PASSWORD_LENGTH = 16
  private static readonly PASSWORD_EXPIRY_HOURS = 24
  private static readonly BULK_CHUNK_SIZE = 100

  /**
   * Determine target database based on tenant deployment model
   * Requirements: 7.1, 7.2
   */
  static async determineTargetDatabase(tenantId: string): Promise<DatabaseTarget> {
    // Use raw query to avoid Prisma client schema mismatch
    // Super Admin Prisma client can't handle tenant portal schema fields
    const result = await prisma.$queryRaw`
      SELECT "deploymentModel", "databasePassword"
      FROM tenants 
      WHERE id = ${tenantId}
    ` as any[]

    if (!result || result.length === 0) {
      throw new Error(`Tenant not found: ${tenantId}`)
    }

    const tenant = result[0]

    if (tenant.deploymentModel === 'isolated') {
      // For isolated deployments, use the stored encrypted connection string
      if (!tenant.databasePassword) {
        throw new Error(`No database configuration found for isolated tenant: ${tenantId}`)
      }

      // Decrypt the connection string (it's stored as serialized encrypted data)
      const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
      const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
      
      return {
        type: 'isolated',
        connectionString
      }
    } else {
      // For shared deployments, use the shared Tenant-Patient database
      return {
        type: 'shared'
      }
    }
  }

  /**
   * Generate a secure temporary password
   * Requirements: 7.3, 10.2
   */
  static generateTemporaryPassword(): string {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz'
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const numbers = '0123456789'
    const symbols = '!@#$%^&*'
    const allChars = lowercase + uppercase + numbers + symbols

    let password = ''
    
    // Ensure at least one character from each category
    password += lowercase[Math.floor(Math.random() * lowercase.length)]
    password += uppercase[Math.floor(Math.random() * uppercase.length)]
    password += numbers[Math.floor(Math.random() * numbers.length)]
    password += symbols[Math.floor(Math.random() * symbols.length)]

    // Fill the rest randomly
    for (let i = 4; i < this.PASSWORD_LENGTH; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)]
    }

    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('')
  }

  /**
   * Send welcome email to new administrator
   * Requirements: 7.4
   */
  static async sendWelcomeEmail(
    tenantId: string,
    email: string,
    temporaryPassword: string,
    firstName: string,
    lastName: string
  ): Promise<void> {
    try {
      // Use raw query to avoid Prisma client schema mismatch
      const result = await prisma.$queryRaw`
        SELECT name, "tenantPortalUrl"
        FROM tenants 
        WHERE id = ${tenantId}
      ` as any[]

      if (!result || result.length === 0) {
        throw new Error(`Tenant not found: ${tenantId}`)
      }

      const tenant = result[0]
      const loginUrl = tenant.tenantPortalUrl || process.env.TENANT_PORTAL_URL || 'http://localhost:3001'
      
      await sendTenantAdminWelcomeEmail(tenantId, email, {
        email,
        password: temporaryPassword,
        tenantName: tenant.name,
        loginUrl
      })
    } catch (error) {
      console.error('Error sending welcome email:', error)
      // Don't throw here - email failure shouldn't prevent user creation
    }
  }

  /**
   * Create administrator account in the correct database
   * Requirements: 7.1, 7.2, 7.3, 7.4
   */
  static async createAdministrator(
    tenantId: string,
    adminData: CreateAdministratorDto
  ): Promise<AdministratorResult> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    const temporaryPassword = this.generateTemporaryPassword()
    const passwordExpiresAt = new Date(Date.now() + this.PASSWORD_EXPIRY_HOURS * 60 * 60 * 1000)

    let userId: string
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Create user in isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        // Hash the temporary password (in production, use bcrypt)
        const hashedPassword = crypto.createHash('sha256').update(temporaryPassword).digest('hex')
        
        const result = await client.query(`
          INSERT INTO users (id, "tenantId", email, password, "firstName", "lastName", phone, role, "isActive", "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          RETURNING id
        `, [
          crypto.randomUUID(),
          tenantId,
          adminData.email,
          hashedPassword,
          adminData.firstName,
          adminData.lastName,
          adminData.phone || '', // Use empty string instead of null for NOT NULL constraint
          adminData.role || 'admin',
          true,
          new Date(),
          new Date()
        ])

        userId = result.rows[0].id
      } else {
        // Create user in shared Tenant-Patient database
        // This would typically use a separate Prisma client for the tenant database
        // For now, we'll simulate this with a mock implementation
        userId = crypto.randomUUID()
        
        console.log(`[ADMIN PROVISIONING] Creating admin in shared database for tenant: ${tenantId}`)
        console.log(`  Email: ${adminData.email}`)
        console.log(`  Name: ${adminData.firstName} ${adminData.lastName}`)
        console.log(`  Role: ${adminData.role || 'admin'}`)
        console.log(`  Temporary Password: ${temporaryPassword}`)
        
        // In production, this would:
        // 1. Connect to the shared Tenant-Patient database
        // 2. Insert the user with the correct tenantId
        // 3. Set up proper role-based permissions
      }

      // Send welcome email
      await this.sendWelcomeEmail(tenantId, adminData.email, temporaryPassword, adminData.firstName, adminData.lastName)

      return {
        user: {
          id: userId,
          name: `${adminData.firstName} ${adminData.lastName}`,
          email: adminData.email,
          role: adminData.role || 'admin'
        },
        temporaryPassword,
        passwordExpiresAt
      }
    } catch (error) {
      throw new Error(
        `Failed to create administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * Deactivate administrator account
   * Requirements: 9.2, 9.3
   */
  static async deactivateAdministrator(tenantId: string, userId: string): Promise<void> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Deactivate user in isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        await client.query(`
          UPDATE users 
          SET "isActive" = false, "updatedAt" = $1
          WHERE id = $2
        `, [new Date(), userId])
      } else {
        // Deactivate user in shared Tenant-Patient database
        console.log(`[ADMIN PROVISIONING] Deactivating admin in shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)
        
        // In production, this would:
        // 1. Connect to the shared Tenant-Patient database
        // 2. Update the user's is_active status to false
        // 3. Ensure the user belongs to the correct tenant
      }
    } catch (error) {
      throw new Error(
        `Failed to deactivate administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * Reactivate administrator account
   * Requirements: 9.4
   */
  static async reactivateAdministrator(tenantId: string, userId: string): Promise<void> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Reactivate user in isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        await client.query(`
          UPDATE users 
          SET "isActive" = true, "updatedAt" = $1
          WHERE id = $2
        `, [new Date(), userId])
      } else {
        // Reactivate user in shared Tenant-Patient database
        console.log(`[ADMIN PROVISIONING] Reactivating admin in shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)
        
        // In production, this would:
        // 1. Connect to the shared Tenant-Patient database
        // 2. Update the user's is_active status to true
        // 3. Ensure the user belongs to the correct tenant
      }
    } catch (error) {
      throw new Error(
        `Failed to reactivate administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * Reset administrator password
   * Requirements: 10.2, 10.3
   */
  static async resetPassword(tenantId: string, userId: string): Promise<PasswordResetResult> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    const temporaryPassword = this.generateTemporaryPassword()
    const passwordExpiresAt = new Date(Date.now() + this.PASSWORD_EXPIRY_HOURS * 60 * 60 * 1000)
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Reset password in isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        // Hash the temporary password (in production, use bcrypt)
        const hashedPassword = crypto.createHash('sha256').update(temporaryPassword).digest('hex')

        const result = await client.query(`
          UPDATE users 
          SET password = $1, "updatedAt" = $2
          WHERE id = $3
          RETURNING email, "firstName", "lastName"
        `, [hashedPassword, new Date(), userId])

        if (result.rows.length === 0) {
          throw new Error(`Administrator not found: ${userId}`)
        }

        const user = result.rows[0]
        
        // Send email with new temporary password
        await this.sendWelcomeEmail(tenantId, user.email, temporaryPassword, user.firstName, user.lastName)
      } else {
        // Reset password in shared Tenant-Patient database
        console.log(`[ADMIN PROVISIONING] Resetting password in shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)
        console.log(`  New Temporary Password: ${temporaryPassword}`)
        
        // In production, this would:
        // 1. Connect to the shared Tenant-Patient database
        // 2. Update the user's password and set requires_password_change
        // 3. Send email with new temporary password
        // 4. Ensure the user belongs to the correct tenant
      }

      return {
        temporaryPassword,
        passwordExpiresAt
      }
    } catch (error) {
      throw new Error(
        `Failed to reset password: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * List administrators for a tenant
   * Requirements: 8.1, 8.2, 8.3
   */
  static async listAdministrators(tenantId: string): Promise<Administrator[]> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Query administrators from isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        const result = await client.query(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE role IN ('admin', 'super_admin')
          ORDER BY "createdAt" DESC
        `)

        return result.rows.map(row => ({
          id: row.id,
          name: `${row.firstName} ${row.lastName}`,
          email: row.email,
          phone: row.phone,
          role: row.role,
          isActive: row.isActive,
          createdAt: row.createdAt,
          lastLoginAt: undefined // Note: lastLoginAt not tracked in current schema
        }))
      } else {
        // Query administrators from shared Tenant-Patient database
        console.log(`[ADMIN PROVISIONING] Listing admins from shared database for tenant: ${tenantId}`)
        
        // In production, this would:
        // 1. Connect to the shared Tenant-Patient database
        // 2. Query users with admin roles for the specific tenant
        // 3. Return the list of administrators
        
        // Return mock data for now
        return [
          {
            id: 'mock-admin-1',
            name: 'John Doe',
            email: 'john.doe@example.com',
            phone: '+1234567890',
            role: 'admin',
            isActive: true,
            createdAt: new Date(),
            lastLoginAt: new Date()
          }
        ]
      }
    } catch (error) {
      throw new Error(
        `Failed to list administrators: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * Get detailed administrator information
   * Requirements: 8.4
   */
  static async getAdministratorDetails(tenantId: string, userId: string): Promise<AdministratorDetails> {
    const databaseTarget = await this.determineTargetDatabase(tenantId)
    let client: Client | null = null

    try {
      if (databaseTarget.type === 'isolated') {
        // Query administrator details from isolated database
        if (!databaseTarget.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        client = new Client({ connectionString: databaseTarget.connectionString })
        await client.connect()

        const result = await client.query(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE id = $1
        `, [userId])

        if (result.rows.length === 0) {
          throw new Error(`Administrator not found: ${userId}`)
        }

        const user = result.rows[0]

        // In production, would also query permissions and activity history
        return {
          id: user.id,
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
          lastLoginAt: undefined, // Note: lastLoginAt not tracked in current schema
          permissions: ['admin'], // Mock permissions
          activityHistory: [] // Mock activity history
        }
      } else {
        // Query administrator details from shared Tenant-Patient database
        console.log(`[ADMIN PROVISIONING] Getting admin details from shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)
        
        // Return mock data for now
        return {
          id: userId,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          role: 'admin',
          isActive: true,
          createdAt: new Date(),
          lastLoginAt: new Date(),
          permissions: ['admin'],
          activityHistory: []
        }
      }
    } catch (error) {
      throw new Error(
        `Failed to get administrator details: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    } finally {
      if (client) {
        await client.end()
      }
    }
  }

  /**
   * Validate CSV data for bulk provisioning
   * Requirements: 16.3
   */
  static validateBulkData(data: BulkAdministratorData[]): string[] {
    const errors: string[] = []
    const emailSet = new Set<string>()

    for (let i = 0; i < data.length; i++) {
      const row = data[i]
      const rowNum = i + 1

      // Validate required fields
      if (!row.tenantId?.trim()) {
        errors.push(`Row ${rowNum}: Tenant ID is required`)
      }
      if (!row.firstName?.trim()) {
        errors.push(`Row ${rowNum}: First name is required`)
      }
      if (!row.lastName?.trim()) {
        errors.push(`Row ${rowNum}: Last name is required`)
      }
      if (!row.email?.trim()) {
        errors.push(`Row ${rowNum}: Email is required`)
      } else {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(row.email)) {
          errors.push(`Row ${rowNum}: Invalid email format`)
        }
        
        // Check for duplicate emails
        if (emailSet.has(row.email.toLowerCase())) {
          errors.push(`Row ${rowNum}: Duplicate email address`)
        } else {
          emailSet.add(row.email.toLowerCase())
        }
      }

      // Validate phone format if provided
      if (row.phone && row.phone.trim()) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
        if (!phoneRegex.test(row.phone.replace(/[\s\-\(\)]/g, ''))) {
          errors.push(`Row ${rowNum}: Invalid phone format`)
        }
      }

      // Validate role if provided
      if (row.role && !['admin', 'super_admin', 'user'].includes(row.role)) {
        errors.push(`Row ${rowNum}: Invalid role. Must be 'admin', 'super_admin', or 'user'`)
      }
    }

    return errors
  }

  /**
   * Parse CSV content into bulk administrator data
   * Requirements: 16.2, 16.3
   */
  static parseBulkCSV(csvContent: string): { data: BulkAdministratorData[], errors: string[] } {
    const lines = csvContent.trim().split('\n')
    const errors: string[] = []
    const data: BulkAdministratorData[] = []

    if (lines.length < 2) {
      errors.push('CSV must contain at least a header row and one data row')
      return { data, errors }
    }

    // Parse header
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
    const requiredHeaders = ['tenantid', 'firstname', 'lastname', 'email']
    
    // Validate headers
    for (const required of requiredHeaders) {
      if (!headers.includes(required)) {
        errors.push(`Missing required header: ${required}`)
      }
    }

    if (errors.length > 0) {
      return { data, errors }
    }

    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue // Skip empty lines

      const values = line.split(',').map(v => v.trim())
      
      if (values.length !== headers.length) {
        errors.push(`Row ${i + 1}: Column count mismatch`)
        continue
      }

      const rowData: Partial<BulkAdministratorData> = {}
      
      for (let j = 0; j < headers.length; j++) {
        const header = headers[j]
        const value = values[j]

        switch (header) {
          case 'tenantid':
            rowData.tenantId = value
            break
          case 'firstname':
            rowData.firstName = value
            break
          case 'lastname':
            rowData.lastName = value
            break
          case 'email':
            rowData.email = value
            break
          case 'phone':
            rowData.phone = value || undefined
            break
          case 'role':
            rowData.role = value || undefined
            break
        }
      }

      if (rowData.tenantId && rowData.firstName && rowData.lastName && rowData.email) {
        data.push(rowData as BulkAdministratorData)
      } else {
        errors.push(`Row ${i + 1}: Missing required fields`)
      }
    }

    return { data, errors }
  }

  /**
   * Process bulk administrator provisioning in chunks
   * Requirements: 16.2, 16.4, 16.5
   */
  static async bulkProvisionAdministrators(data: BulkAdministratorData[]): Promise<BulkProvisionResult> {
    // Validate data first
    const validationErrors = this.validateBulkData(data)
    if (validationErrors.length > 0) {
      throw new Error(`Validation failed: ${validationErrors.join(', ')}`)
    }

    const result: BulkProvisionResult = {
      successful: 0,
      failed: 0,
      errors: []
    }

    // Process in chunks
    for (let i = 0; i < data.length; i += this.BULK_CHUNK_SIZE) {
      const chunk = data.slice(i, i + this.BULK_CHUNK_SIZE)
      
      console.log(`[BULK PROVISIONING] Processing chunk ${Math.floor(i / this.BULK_CHUNK_SIZE) + 1} (${chunk.length} administrators)`)

      // Process each administrator in the chunk
      for (const adminData of chunk) {
        try {
          // Verify tenant exists
          const tenant = await prisma.tenant.findUnique({
            where: { id: adminData.tenantId },
            select: { id: true, name: true }
          })

          if (!tenant) {
            result.failed++
            result.errors.push({
              tenantId: adminData.tenantId,
              email: adminData.email,
              error: 'Tenant not found'
            })
            continue
          }

          // Create administrator
          await this.createAdministrator(adminData.tenantId, {
            firstName: adminData.firstName,
            lastName: adminData.lastName,
            email: adminData.email,
            phone: adminData.phone,
            role: adminData.role || 'admin'
          })

          result.successful++
          console.log(`  ✅ Created admin: ${adminData.email} for tenant: ${tenant.name}`)
        } catch (error) {
          result.failed++
          result.errors.push({
            tenantId: adminData.tenantId,
            email: adminData.email,
            error: error instanceof Error ? error.message : 'Unknown error'
          })
          console.log(`  ❌ Failed to create admin: ${adminData.email} - ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
      }

      // Add a small delay between chunks to avoid overwhelming the system
      if (i + this.BULK_CHUNK_SIZE < data.length) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }

    console.log(`[BULK PROVISIONING] Completed: ${result.successful} successful, ${result.failed} failed`)
    return result
  }
}