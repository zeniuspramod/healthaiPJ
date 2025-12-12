/**
 * Diagnose New Tenant Issues
 * 
 * This script investigates the issues with the new tenant created through the wizard
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

async function diagnoseNewTenantIssues() {
  console.log('🔍 Diagnosing New Tenant Issues')
  console.log('============================================================')

  const newTenantId = 'cmizwixdk0000315i93vqrqm8'

  try {
    // Step 1: Check tenant record
    console.log('\n📋 Step 1: Checking new tenant record')
    const tenant = await prisma.tenant.findUnique({
      where: { id: newTenantId },
      include: {
        databaseInstance: true,
      },
    })

    if (!tenant) {
      throw new Error(`Tenant not found: ${newTenantId}`)
    }

    console.log(`   Tenant Name: ${tenant.name}`)
    console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    console.log(`   Timezone: ${tenant.timezone || 'Not set'}`)
    console.log(`   Database Host: ${tenant.databaseHost || 'Not set'}`)
    console.log(`   Database Port: ${tenant.databasePort || 'Not set'}`)
    console.log(`   Database Name: ${tenant.databaseName || 'Not set'}`)
    console.log(`   Database Username: ${tenant.databaseUsername || 'Not set'}`)
    console.log(`   Has Database Password: ${!!tenant.databasePassword}`)
    console.log(`   Has Dedicated Database URL: ${!!tenant.dedicatedDatabaseUrl}`)
    console.log(`   Database Instance: ${tenant.databaseInstance ? 'Yes' : 'No'}`)

    // Step 2: Check stored connection string
    console.log('\n🔗 Step 2: Checking stored connection string')
    if (tenant.databasePassword) {
      try {
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
        const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        
        console.log(`   Stored Connection String: ${connectionString}`)
        
        const url = new URL(connectionString)
        console.log(`   Host: ${url.hostname}`)
        console.log(`   Port: ${url.port}`)
        console.log(`   Database: ${url.pathname.substring(1)}`)
        console.log(`   Username: ${url.username}`)
      } catch (error) {
        console.log(`   Error decrypting connection string: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // Step 3: Check what databases exist for this tenant
    console.log('\n🔍 Step 3: Checking what databases exist for this tenant')
    
    const adminClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await adminClient.connect()

    // Check for tenant database
    const tenantDbName = `tenant_${newTenantId.toLowerCase().replace(/-/g, '_')}`
    const dbCheckResult = await adminClient.query(`
      SELECT 1 FROM pg_database WHERE datname = $1
    `, [tenantDbName])

    console.log(`   Expected tenant database '${tenantDbName}' exists: ${dbCheckResult.rows.length > 0}`)

    // Check for tenant user
    const tenantUsername = `user_${newTenantId.substring(0, 8)}`
    const userCheckResult = await adminClient.query(`
      SELECT 1 FROM pg_roles WHERE rolname = $1
    `, [tenantUsername])

    console.log(`   Expected tenant user '${tenantUsername}' exists: ${userCheckResult.rows.length > 0}`)

    // Check for schema in postgres database
    const schemaCheckResult = await adminClient.query(`
      SELECT schema_name FROM information_schema.schemata 
      WHERE schema_name = $1
    `, [tenantDbName])

    console.log(`   Schema '${tenantDbName}' in postgres database exists: ${schemaCheckResult.rows.length > 0}`)

    await adminClient.end()

    // Step 4: Check for administrators
    console.log('\n👥 Step 4: Checking for administrators')
    
    // Check in postgres database
    const postgresClient = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres'
    })

    await postgresClient.connect()

    const postgresAdminsResult = await postgresClient.query(`
      SELECT COUNT(*) FROM users WHERE "tenantId" = $1
    `, [newTenantId])

    console.log(`   Administrators in postgres database: ${postgresAdminsResult.rows[0].count}`)

    await postgresClient.end()

    // Check using the administrator service
    const { AdministratorProvisioningService } = await import('../lib/services/administrator-provisioning-service')
    
    try {
      const administrators = await AdministratorProvisioningService.listAdministrators(newTenantId)
      console.log(`   Administrators found by service: ${administrators.length}`)
      
      for (const admin of administrators) {
        console.log(`   📋 ${admin.name} (${admin.email})`)
      }
    } catch (error) {
      console.log(`   Error listing administrators: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // Step 5: Check database instance record
    console.log('\n🏗️ Step 5: Checking database instance record')
    if (tenant.databaseInstance) {
      const dbInstance = tenant.databaseInstance
      console.log(`   Database Instance ID: ${dbInstance.id}`)
      console.log(`   Status: ${dbInstance.status}`)
      console.log(`   Host: ${dbInstance.host}`)
      console.log(`   Port: ${dbInstance.port}`)
      console.log(`   Database: ${dbInstance.database}`)
      console.log(`   Username: ${dbInstance.username}`)
      console.log(`   Created: ${dbInstance.createdAt}`)
    }

    console.log('\n🎉 New Tenant Diagnosis Complete!')
    console.log('============================================================')

    // Step 6: Summary of issues
    console.log('\n📊 ISSUES IDENTIFIED:')
    
    if (tenant.timezone === 'UTC' || !tenant.timezone) {
      console.log(`   ❌ Timezone not saved correctly (showing: ${tenant.timezone || 'null'})`)
    }
    
    if (tenant.databaseName === 'postgres') {
      console.log(`   ❌ Database configuration points to 'postgres' instead of tenant database`)
    }
    
    if (postgresAdminsResult.rows[0].count === '0') {
      console.log(`   ❌ No administrators created during tenant onboarding`)
    }
    
    if (schemaCheckResult.rows.length > 0) {
      console.log(`   ❌ Schema created in postgres database instead of separate database`)
    }

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
    throw error
  }
}

// Run the diagnosis
diagnoseNewTenantIssues()
  .then(() => {
    console.log('\n✅ Diagnosis completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Diagnosis failed:', error)
    process.exit(1)
  })