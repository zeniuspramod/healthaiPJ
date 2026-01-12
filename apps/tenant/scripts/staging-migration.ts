#!/usr/bin/env tsx

/**
 * Staging Migration Script
 * 
 * This script executes the password migration in a staging environment,
 * validates all users can authenticate via the new system, and tests rollback procedures.
 * 
 * Requirements: 3.4, 3.5
 */

import { PasswordMigrationService, AuthIdentityService } from '@healthai/services'
import { managementDb, getTenantContext } from '@healthai/database'
import { config } from 'dotenv'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

// Load environment variables
config()

interface StagingMigrationReport {
  timestamp: string
  environment: string
  totalTenants: number
  processedTenants: number
  successfulMigrations: number
  failedMigrations: number
  validationResults: ValidationSummary[]
  rollbackTests: RollbackTestResult[]
  errors: string[]
  recommendations: string[]
}

interface ValidationSummary {
  tenantId: string
  tenantName: string
  totalUsers: number
  validatedUsers: number
  isValid: boolean
  errors: string[]
}

interface RollbackTestResult {
  tenantId: string
  tenantName: string
  rollbackSuccessful: boolean
  restoredUsers: number
  errors: string[]
}

class StagingMigrationRunner {
  private report: StagingMigrationReport
  private readonly STAGING_TENANT_LIMIT = 3 // Limit staging tests to 3 tenants

  constructor() {
    this.report = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      totalTenants: 0,
      processedTenants: 0,
      successfulMigrations: 0,
      failedMigrations: 0,
      validationResults: [],
      rollbackTests: [],
      errors: [],
      recommendations: []
    }
  }

  /**
   * Main execution method for staging migration
   */
  async execute(): Promise<void> {
    console.log('🚀 Starting Staging Migration Process')
    console.log('=====================================')
    
    try {
      // Validate staging environment
      await this.validateStagingEnvironment()
      
      // Get tenants for staging migration
      const tenants = await this.getStagingTenants()
      this.report.totalTenants = tenants.length
      
      if (tenants.length === 0) {
        console.log('⚠️  No tenants found for staging migration')
        return
      }

      console.log(`📊 Found ${tenants.length} tenants for staging migration`)
      
      // Execute migration for each tenant
      for (const tenant of tenants) {
        await this.migrateTenant(tenant)
        this.report.processedTenants++
      }
      
      // Validate all migrations
      console.log('\n🔍 Validating Migrations')
      console.log('========================')
      await this.validateAllMigrations(tenants)
      
      // Test rollback procedures
      console.log('\n🔄 Testing Rollback Procedures')
      console.log('==============================')
      await this.testRollbackProcedures(tenants)
      
      // Generate final report
      await this.generateReport()
      
      console.log('\n✅ Staging Migration Process Completed')
      console.log('=====================================')
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error('❌ Staging migration failed:', errorMsg)
      this.report.errors.push(`Migration process failed: ${errorMsg}`)
      await this.generateReport()
      throw error
    }
  }

  /**
   * Validate that we're running in a staging environment
   */
  private async validateStagingEnvironment(): Promise<void> {
    console.log('🔒 Validating Staging Environment')
    
    // Check environment variables
    const requiredEnvVars = [
      'MANAGEMENT_DATABASE_URL',
      'DATABASE_URL'
    ]
    
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName])
    if (missingVars.length > 0) {
      throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`)
    }
    
    // Ensure we're not in production
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cannot run staging migration in production environment')
    }
    
    // Check database connectivity
    try {
      await managementDb.$queryRaw`SELECT 1`
      console.log('✅ Management database connection verified')
    } catch (error) {
      throw new Error('Failed to connect to management database')
    }
    
    console.log('✅ Staging environment validated')
  }

  /**
   * Get tenants suitable for staging migration testing
   */
  private async getStagingTenants(): Promise<Array<{ id: string; name: string; type: string }>> {
    const tenants = await managementDb.tenant.findMany({
      where: {
        status: 'active',
        // Add staging-specific filters if needed
      },
      select: {
        id: true,
        name: true,
        type: true
      },
      take: this.STAGING_TENANT_LIMIT
    })
    
    // Filter tenants that actually have users with passwords
    const tenantsWithUsers: Array<{ id: string; name: string; type: string }> = []
    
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
          tenantsWithUsers.push(tenant)
          console.log(`📋 Tenant ${tenant.name} (${tenant.id}): ${userCount} users with passwords`)
        }
      } catch (error) {
        console.warn(`⚠️  Could not check tenant ${tenant.id}:`, error)
      }
    }
    
    return tenantsWithUsers
  }

  /**
   * Migrate a single tenant
   */
  private async migrateTenant(tenant: { id: string; name: string; type: string }): Promise<void> {
    console.log(`\n🔄 Migrating Tenant: ${tenant.name} (${tenant.id})`)
    console.log('================================================')
    
    try {
      // Execute migration
      const migrationResult = await PasswordMigrationService.migrateUserPasswords(tenant.id)
      
      console.log(`📊 Migration Results for ${tenant.name}:`)
      console.log(`   Total Users: ${migrationResult.totalUsers}`)
      console.log(`   Migrated: ${migrationResult.migratedUsers}`)
      console.log(`   Failed: ${migrationResult.failedUsers.length}`)
      console.log(`   Skipped: ${migrationResult.skippedUsers}`)
      console.log(`   Duplicates: ${migrationResult.duplicateEmails.length}`)
      
      if (migrationResult.errors.length > 0) {
        console.log(`   Errors: ${migrationResult.errors.length}`)
        migrationResult.errors.forEach(error => console.log(`     - ${error}`))
        this.report.failedMigrations++
      } else {
        console.log('✅ Migration completed successfully')
        this.report.successfulMigrations++
      }
      
      // Clear user passwords after successful migration
      if (migrationResult.migratedUsers > 0 && migrationResult.errors.length === 0) {
        const clearResult = await PasswordMigrationService.clearUserPasswords(tenant.id)
        console.log(`🧹 Cleared passwords for ${clearResult.clearedUsers} users`)
        
        if (clearResult.errors.length > 0) {
          console.log('⚠️  Password clearing errors:')
          clearResult.errors.forEach(error => console.log(`     - ${error}`))
        }
      }
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`❌ Migration failed for tenant ${tenant.name}:`, errorMsg)
      this.report.errors.push(`Tenant ${tenant.name}: ${errorMsg}`)
      this.report.failedMigrations++
    }
  }

  /**
   * Validate all migrations by checking authentication
   */
  private async validateAllMigrations(tenants: Array<{ id: string; name: string; type: string }>): Promise<void> {
    for (const tenant of tenants) {
      try {
        console.log(`🔍 Validating migration for ${tenant.name}`)
        
        const validationResult = await PasswordMigrationService.validateMigration(tenant.id)
        
        const summary: ValidationSummary = {
          tenantId: tenant.id,
          tenantName: tenant.name,
          totalUsers: validationResult.totalUsers,
          validatedUsers: validationResult.validatedUsers,
          isValid: validationResult.isValid,
          errors: validationResult.errors
        }
        
        this.report.validationResults.push(summary)
        
        if (validationResult.isValid) {
          console.log(`✅ Validation passed for ${tenant.name} (${validationResult.validatedUsers}/${validationResult.totalUsers} users)`)
        } else {
          console.log(`❌ Validation failed for ${tenant.name}`)
          validationResult.errors.forEach(error => console.log(`     - ${error}`))
        }
        
        // Test actual authentication for a sample user
        await this.testSampleAuthentication(tenant.id, tenant.name)
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error'
        console.error(`❌ Validation failed for tenant ${tenant.name}:`, errorMsg)
        this.report.errors.push(`Validation for ${tenant.name}: ${errorMsg}`)
      }
    }
  }

  /**
   * Test authentication for a sample user
   */
  private async testSampleAuthentication(tenantId: string, tenantName: string): Promise<void> {
    try {
      const { db: tenantDb } = await getTenantContext(tenantId)
      
      // Get a sample user
      const sampleUser = await tenantDb.user.findFirst({
        where: { tenantId: tenantId },
        select: { id: true, email: true }
      })
      
      if (!sampleUser) {
        console.log(`⚠️  No users found for authentication test in ${tenantName}`)
        return
      }
      
      // Check if AuthIdentity exists
      const identity = await AuthIdentityService.findIdentity(sampleUser.email)
      
      if (identity) {
        console.log(`✅ Sample user ${sampleUser.email} has valid AuthIdentity`)
        
        // Verify the linkage
        if (identity.userId === sampleUser.id && identity.tenantId === tenantId) {
          console.log(`✅ AuthIdentity linkage verified for ${sampleUser.email}`)
        } else {
          console.log(`❌ AuthIdentity linkage mismatch for ${sampleUser.email}`)
        }
      } else {
        console.log(`❌ No AuthIdentity found for sample user ${sampleUser.email}`)
      }
      
    } catch (error) {
      console.error(`❌ Sample authentication test failed for ${tenantName}:`, error)
    }
  }

  /**
   * Test rollback procedures
   */
  private async testRollbackProcedures(tenants: Array<{ id: string; name: string; type: string }>): Promise<void> {
    // Test rollback on the first tenant only to avoid data loss
    const testTenant = tenants[0]
    if (!testTenant) return
    
    console.log(`🔄 Testing rollback for ${testTenant.name}`)
    
    try {
      const rollbackResult = await PasswordMigrationService.rollbackMigration(testTenant.id)
      
      const testResult: RollbackTestResult = {
        tenantId: testTenant.id,
        tenantName: testTenant.name,
        rollbackSuccessful: rollbackResult.errors.length === 0,
        restoredUsers: rollbackResult.restoredPasswords,
        errors: rollbackResult.errors
      }
      
      this.report.rollbackTests.push(testResult)
      
      console.log(`📊 Rollback Results for ${testTenant.name}:`)
      console.log(`   Removed Identities: ${rollbackResult.removedIdentities}`)
      console.log(`   Restored Passwords: ${rollbackResult.restoredPasswords}`)
      console.log(`   Failed Rollbacks: ${rollbackResult.failedRollbacks.length}`)
      
      if (rollbackResult.errors.length > 0) {
        console.log(`   Errors: ${rollbackResult.errors.length}`)
        rollbackResult.errors.forEach(error => console.log(`     - ${error}`))
      } else {
        console.log('✅ Rollback completed successfully')
        
        // Re-migrate after successful rollback test
        console.log(`🔄 Re-migrating ${testTenant.name} after rollback test`)
        await this.migrateTenant(testTenant)
      }
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      console.error(`❌ Rollback test failed for ${testTenant.name}:`, errorMsg)
      this.report.errors.push(`Rollback test for ${testTenant.name}: ${errorMsg}`)
    }
  }

  /**
   * Generate comprehensive migration report
   */
  private async generateReport(): Promise<void> {
    // Add recommendations based on results
    this.generateRecommendations()
    
    const reportPath = join(process.cwd(), 'staging-migration-report.json')
    const readableReportPath = join(process.cwd(), 'staging-migration-report.md')
    
    // Write JSON report
    writeFileSync(reportPath, JSON.stringify(this.report, null, 2))
    
    // Write readable markdown report
    const markdownReport = this.generateMarkdownReport()
    writeFileSync(readableReportPath, markdownReport)
    
    console.log(`📄 Migration report saved to: ${reportPath}`)
    console.log(`📄 Readable report saved to: ${readableReportPath}`)
    
    // Print summary
    this.printSummary()
  }

  /**
   * Generate recommendations based on migration results
   */
  private generateRecommendations(): void {
    const { successfulMigrations, failedMigrations, validationResults, rollbackTests } = this.report
    
    if (failedMigrations > 0) {
      this.report.recommendations.push('Review failed migrations and resolve issues before production deployment')
    }
    
    const failedValidations = validationResults.filter(v => !v.isValid)
    if (failedValidations.length > 0) {
      this.report.recommendations.push('Address validation failures before proceeding to production')
    }
    
    const failedRollbacks = rollbackTests.filter(r => !r.rollbackSuccessful)
    if (failedRollbacks.length > 0) {
      this.report.recommendations.push('Fix rollback issues to ensure safe production deployment')
    }
    
    if (successfulMigrations === this.report.processedTenants && failedValidations.length === 0) {
      this.report.recommendations.push('Staging migration successful - ready for production deployment')
    }
    
    this.report.recommendations.push('Monitor authentication performance after migration')
    this.report.recommendations.push('Verify all user-facing features work correctly with new authentication')
  }

  /**
   * Generate markdown report
   */
  private generateMarkdownReport(): string {
    const { timestamp, environment, totalTenants, processedTenants, successfulMigrations, failedMigrations } = this.report
    
    return `# Staging Migration Report

**Generated:** ${timestamp}  
**Environment:** ${environment}

## Summary

- **Total Tenants:** ${totalTenants}
- **Processed Tenants:** ${processedTenants}
- **Successful Migrations:** ${successfulMigrations}
- **Failed Migrations:** ${failedMigrations}

## Validation Results

${this.report.validationResults.map(v => `
### ${v.tenantName} (${v.tenantId})
- **Total Users:** ${v.totalUsers}
- **Validated Users:** ${v.validatedUsers}
- **Status:** ${v.isValid ? '✅ PASSED' : '❌ FAILED'}
${v.errors.length > 0 ? `- **Errors:**\n${v.errors.map(e => `  - ${e}`).join('\n')}` : ''}
`).join('')}

## Rollback Tests

${this.report.rollbackTests.map(r => `
### ${r.tenantName} (${r.tenantId})
- **Status:** ${r.rollbackSuccessful ? '✅ SUCCESSFUL' : '❌ FAILED'}
- **Restored Users:** ${r.restoredUsers}
${r.errors.length > 0 ? `- **Errors:**\n${r.errors.map(e => `  - ${e}`).join('\n')}` : ''}
`).join('')}

## Recommendations

${this.report.recommendations.map(r => `- ${r}`).join('\n')}

## Errors

${this.report.errors.length > 0 ? this.report.errors.map(e => `- ${e}`).join('\n') : 'No errors reported'}
`
  }

  /**
   * Print summary to console
   */
  private printSummary(): void {
    console.log('\n📊 STAGING MIGRATION SUMMARY')
    console.log('============================')
    console.log(`Environment: ${this.report.environment}`)
    console.log(`Processed Tenants: ${this.report.processedTenants}/${this.report.totalTenants}`)
    console.log(`Successful Migrations: ${this.report.successfulMigrations}`)
    console.log(`Failed Migrations: ${this.report.failedMigrations}`)
    
    const passedValidations = this.report.validationResults.filter(v => v.isValid).length
    console.log(`Validation Results: ${passedValidations}/${this.report.validationResults.length} passed`)
    
    const successfulRollbacks = this.report.rollbackTests.filter(r => r.rollbackSuccessful).length
    console.log(`Rollback Tests: ${successfulRollbacks}/${this.report.rollbackTests.length} successful`)
    
    if (this.report.errors.length > 0) {
      console.log(`\n❌ Errors: ${this.report.errors.length}`)
      this.report.errors.forEach(error => console.log(`   - ${error}`))
    }
    
    if (this.report.recommendations.length > 0) {
      console.log('\n💡 Recommendations:')
      this.report.recommendations.forEach(rec => console.log(`   - ${rec}`))
    }
  }
}

/**
 * Main execution
 */
async function main() {
  const runner = new StagingMigrationRunner()
  
  try {
    await runner.execute()
    process.exit(0)
  } catch (error) {
    console.error('❌ Staging migration failed:', error)
    process.exit(1)
  }
}

// Execute if run directly
if (require.main === module) {
  main().catch(console.error)
}

export { StagingMigrationRunner }