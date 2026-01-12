import { managementDb, getTenantContext, ApplicationTypes, ManagementTypes } from '@healthai/database'
import { AuthIdentityService } from './auth-identity-service'
import bcrypt from 'bcryptjs'

export interface PasswordMigrationResult {
  totalUsers: number
  migratedUsers: number
  failedUsers: string[]
  errors: string[]
  skippedUsers: number
  duplicateEmails: string[]
}

export interface ValidationResult {
  isValid: boolean
  totalUsers: number
  validatedUsers: number
  failedValidations: string[]
  errors: string[]
}

export interface RollbackResult {
  totalIdentities: number
  removedIdentities: number
  restoredPasswords: number
  failedRollbacks: string[]
  errors: string[]
}

export interface MigrationError {
  type: 'DUPLICATE_EMAIL' | 'HASH_CORRUPTION' | 'TENANT_MISMATCH' | 'ROLLBACK_FAILED' | 'DATABASE_ERROR'
  userId: string
  email: string
  details: string
  recoverable: boolean
}

/**
 * Service for migrating user passwords from tenant User tables to centralized AuthIdentity table
 */
export class PasswordMigrationService {
  private static readonly BATCH_SIZE = 100
  private static readonly MAX_RETRIES = 3

  /**
   * Migrate all user passwords from a tenant's User table to AuthIdentity table
   */
  static async migrateUserPasswords(tenantId: string): Promise<PasswordMigrationResult> {
    const result: PasswordMigrationResult = {
      totalUsers: 0,
      migratedUsers: 0,
      failedUsers: [],
      errors: [],
      skippedUsers: 0,
      duplicateEmails: []
    }

    try {
      console.log(`[PasswordMigrationService] Starting migration for tenant ${tenantId}`)
      
      // Get tenant context and database connections
      const { db: tenantDb, management } = await getTenantContext(tenantId)
      
      // Get tenant info for portal assignment
      const tenant = await management.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true, name: true, type: true }
      })

      if (!tenant) {
        throw new Error(`Tenant ${tenantId} not found`)
      }

      // Get all users with passwords from tenant database
      const users = await tenantDb.user.findMany({
        where: {
          password: { not: null },
          tenantId: tenantId
        },
        select: {
          id: true,
          email: true,
          password: true,
          role: true,
          firstName: true,
          lastName: true,
          tenantId: true,
          phone: true,
          createdAt: true,
          updatedAt: true,
          patientId: true,
          avatar: true,
          isActive: true
        }
      })

      result.totalUsers = users.length
      console.log(`[PasswordMigrationService] Found ${users.length} users with passwords to migrate`)

      if (users.length === 0) {
        console.log(`[PasswordMigrationService] No users with passwords found for tenant ${tenantId}`)
        return result
      }

      // Process users in batches
      for (let i = 0; i < users.length; i += this.BATCH_SIZE) {
        const batch = users.slice(i, i + this.BATCH_SIZE)
        console.log(`[PasswordMigrationService] Processing batch ${Math.floor(i / this.BATCH_SIZE) + 1}/${Math.ceil(users.length / this.BATCH_SIZE)}`)

        for (const user of batch) {
          try {
            await this.migrateUserPassword(user, tenant.type, result)
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error'
            console.error(`[PasswordMigrationService] Failed to migrate user ${user.id} (${user.email}):`, errorMsg)
            result.failedUsers.push(user.email)
            result.errors.push(`User ${user.email}: ${errorMsg}`)
          }
        }
      }

      console.log(`[PasswordMigrationService] Migration completed for tenant ${tenantId}. Migrated: ${result.migratedUsers}, Failed: ${result.failedUsers.length}, Skipped: ${result.skippedUsers}`)
      return result

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`[PasswordMigrationService] Migration failed for tenant ${tenantId}:`, errorMsg)
      result.errors.push(`Migration failed: ${errorMsg}`)
      return result
    }
  }

  /**
   * Migrate a single user's password to AuthIdentity
   */
  private static async migrateUserPassword(
    user: ApplicationTypes.User,
    tenantType: string,
    result: PasswordMigrationResult
  ): Promise<void> {
    if (!user.password) {
      result.skippedUsers++
      return
    }

    // Check if AuthIdentity already exists for this email
    const existingIdentity = await AuthIdentityService.findIdentity(user.email)
    if (existingIdentity) {
      console.log(`[PasswordMigrationService] AuthIdentity already exists for ${user.email}, skipping`)
      result.duplicateEmails.push(user.email)
      result.skippedUsers++
      return
    }

    // Validate password hash format
    if (!this.isValidBcryptHash(user.password)) {
      throw new Error(`Invalid password hash format for user ${user.email}`)
    }

    // Create AuthIdentity record
    await AuthIdentityService.createIdentity({
      email: user.email,
      password: undefined, // Don't re-hash, we'll set passwordHash directly
      userId: user.id,
      tenantId: user.tenantId,
      portal: this.getPortalFromTenantType(tenantType),
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName
    })

    // Update the AuthIdentity with the existing password hash
    await managementDb.authIdentity.update({
      where: { email: user.email },
      data: {
        passwordHash: user.password, // Copy existing hash directly
        updatedAt: new Date()
      }
    })

    result.migratedUsers++
    console.log(`[PasswordMigrationService] Successfully migrated user ${user.email}`)
  }

  /**
   * Validate that all users can authenticate via the new system
   */
  static async validateMigration(tenantId: string): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      totalUsers: 0,
      validatedUsers: 0,
      failedValidations: [],
      errors: []
    }

    try {
      console.log(`[PasswordMigrationService] Starting validation for tenant ${tenantId}`)
      
      const { db: tenantDb } = await getTenantContext(tenantId)

      // Get all users from tenant database
      const users = await tenantDb.user.findMany({
        where: { tenantId: tenantId },
        select: {
          id: true,
          email: true,
          role: true
        }
      })

      result.totalUsers = users.length

      for (const user of users) {
        try {
          // Check if AuthIdentity exists
          const identity = await AuthIdentityService.findIdentity(user.email)
          if (!identity) {
            result.failedValidations.push(user.email)
            result.errors.push(`No AuthIdentity found for user ${user.email}`)
            result.isValid = false
            continue
          }

          // Validate the identity has correct tenant and user linkage
          if (identity.userId !== user.id) {
            result.failedValidations.push(user.email)
            result.errors.push(`AuthIdentity userId mismatch for ${user.email}`)
            result.isValid = false
            continue
          }

          if (identity.tenantId !== tenantId) {
            result.failedValidations.push(user.email)
            result.errors.push(`AuthIdentity tenantId mismatch for ${user.email}`)
            result.isValid = false
            continue
          }

          result.validatedUsers++

        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error'
          result.failedValidations.push(user.email)
          result.errors.push(`Validation error for ${user.email}: ${errorMsg}`)
          result.isValid = false
        }
      }

      console.log(`[PasswordMigrationService] Validation completed for tenant ${tenantId}. Valid: ${result.isValid}, Validated: ${result.validatedUsers}/${result.totalUsers}`)
      return result

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`[PasswordMigrationService] Validation failed for tenant ${tenantId}:`, errorMsg)
      result.errors.push(`Validation failed: ${errorMsg}`)
      result.isValid = false
      return result
    }
  }

  /**
   * Rollback migration by removing AuthIdentity records and restoring passwords to User table
   */
  static async rollbackMigration(tenantId: string): Promise<RollbackResult> {
    const result: RollbackResult = {
      totalIdentities: 0,
      removedIdentities: 0,
      restoredPasswords: 0,
      failedRollbacks: [],
      errors: []
    }

    try {
      console.log(`[PasswordMigrationService] Starting rollback for tenant ${tenantId}`)
      
      const { db: tenantDb } = await getTenantContext(tenantId)

      // Get all AuthIdentity records for this tenant
      const identities = await managementDb.authIdentity.findMany({
        where: { tenantId: tenantId },
        select: {
          id: true,
          email: true,
          passwordHash: true,
          userId: true
        }
      })

      result.totalIdentities = identities.length

      for (const identity of identities) {
        try {
          // Restore password to User table if it exists
          if (identity.passwordHash && identity.userId) {
            await tenantDb.user.update({
              where: { id: identity.userId },
              data: {
                password: identity.passwordHash,
                updatedAt: new Date()
              }
            })
            result.restoredPasswords++
          }

          // Remove AuthIdentity record
          await managementDb.authIdentity.delete({
            where: { id: identity.id }
          })
          result.removedIdentities++

          console.log(`[PasswordMigrationService] Successfully rolled back user ${identity.email}`)

        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error'
          console.error(`[PasswordMigrationService] Failed to rollback user ${identity.email}:`, errorMsg)
          result.failedRollbacks.push(identity.email)
          result.errors.push(`User ${identity.email}: ${errorMsg}`)
        }
      }

      console.log(`[PasswordMigrationService] Rollback completed for tenant ${tenantId}. Removed: ${result.removedIdentities}, Restored: ${result.restoredPasswords}`)
      return result

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`[PasswordMigrationService] Rollback failed for tenant ${tenantId}:`, errorMsg)
      result.errors.push(`Rollback failed: ${errorMsg}`)
      return result
    }
  }

  /**
   * Clear all password fields in User table after successful migration
   */
  static async clearUserPasswords(tenantId: string): Promise<{ clearedUsers: number; errors: string[] }> {
    const result: { clearedUsers: number; errors: string[] } = { clearedUsers: 0, errors: [] }

    try {
      console.log(`[PasswordMigrationService] Clearing password fields for tenant ${tenantId}`)
      
      const { db: tenantDb } = await getTenantContext(tenantId)

      // Update all users to set password to null
      const updateResult = await tenantDb.user.updateMany({
        where: {
          tenantId: tenantId,
          password: { not: null }
        },
        data: {
          password: null,
          updatedAt: new Date()
        }
      })

      result.clearedUsers = updateResult.count
      console.log(`[PasswordMigrationService] Cleared passwords for ${result.clearedUsers} users in tenant ${tenantId}`)

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`[PasswordMigrationService] Failed to clear passwords for tenant ${tenantId}:`, errorMsg)
      result.errors.push(`Clear passwords failed: ${errorMsg}`)
    }

    return result
  }

  /**
   * Get all tenants that need migration (have users with passwords)
   */
  static async getTenantsNeedingMigration(): Promise<string[]> {
    try {
      const tenants = await managementDb.tenant.findMany({
        where: { status: 'active' },
        select: { id: true }
      })

      const tenantsNeedingMigration: string[] = []

      for (const tenant of tenants) {
        try {
          const { db: tenantDb } = await getTenantContext(tenant.id)
          
          const userCount = await tenantDb.user.count({
            where: {
              tenantId: tenant.id,
              password: { not: null }
            }
          })

          if (userCount > 0) {
            tenantsNeedingMigration.push(tenant.id)
          }
        } catch (error) {
          console.error(`[PasswordMigrationService] Error checking tenant ${tenant.id}:`, error)
        }
      }

      return tenantsNeedingMigration
    } catch (error) {
      console.error(`[PasswordMigrationService] Error getting tenants needing migration:`, error)
      return []
    }
  }

  /**
   * Handle migration errors with appropriate recovery strategies
   */
  private static async handleMigrationError(error: MigrationError): Promise<void> {
    console.error(`[PasswordMigrationService] Migration error:`, error)

    // Log error with full context for debugging
    const logEntry = {
      timestamp: new Date().toISOString(),
      type: error.type,
      userId: error.userId,
      email: error.email,
      details: error.details,
      recoverable: error.recoverable
    }

    console.error(`[PasswordMigrationService] Error details:`, JSON.stringify(logEntry, null, 2))

    // Attempt recovery if possible
    if (error.recoverable) {
      await this.attemptRecovery(error)
    } else {
      // Mark for manual intervention
      await this.flagForManualReview(error)
    }
  }

  /**
   * Attempt to recover from recoverable errors
   */
  private static async attemptRecovery(error: MigrationError): Promise<void> {
    console.log(`[PasswordMigrationService] Attempting recovery for error type: ${error.type}`)
    
    switch (error.type) {
      case 'DUPLICATE_EMAIL':
        // For duplicate emails, we can skip the migration as the identity already exists
        console.log(`[PasswordMigrationService] Skipping duplicate email ${error.email}`)
        break
      case 'HASH_CORRUPTION':
        // For hash corruption, we could potentially regenerate the hash
        console.log(`[PasswordMigrationService] Hash corruption detected for ${error.email}, manual intervention required`)
        break
      default:
        console.log(`[PasswordMigrationService] No recovery strategy for error type: ${error.type}`)
    }
  }

  /**
   * Flag error for manual review
   */
  private static async flagForManualReview(error: MigrationError): Promise<void> {
    console.error(`[PasswordMigrationService] Flagging for manual review:`, error)
    
    // In a production system, this would create a ticket or alert
    // For now, we'll log it prominently
    console.error(`
    ========================================
    MANUAL INTERVENTION REQUIRED
    ========================================
    Error Type: ${error.type}
    User ID: ${error.userId}
    Email: ${error.email}
    Details: ${error.details}
    Timestamp: ${new Date().toISOString()}
    ========================================
    `)
  }

  /**
   * Validate that a string is a valid bcrypt hash
   */
  private static isValidBcryptHash(hash: string): boolean {
    // Bcrypt hashes start with $2a$, $2b$, $2x$, or $2y$ and are 60 characters long
    const bcryptRegex = /^\$2[abxy]\$\d{2}\$[A-Za-z0-9./]{53}$/
    return bcryptRegex.test(hash)
  }

  /**
   * Map tenant type to portal identifier
   */
  private static getPortalFromTenantType(tenantType: string): string {
    switch (tenantType.toLowerCase()) {
      case 'diagnostic_center':
        return 'diagnostic'
      case 'hospital':
      case 'clinic':
        return 'tenant'
      default:
        return 'tenant'
    }
  }
}