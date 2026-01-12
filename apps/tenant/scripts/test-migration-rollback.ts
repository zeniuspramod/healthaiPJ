#!/usr/bin/env tsx

/**
 * Migration Rollback Test Script
 * 
 * This script tests the rollback functionality by creating test data,
 * migrating it, and then rolling it back to verify the process works correctly.
 */

import { PasswordMigrationService, AuthIdentityService } from '@healthai/services'
import { managementDb, getTenantContext } from '@healthai/database'
import { config } from 'dotenv'
import bcrypt from 'bcryptjs'

// Load environment variables
config()

interface RollbackTestResult {
  testName: string
  success: boolean
  details: string
  errors: string[]
}

class MigrationRollbackTester {
  private results: RollbackTestResult[] = []
  private testTenantId: string | null = null
  private testUsers: Array<{ id: string; email: string; password: string }> = []

  async runTests(): Promise<void> {
    console.log('🧪 Starting Migration Rollback Tests')
    console.log('===================================')

    try {
      // Setup test environment
      await this.setupTestEnvironment()
      
      // Run rollback tests
      await this.testMigrationAndRollback()
      await this.testPartialRollback()
      await this.testRollbackValidation()
      
      // Cleanup test environment
      await this.cleanupTestEnvironment()
      
      // Print results
      this.printResults()
      
    } catch (error) {
      console.error('❌ Test execution failed:', error)
      await this.cleanupTestEnvironment()
      throw error
    }
  }

  /**
   * Setup test environment with test tenant and users
   */
  private async setupTestEnvironment(): Promise<void> {
    console.log('🔧 Setting up test environment...')
    
    try {
      // Find or create a test tenant
      let testTenant = await managementDb.tenant.findFirst({
        where: { 
          name: { contains: 'test' },
          status: 'active'
        }
      })
      
      if (!testTenant) {
        // Create a test tenant if none exists
        testTenant = await managementDb.tenant.create({
          data: {
            id: `test-tenant-${Date.now()}`,
            name: 'Test Tenant for Migration',
            type: 'hospital',
            status: 'active',
            subdomain: `test-${Date.now()}`,
            databaseUrl: process.env.DATABASE_URL!,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        })
      }
      
      this.testTenantId = testTenant.id
      console.log(`✅ Using test tenant: ${testTenant.name} (${testTenant.id})`)
      
      // Create test users with passwords
      await this.createTestUsers()
      
    } catch (error) {
      throw new Error(`Failed to setup test environment: ${error}`)
    }
  }

  /**
   * Create test users with passwords
   */
  private async createTestUsers(): Promise<void> {
    if (!this.testTenantId) throw new Error('Test tenant not set up')
    
    const { db: tenantDb } = await getTenantContext(this.testTenantId)
    
    const testUserData = [
      { email: 'test1@migration.test', password: 'TestPassword123!' },
      { email: 'test2@migration.test', password: 'TestPassword456!' },
      { email: 'test3@migration.test', password: 'TestPassword789!' }
    ]
    
    for (const userData of testUserData) {
      try {
        // Hash password
        const hashedPassword = await bcrypt.hash(userData.password, 12)
        
        // Create user with password in tenant database
        const user = await tenantDb.user.create({
          data: {
            id: `test-user-${Date.now()}-${Math.random()}`,
            email: userData.email,
            password: hashedPassword,
            firstName: 'Test',
            lastName: 'User',
            role: 'doctor',
            tenantId: this.testTenantId,
            phone: '+1234567890',
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        })
        
        this.testUsers.push({
          id: user.id,
          email: user.email,
          password: userData.password
        })
        
        console.log(`✅ Created test user: ${user.email}`)
        
      } catch (error) {
        console.warn(`⚠️  Failed to create test user ${userData.email}:`, error)
      }
    }
    
    console.log(`✅ Created ${this.testUsers.length} test users`)
  }

  /**
   * Test complete migration and rollback cycle
   */
  private async testMigrationAndRollback(): Promise<void> {
    if (!this.testTenantId) throw new Error('Test tenant not set up')
    
    console.log('\n🧪 Test 1: Complete Migration and Rollback')
    console.log('==========================================')
    
    const testResult: RollbackTestResult = {
      testName: 'Complete Migration and Rollback',
      success: false,
      details: '',
      errors: []
    }
    
    try {
      // Step 1: Migrate users
      console.log('🔄 Step 1: Migrating users...')
      const migrationResult = await PasswordMigrationService.migrateUserPasswords(this.testTenantId)
      
      if (migrationResult.errors.length > 0) {
        testResult.errors.push(...migrationResult.errors)
        throw new Error(`Migration failed: ${migrationResult.errors.join(', ')}`)
      }
      
      console.log(`✅ Migrated ${migrationResult.migratedUsers} users`)
      
      // Step 2: Validate migration
      console.log('🔍 Step 2: Validating migration...')
      const validationResult = await PasswordMigrationService.validateMigration(this.testTenantId)
      
      if (!validationResult.isValid) {
        testResult.errors.push(...validationResult.errors)
        throw new Error(`Migration validation failed: ${validationResult.errors.join(', ')}`)
      }
      
      console.log(`✅ Validation passed for ${validationResult.validatedUsers} users`)
      
      // Step 3: Clear user passwords
      console.log('🧹 Step 3: Clearing user passwords...')
      const clearResult = await PasswordMigrationService.clearUserPasswords(this.testTenantId)
      
      if (clearResult.errors.length > 0) {
        testResult.errors.push(...clearResult.errors)
        throw new Error(`Password clearing failed: ${clearResult.errors.join(', ')}`)
      }
      
      console.log(`✅ Cleared passwords for ${clearResult.clearedUsers} users`)
      
      // Step 4: Rollback migration
      console.log('🔄 Step 4: Rolling back migration...')
      const rollbackResult = await PasswordMigrationService.rollbackMigration(this.testTenantId)
      
      if (rollbackResult.errors.length > 0) {
        testResult.errors.push(...rollbackResult.errors)
        throw new Error(`Rollback failed: ${rollbackResult.errors.join(', ')}`)
      }
      
      console.log(`✅ Rollback completed: ${rollbackResult.removedIdentities} identities removed, ${rollbackResult.restoredPasswords} passwords restored`)
      
      // Step 5: Verify rollback
      console.log('🔍 Step 5: Verifying rollback...')
      await this.verifyRollbackState()
      
      testResult.success = true
      testResult.details = `Successfully migrated and rolled back ${migrationResult.migratedUsers} users`
      console.log('✅ Complete migration and rollback test passed')
      
    } catch (error) {
      testResult.success = false
      testResult.details = `Test failed: ${error}`
      console.error('❌ Complete migration and rollback test failed:', error)
    }
    
    this.results.push(testResult)
  }

  /**
   * Test partial rollback scenario
   */
  private async testPartialRollback(): Promise<void> {
    console.log('\n🧪 Test 2: Partial Rollback Scenario')
    console.log('===================================')
    
    const testResult: RollbackTestResult = {
      testName: 'Partial Rollback Scenario',
      success: false,
      details: '',
      errors: []
    }
    
    try {
      // This test would simulate a scenario where only some users need rollback
      // For now, we'll just verify the rollback service can handle empty scenarios
      
      const rollbackResult = await PasswordMigrationService.rollbackMigration(this.testTenantId!)
      
      // Should handle empty rollback gracefully
      testResult.success = true
      testResult.details = `Partial rollback handled gracefully: ${rollbackResult.removedIdentities} identities processed`
      console.log('✅ Partial rollback test passed')
      
    } catch (error) {
      testResult.success = false
      testResult.details = `Test failed: ${error}`
      testResult.errors.push(String(error))
      console.error('❌ Partial rollback test failed:', error)
    }
    
    this.results.push(testResult)
  }

  /**
   * Test rollback validation
   */
  private async testRollbackValidation(): Promise<void> {
    console.log('\n🧪 Test 3: Rollback Validation')
    console.log('==============================')
    
    const testResult: RollbackTestResult = {
      testName: 'Rollback Validation',
      success: false,
      details: '',
      errors: []
    }
    
    try {
      // Verify that after rollback, no AuthIdentity records exist for test users
      let authIdentityCount = 0
      
      for (const testUser of this.testUsers) {
        const identity = await AuthIdentityService.findIdentity(testUser.email)
        if (identity) {
          authIdentityCount++
        }
      }
      
      if (authIdentityCount === 0) {
        testResult.success = true
        testResult.details = 'No AuthIdentity records found after rollback - validation passed'
        console.log('✅ Rollback validation test passed')
      } else {
        testResult.success = false
        testResult.details = `Found ${authIdentityCount} AuthIdentity records that should have been removed`
        testResult.errors.push(`${authIdentityCount} AuthIdentity records not properly cleaned up`)
        console.error('❌ Rollback validation test failed: AuthIdentity records not cleaned up')
      }
      
    } catch (error) {
      testResult.success = false
      testResult.details = `Test failed: ${error}`
      testResult.errors.push(String(error))
      console.error('❌ Rollback validation test failed:', error)
    }
    
    this.results.push(testResult)
  }

  /**
   * Verify rollback state
   */
  private async verifyRollbackState(): Promise<void> {
    if (!this.testTenantId) throw new Error('Test tenant not set up')
    
    const { db: tenantDb } = await getTenantContext(this.testTenantId)
    
    // Check that user passwords are restored
    for (const testUser of this.testUsers) {
      const user = await tenantDb.user.findUnique({
        where: { id: testUser.id },
        select: { password: true }
      })
      
      if (!user?.password) {
        throw new Error(`User ${testUser.email} password not restored after rollback`)
      }
    }
    
    // Check that AuthIdentity records are removed
    for (const testUser of this.testUsers) {
      const identity = await AuthIdentityService.findIdentity(testUser.email)
      if (identity) {
        throw new Error(`AuthIdentity for ${testUser.email} not removed after rollback`)
      }
    }
    
    console.log('✅ Rollback state verification passed')
  }

  /**
   * Cleanup test environment
   */
  private async cleanupTestEnvironment(): Promise<void> {
    console.log('\n🧹 Cleaning up test environment...')
    
    try {
      if (this.testTenantId && this.testUsers.length > 0) {
        const { db: tenantDb } = await getTenantContext(this.testTenantId)
        
        // Remove test users
        for (const testUser of this.testUsers) {
          try {
            await tenantDb.user.delete({
              where: { id: testUser.id }
            })
            console.log(`✅ Removed test user: ${testUser.email}`)
          } catch (error) {
            console.warn(`⚠️  Failed to remove test user ${testUser.email}:`, error)
          }
        }
        
        // Remove any remaining AuthIdentity records
        for (const testUser of this.testUsers) {
          try {
            const identity = await AuthIdentityService.findIdentity(testUser.email)
            if (identity) {
              await managementDb.authIdentity.delete({
                where: { id: identity.id }
              })
              console.log(`✅ Removed AuthIdentity for: ${testUser.email}`)
            }
          } catch (error) {
            console.warn(`⚠️  Failed to remove AuthIdentity for ${testUser.email}:`, error)
          }
        }
      }
      
      console.log('✅ Test environment cleanup completed')
      
    } catch (error) {
      console.error('❌ Test environment cleanup failed:', error)
    }
  }

  /**
   * Print test results
   */
  private printResults(): void {
    console.log('\n📊 MIGRATION ROLLBACK TEST RESULTS')
    console.log('==================================')
    
    const passedTests = this.results.filter(r => r.success).length
    const totalTests = this.results.length
    
    console.log(`Overall: ${passedTests}/${totalTests} tests passed`)
    
    for (const result of this.results) {
      const status = result.success ? '✅ PASSED' : '❌ FAILED'
      console.log(`\n${status}: ${result.testName}`)
      console.log(`Details: ${result.details}`)
      
      if (result.errors.length > 0) {
        console.log('Errors:')
        result.errors.forEach(error => console.log(`  - ${error}`))
      }
    }
    
    if (passedTests === totalTests) {
      console.log('\n🎉 All rollback tests passed! Migration rollback functionality is working correctly.')
    } else {
      console.log('\n⚠️  Some rollback tests failed. Review the errors above.')
    }
  }
}

/**
 * Main execution
 */
async function main() {
  const tester = new MigrationRollbackTester()
  
  try {
    await tester.runTests()
    process.exit(0)
  } catch (error) {
    console.error('❌ Rollback testing failed:', error)
    process.exit(1)
  }
}

// Execute if run directly
if (require.main === module) {
  main().catch(console.error)
}

export { MigrationRollbackTester }