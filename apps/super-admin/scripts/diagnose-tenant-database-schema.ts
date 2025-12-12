/**
 * Diagnostic script to check tenant database schema
 * Helps identify missing tables and schema issues
 */

import { PrismaClient } from '@prisma/client'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

const prisma = new PrismaClient()

async function diagnoseTenantDatabase() {
  console.log('🔍 Diagnosing Tenant Database Schema')
  console.log('=' .repeat(50))

  try {
    // Find isolated tenants
    const isolatedTenants = await prisma.tenant.findMany({
      where: { 
        deploymentModel: 'isolated',
        databasePassword: { not: null }
      },
      select: {
        id: true,
        name: true,
        databasePassword: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true
      }
    })

    console.log(`📋 Found ${isolatedTenants.length} isolated tenant(s)`)

    for (const tenant of isolatedTenants) {
      console.log(`\n🏥 Checking tenant: ${tenant.name} (${tenant.id})`)
      
      if (!tenant.databasePassword) {
        console.log('❌ No database configuration found')
        continue
      }

      try {
        // Decrypt connection string
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
        const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        
        console.log('✅ Successfully decrypted connection string')
        
        // Connect to database
        const client = new Client({ connectionString })
        await client.connect()
        console.log('✅ Successfully connected to database')

        // Check for users table
        const tablesResult = await client.query(`
          SELECT table_name 
          FROM information_schema.tables 
          WHERE table_schema = 'public' 
          ORDER BY table_name
        `)

        const tables = tablesResult.rows.map(row => row.table_name)
        console.log(`📊 Found ${tables.length} tables:`)
        tables.forEach(table => console.log(`   - ${table}`))

        // Check specifically for users table
        const hasUsersTable = tables.includes('users')
        console.log(`👤 Users table exists: ${hasUsersTable ? '✅' : '❌'}`)

        if (hasUsersTable) {
          // Check users table structure
          const usersStructure = await client.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'users'
            ORDER BY ordinal_position
          `)

          console.log('👤 Users table structure:')
          usersStructure.rows.forEach(col => {
            console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`)
          })

          // Check if there are any users
          const userCount = await client.query('SELECT COUNT(*) as count FROM users')
          console.log(`👤 User count: ${userCount.rows[0].count}`)
        } else {
          console.log('❌ Users table is missing - this will cause administrator creation to fail')
        }

        await client.end()

      } catch (error) {
        console.log(`❌ Error checking database: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // Also check shared deployment tenants
    const sharedTenants = await prisma.tenant.findMany({
      where: { deploymentModel: 'shared' },
      select: { id: true, name: true }
    })

    console.log(`\n📋 Found ${sharedTenants.length} shared tenant(s)`)
    if (sharedTenants.length > 0) {
      console.log('ℹ️  Shared tenants use the main Tenant-Patient database')
      console.log('ℹ️  Administrator creation for shared tenants should work if the main database has users table')
    }

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  await diagnoseTenantDatabase()
}

if (require.main === module) {
  main()
}