/**
 * Deep Dive Architecture Analysis
 * 
 * This script analyzes the complete architecture to understand:
 * 1. Super Admin Portal schema vs Tenant Portal schema
 * 2. Database provisioning flow
 * 3. Where tenant administrators should be stored
 * 4. Schema migration handling
 */

import { prisma } from '../lib/db'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'
import fs from 'fs'
import path from 'path'

async function deepDiveArchitectureAnalysis() {
  console.log('🔍 Deep Dive Architecture Analysis')
  console.log('============================================================')

  const tenantId = 'cmizorgwe000hh557a42ni064'

  try {
    // Step 1: Analyze Super Admin Portal Schema
    console.log('\n📋 Step 1: Analyzing Super Admin Portal Schema')
    console.log('   Current Prisma Schema Location: super-admin-portal/prisma/schema.prisma')
    
    // Check if there are other schema files
    const schemaFiles = []
    const superAdminDir = path.join(process.cwd())
    
    // Look for schema files
    if (fs.existsSync(path.join(superAdminDir, 'prisma', 'schema.prisma'))) {
      schemaFiles.push('super-admin-portal/prisma/schema.prisma')
    }
    
    // Check tenant portal
    if (fs.existsSync(path.join(superAdminDir, '..', 'tenant-portal', 'prisma', 'schema.prisma'))) {
      schemaFiles.push('tenant-portal/prisma/schema.prisma')
    }
    
    console.log(`   Found schema files: ${schemaFiles.join(', ')}`)

    // Step 2: Analyze tenant configuration
    console.log('\n🏥 Step 2: Analyzing tenant configuration')
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId }
    })

    if (!tenant) {
      console.log('❌ Tenant not found')
      return
    }

    console.log(`   Tenant: ${tenant.name}`)
    console.log(`   Deployment Model: ${tenant.deploymentModel}`)
    console.log(`   Has Database Config: ${!!tenant.databasePassword}`)
    
    if (tenant.deploymentModel === 'isolated') {
      console.log(`   Database Host: ${tenant.databaseHost}`)
      console.log(`   Database Name: ${tenant.databaseName}`)
      console.log(`   Database Username: ${tenant.databaseUsername}`)
    }

    // Step 3: Check what schema is provisioned in isolated databases
    if (tenant.deploymentModel === 'isolated' && tenant.databasePassword) {
      console.log('\n🔍 Step 3: Analyzing isolated database schema')
      
      try {
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
        const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        
        console.log(`   Connection string decrypted successfully`)
        
        const client = new Client({ connectionString })
        await client.connect()
        console.log(`   ✅ Connected to isolated database`)

        // Check what tables exist
        const tables = await client.query(`
          SELECT table_name, table_type
          FROM information_schema.tables 
          WHERE table_schema = 'public'
          ORDER BY table_name
        `)

        console.log(`   📋 Tables in isolated database (${tables.rows.length}):`)
        tables.rows.forEach(table => {
          console.log(`      ${table.table_name} (${table.table_type})`)
        })

        // Check if users table exists and its structure
        const usersTableExists = tables.rows.some(t => t.table_name === 'users')
        console.log(`   Users table exists: ${usersTableExists ? '✅' : '❌'}`)

        if (usersTableExists) {
          // Get users table structure
          const usersColumns = await client.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'users' 
            AND table_schema = 'public'
            ORDER BY ordinal_position
          `)

          console.log(`   📋 Users table structure (${usersColumns.rows.length} columns):`)
          usersColumns.rows.forEach(col => {
            console.log(`      ${col.column_name}: ${col.data_type} ${col.is_nullable === 'YES' ? '(nullable)' : '(not null)'} ${col.column_default ? `default: ${col.column_default}` : ''}`)
          })

          // Check existing users
          const existingUsers = await client.query('SELECT COUNT(*) as count FROM users')
          console.log(`   📊 Existing users count: ${existingUsers.rows[0].count}`)

          if (parseInt(existingUsers.rows[0].count) > 0) {
            const sampleUsers = await client.query(`
              SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
              FROM users 
              ORDER BY "createdAt" DESC 
              LIMIT 5
            `)
            
            console.log(`   📋 Sample users:`)
            sampleUsers.rows.forEach(user => {
              console.log(`      ${user.firstName} ${user.lastName} (${user.email}) - ${user.role} - ${user.isActive ? 'Active' : 'Inactive'}`)
            })
          }
        }

        // Check for other important tables that might indicate schema type
        const importantTables = ['tenants', 'patients', 'appointments', 'super_admins']
        console.log(`   📋 Checking for important tables:`)
        importantTables.forEach(tableName => {
          const exists = tables.rows.some(t => t.table_name === tableName)
          console.log(`      ${tableName}: ${exists ? '✅ EXISTS' : '❌ MISSING'}`)
        })

        await client.end()

      } catch (dbError) {
        console.log(`   ❌ Error analyzing isolated database: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`)
      }
    }

    // Step 4: Check Super Admin Portal database schema
    console.log('\n🏢 Step 4: Analyzing Super Admin Portal database schema')
    
    // Get all tables in super admin database
    const superAdminTables = await prisma.$queryRaw`
      SELECT table_name, table_type
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    ` as any[]

    console.log(`   📋 Tables in Super Admin database (${superAdminTables.length}):`)
    superAdminTables.forEach(table => {
      console.log(`      ${table.table_name} (${table.table_type})`)
    })

    // Check if users table exists in super admin database
    const superAdminHasUsers = superAdminTables.some(t => t.table_name === 'users')
    console.log(`   Users table in Super Admin DB: ${superAdminHasUsers ? '✅ EXISTS' : '❌ MISSING'}`)

    // Step 5: Check for shared tenant database
    console.log('\n🏥 Step 5: Checking for shared tenant database')
    
    const sharedTenantDbUrl = process.env.TENANT_DATABASE_URL
    console.log(`   TENANT_DATABASE_URL configured: ${!!sharedTenantDbUrl}`)
    
    if (sharedTenantDbUrl && sharedTenantDbUrl !== process.env.DATABASE_URL) {
      try {
        const sharedClient = new Client({ connectionString: sharedTenantDbUrl })
        await sharedClient.connect()
        console.log(`   ✅ Connected to shared tenant database`)

        const sharedTables = await sharedClient.query(`
          SELECT table_name, table_type
          FROM information_schema.tables 
          WHERE table_schema = 'public'
          ORDER BY table_name
        `)

        console.log(`   📋 Tables in shared tenant database (${sharedTables.rows.length}):`)
        sharedTables.rows.forEach(table => {
          console.log(`      ${table.table_name} (${table.table_type})`)
        })

        const sharedHasUsers = sharedTables.rows.some(t => t.table_name === 'users')
        console.log(`   Users table in shared tenant DB: ${sharedHasUsers ? '✅ EXISTS' : '❌ MISSING'}`)

        await sharedClient.end()

      } catch (sharedError) {
        console.log(`   ❌ Error connecting to shared tenant database: ${sharedError instanceof Error ? sharedError.message : 'Unknown error'}`)
      }
    }

    // Step 6: Analyze database provisioning flow
    console.log('\n⚙️ Step 6: Analyzing database provisioning flow')
    
    // Check database isolation service
    try {
      const { DatabaseIsolationService } = await import('../lib/services/database-isolation-service')
      console.log(`   ✅ DatabaseIsolationService found`)
      
      // Check if there are any methods that show schema provisioning
      const serviceCode = fs.readFileSync(path.join(process.cwd(), 'lib', 'services', 'database-isolation-service.ts'), 'utf8')
      
      const hasSchemaProvisioning = serviceCode.includes('schema') || serviceCode.includes('migration') || serviceCode.includes('prisma')
      console.log(`   Schema provisioning logic found: ${hasSchemaProvisioning ? '✅' : '❌'}`)
      
      if (serviceCode.includes('prisma db push') || serviceCode.includes('prisma migrate')) {
        console.log(`   ✅ Found Prisma migration commands in service`)
      }
      
    } catch (serviceError) {
      console.log(`   ❌ Error analyzing DatabaseIsolationService: ${serviceError instanceof Error ? serviceError.message : 'Unknown error'}`)
    }

    // Step 7: Environment analysis
    console.log('\n🔧 Step 7: Environment analysis')
    console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? 'Set (Super Admin)' : 'Not set'}`)
    console.log(`   TENANT_DATABASE_URL: ${process.env.TENANT_DATABASE_URL ? 'Set (Shared Tenant)' : 'Not set'}`)
    console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'Not set'}`)

    // Step 8: Conclusions and recommendations
    console.log('\n📊 Step 8: Analysis Conclusions')
    console.log('   ============================================================')
    
    if (tenant.deploymentModel === 'isolated') {
      console.log('   🎯 ISOLATED TENANT ANALYSIS:')
      console.log('      - Tenant has its own dedicated database')
      console.log('      - Administrators should be stored in the isolated database')
      console.log('      - Schema should be tenant portal schema, not super admin schema')
      console.log('      - Need to verify what schema was provisioned during database creation')
    } else {
      console.log('   🎯 SHARED TENANT ANALYSIS:')
      console.log('      - Tenant uses shared database')
      console.log('      - Administrators should be stored in shared tenant database')
      console.log('      - Need TENANT_DATABASE_URL configuration')
    }

    console.log('\n🎉 Deep Dive Analysis Complete!')
    console.log('============================================================')

  } catch (error) {
    console.error('❌ Analysis failed:', error)
    throw error
  }
}

// Run the analysis
deepDiveArchitectureAnalysis()
  .then(() => {
    console.log('\n✅ Analysis completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Analysis failed:', error)
    process.exit(1)
  })