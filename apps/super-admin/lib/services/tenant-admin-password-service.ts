/**
 * Tenant Administrator Password Service
 * 
 * Manages password operations for tenant administrators across different deployment models.
 * Handles cross-database password updates, secure password generation, and email notifications.
 * 
 * Requirements: 5.2, 5.5, 5.6
 */

import { prisma } from '@/lib/db'
import { PasswordManagementService } from './password-management-service'
import {
  DatabaseConfigurationService,
  DatabaseEncryptionService,
  sendTenantAdminWelcomeEmail,
  querySharedDb
} from '@healthai/services'
import { Client } from 'pg'
import crypto from 'crypto'

export interface TenantAdmin {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  role: string
  isActive: boolean
  createdAt: Date
  lastLoginAt?: Date
}

export interface PasswordResetOptions {
  generatePassword?: boolean
  customPassword?: string
  sendEmail?: boolean
  emailTemplate?: string
}

export interface PasswordResetResponse {
  success: boolean
  password?: string // Only returned when sendEmail is false
  emailSent?: boolean
  error?: string
}

export interface TenantDatabaseConnection {
  type: 'shared' | 'isolated'
  connectionString?: string
  tenantId: string
}

export class TenantAdminPasswordService {
  private static readonly PASSWORD_EXPIRY_HOURS = 24

  /**
   * Determine the correct database connection for a tenant
   * Requirements: 5.2, 5.5
   */
  static async getTenantDatabaseConnection(tenantId: string): Promise<TenantDatabaseConnection> {
    try {
      // Get tenant deployment model and database configuration
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          deploymentModel: true,
          dedicatedDatabaseUrl: true,
          databasePassword: true
        }
      })

      if (!tenant) {
        throw new Error(`Tenant not found: ${tenantId}`)
      }

      if (tenant.deploymentModel === 'isolated') {
        // For isolated deployments, get the encrypted connection string
        let connectionString: string

        if (tenant.dedicatedDatabaseUrl) {
          // Decrypt from dedicatedDatabaseUrl (preferred)
          const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
          const config = await DatabaseConfigurationService.decryptConnectionString(encryptedData)
          connectionString = DatabaseEncryptionService.buildConnectionString(config)
        } else if (tenant.databasePassword) {
          // Fall back to databasePassword field
          const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
          connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        } else {
          throw new Error(`No database configuration found for isolated tenant: ${tenantId}`)
        }

        return {
          type: 'isolated',
          connectionString,
          tenantId
        }
      } else {
        // For shared deployments, use the shared tenant-patient database
        return {
          type: 'shared',
          tenantId
        }
      }
    } catch (error) {
      throw new Error(
        `Failed to get tenant database connection: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Validate tenant database connection
   * Requirements: 5.5
   */
  static async validateTenantDatabaseConnection(tenantId: string): Promise<boolean> {
    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)

      if (connection.type === 'isolated') {
        if (!connection.connectionString) {
          return false
        }

        // Test the connection
        const client = new Client({ connectionString: connection.connectionString })
        try {
          await client.connect()
          await client.query('SELECT 1')
          await client.end()
          return true
        } catch (error) {
          console.error(`Database connection test failed for tenant ${tenantId}:`, error)
          return false
        }
      } else {
        // For shared deployments, assume connection is valid
        // In production, this would test the shared database connection
        return true
      }
    } catch (error) {
      console.error(`Failed to validate database connection for tenant ${tenantId}:`, error)
      return false
    }
  }

  /**
   * Get list of tenant administrators
   * Requirements: 5.2, 5.5
   */
  static async getTenantAdmins(tenantId: string): Promise<TenantAdmin[]> {
    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)

      if (connection.type === 'isolated') {
        if (!connection.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        const client = new Client({ connectionString: connection.connectionString })
        try {
          await client.connect()

          const result = await client.query(`
            SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
            FROM users
            WHERE role IN ('admin', 'super_admin') AND "tenantId" = $1
            ORDER BY "createdAt" DESC
          `, [tenantId])

          return result.rows.map(row => ({
            id: row.id,
            email: row.email,
            firstName: row.firstName,
            lastName: row.lastName,
            phone: row.phone,
            role: row.role,
            isActive: row.isActive,
            createdAt: row.createdAt,
            lastLoginAt: row.lastLoginAt
          }))
        } finally {
          await client.end()
        }
      } else {
        // For shared deployments, query the shared tenant-patient database
        console.log(`[TENANT ADMIN PASSWORD] Querying shared database for tenant: ${tenantId}`)



        const result = await querySharedDb(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE role IN ('admin', 'super_admin') AND "tenantId" = $1
          ORDER BY "createdAt" DESC
        `, [tenantId])

        return result.rows.map((row: any) => ({
          id: row.id,
          email: row.email,
          firstName: row.firstName,
          lastName: row.lastName,
          phone: row.phone,
          role: row.role,
          isActive: row.isActive,
          createdAt: row.createdAt,
          lastLoginAt: undefined
        }))
      }
    } catch (error) {
      throw new Error(
        `Failed to get tenant administrators: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Reset tenant administrator password
   * Requirements: 5.2, 5.3, 5.4, 5.5, 5.6
   */
  static async resetTenantAdminPassword(
    tenantId: string,
    userId: string,
    options: PasswordResetOptions = {}
  ): Promise<PasswordResetResponse> {
    try {
      const {
        generatePassword = true,
        customPassword,
        sendEmail = true
      } = options

      // Validate inputs
      if (!generatePassword && !customPassword) {
        throw new Error('Either generatePassword must be true or customPassword must be provided')
      }

      if (customPassword) {
        const validation = PasswordManagementService.validateTenantAdminPassword(customPassword)
        if (!validation.isValid) {
          throw new Error(`Password validation failed: ${validation.feedback.join(', ')}`)
        }
      }

      // Get tenant type to determine database
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { type: true, deploymentModel: true }
      })

      if (!tenant) {
        throw new Error(`Tenant not found: ${tenantId}`)
      }

      // Get database connection
      const connection = await this.getTenantDatabaseConnection(tenantId)

      // Generate or use provided password
      const newPassword = generatePassword
        ? PasswordManagementService.generateTenantAdminPassword()
        : customPassword!

      // Hash the password
      const hashedPassword = await PasswordManagementService.hashPassword(newPassword)

      let userEmail: string
      let userName: string

      if (connection.type === 'isolated') {
        if (!connection.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        const client = new Client({ connectionString: connection.connectionString })
        try {
          await client.connect()

          // Update password in isolated database
          const result = await client.query(`
            UPDATE users 
            SET password = $1, "updatedAt" = $2
            WHERE id = $3 AND "tenantId" = $4
            RETURNING email, "firstName", "lastName"
          `, [hashedPassword, new Date(), userId, tenantId])

          if (result.rows.length === 0) {
            throw new Error(`Administrator not found: ${userId}`)
          }

          const user = result.rows[0]
          userEmail = user.email
          userName = `${user.firstName} ${user.lastName}`
        } finally {
          await client.end()
        }
      } else {
        // Shared deployment - check organization type
        if (tenant.type === 'diagnostic_center') {
          console.log(`[TENANT ADMIN PASSWORD] Updating password in DIAGNOSTIC database`)
          console.log(`  Tenant ID: ${tenantId}`)
          console.log(`  User ID: ${userId}`)

          const { getDiagnosticTenantContext } = await import('@healthai/database')
          const { db } = await getDiagnosticTenantContext(tenantId)

          const user = await db.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
            select: {
              email: true,
              firstName: true,
              lastName: true
            }
          })

          userEmail = user.email
          userName = `${user.firstName} ${user.lastName}`
        } else {
          // Update password in shared Application database
          console.log(`[TENANT ADMIN PASSWORD] Updating password in shared database`)
          console.log(`  Tenant ID: ${tenantId}`)
          console.log(`  User ID: ${userId}`)

          const result = await querySharedDb(`
          UPDATE users 
          SET password = $1, "updatedAt" = $2
          WHERE id = $3 AND "tenantId" = $4
          RETURNING email, "firstName", "lastName"
        `, [hashedPassword, new Date(), userId, tenantId])

          if (result.rows.length === 0) {
            throw new Error(`Administrator not found: ${userId}`)
          }

          const user = result.rows[0]
          userEmail = user.email
          userName = `${user.firstName} ${user.lastName}`
        }
      }

      // Sync password update to AuthIdentity (Unified Auth)
      if (userEmail) {
        try {
          console.log(`[TENANT ADMIN PASSWORD] Syncing password update to AuthIdentity for ${userEmail}`)
          await prisma.authIdentity.update({
            where: { email: userEmail },
            data: { passwordHash: hashedPassword }
          })
          console.log(`  ✅ Successfully synced password to AuthIdentity`)
        } catch (e) {
          console.warn(`Failed to sync password reset to AuthIdentity for ${userEmail}`, e)
        }
      }

      // Send email if requested
      // Email sending is handled by PlatformIntegrationService via sendTenantAdminWelcomeEmail
      let emailSent = false
      if (sendEmail) {
        try {
          // Get tenant information for email
          const tenantInfo = await prisma.tenant.findUnique({
            where: { id: tenantId },
            select: { name: true, tenantPortalUrl: true }
          })

          if (tenantInfo) {
            const loginUrl = tenantInfo.tenantPortalUrl || process.env.TENANT_PORTAL_URL || 'http://localhost:3001'

            await sendTenantAdminWelcomeEmail(tenantId, userEmail, {
              email: userEmail,
              password: newPassword,
              tenantName: tenantInfo.name,
              loginUrl
            })
            emailSent = true
          }
        } catch (emailError) {
          console.error('Failed to send password reset email:', emailError)
          // Don't fail the password reset if email fails
        }
      }

      // Return success with the new password
      return {
        success: true,
        password: newPassword,
        emailSent
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Get tenant administrator by ID
   * Requirements: 5.2, 5.5
   */
  static async getTenantAdminById(tenantId: string, userId: string): Promise<TenantAdmin | null> {
    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)

      if (connection.type === 'isolated') {
        if (!connection.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        const client = new Client({ connectionString: connection.connectionString })
        try {
          await client.connect()

          const result = await client.query(`
            SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
            FROM users
            WHERE id = $1 AND "tenantId" = $2 AND role IN ('admin', 'super_admin')
          `, [userId, tenantId])

          if (result.rows.length === 0) {
            return null
          }

          const row = result.rows[0]
          return {
            id: row.id,
            email: row.email,
            firstName: row.firstName,
            lastName: row.lastName,
            phone: row.phone,
            role: row.role,
            isActive: row.isActive,
            createdAt: row.createdAt,
            lastLoginAt: undefined
          }
        } finally {
          await client.end()
        }
      } else {
        // Query shared tenant-patient database
        console.log(`[TENANT ADMIN PASSWORD] Querying admin from shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)



        const result = await querySharedDb(`
          SELECT id, email, "firstName", "lastName", phone, role, "isActive", "createdAt"
          FROM users
          WHERE id = $1 AND "tenantId" = $2 AND role IN ('admin', 'super_admin')
        `, [userId, tenantId])

        if (result.rows.length === 0) {
          return null
        }

        const row = result.rows[0]
        return {
          id: row.id,
          email: row.email,
          firstName: row.firstName,
          lastName: row.lastName,
          phone: row.phone,
          role: row.role,
          isActive: row.isActive,
          createdAt: row.createdAt,
          lastLoginAt: undefined
        }
      }
    } catch (error) {
      throw new Error(
        `Failed to get tenant administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Update tenant administrator status (activate/deactivate)
   * Requirements: 5.2, 5.5, 5.6
   */
  static async updateTenantAdminStatus(
    tenantId: string,
    userId: string,
    isActive: boolean
  ): Promise<void> {
    try {
      const connection = await this.getTenantDatabaseConnection(tenantId)

      if (connection.type === 'isolated') {
        if (!connection.connectionString) {
          throw new Error('Connection string required for isolated deployment')
        }

        const client = new Client({ connectionString: connection.connectionString })
        try {
          await client.connect()

          const result = await client.query(`
            UPDATE users 
            SET "isActive" = $1, "updatedAt" = $2
            WHERE id = $3 AND "tenantId" = $4
            RETURNING id
          `, [isActive, new Date(), userId, tenantId])

          if (result.rows.length === 0) {
            throw new Error(`Administrator not found: ${userId}`)
          }
        } finally {
          await client.end()
        }
      } else {
        // Update in shared tenant-patient database
        console.log(`[TENANT ADMIN PASSWORD] Updating admin status in shared database`)
        console.log(`  Tenant ID: ${tenantId}`)
        console.log(`  User ID: ${userId}`)
        console.log(`  Active: ${isActive}`)



        const result = await querySharedDb(`
          UPDATE users 
          SET "isActive" = $1, "updatedAt" = $2
          WHERE id = $3 AND "tenantId" = $4
          RETURNING id
        `, [isActive, new Date(), userId, tenantId])

        if (result.rows.length === 0) {
          throw new Error(`Administrator not found: ${userId}`)
        }
      }
    } catch (error) {
      throw new Error(
        `Failed to update administrator status: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Get password reset history for audit purposes
   * Requirements: 5.6
   */
  static async getPasswordResetHistory(tenantId: string, userId?: string): Promise<any[]> {
    try {
      const whereClause: any = { tenantId }
      if (userId) {
        whereClause.userId = userId
      }

      const history = await prisma.tenantAdminTemporaryPassword.findMany({
        where: whereClause,
        select: {
          id: true,
          userId: true,
          userEmail: true,
          createdAt: true,
          expiresAt: true,
          isUsed: true,
          usedAt: true,
          createdBy: true
        },
        orderBy: { createdAt: 'desc' },
        take: 50 // Limit to last 50 records
      })

      return history
    } catch (error) {
      throw new Error(
        `Failed to get password reset history: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Clean up expired temporary passwords
   * Requirements: 5.6
   */
  static async cleanupExpiredPasswords(): Promise<number> {
    try {
      const result = await prisma.tenantAdminTemporaryPassword.deleteMany({
        where: {
          expiresAt: {
            lt: new Date()
          }
        }
      })

      return result.count
    } catch (error) {
      console.error('Failed to cleanup expired passwords:', error)
      return 0
    }
  }
}