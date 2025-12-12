/**
 * Fix isolated tenant database schema
 * Runs migrations on isolated tenant databases that are missing tables
 */

import { PrismaClient } from '@prisma/client'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const prisma = new PrismaClient()
const execAsync = promisify(exec)

async function fixIsolatedTenantSchema() {
  console.log('🔧 Fixing Isolated Tenant Database Schema')
  console.log('=' .repeat(60))

  try {
    // Find isolated tenants with database config
    const isolatedTenants = await prisma.tenant.findMany({
      where: { 
        deploymentModel: 'isolated',
        databasePassword: { not: null }
      },
      select: {
        id: true,
        name: true,
        databasePassword: true
      }
    })

    console.log(`📋 Found ${isolatedTenants.length} isolated tenant(s) to check`)

    for (const tenant of isolatedTenants) {
      console.log(`\n🏥 Processing tenant: ${tenant.name} (${tenant.id})`)
      
      try {
        // Decrypt connection string
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword!)
        const connectionString = DatabaseEncryptionService.decrypt(encryptedData)
        
        console.log('✅ Successfully decrypted connection string')
        
        // Check if users table exists
        const client = new Client({ connectionString })
        await client.connect()
        
        const tableCheck = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'users'
          ) as table_exists
        `)

        const tableExists = tableCheck.rows[0].table_exists
        console.log(`👤 Users table exists: ${tableExists ? '✅' : '❌'}`)

        await client.end()

        if (!tableExists) {
          console.log('🔧 Running schema migration...')
          
          // Path to tenant portal schema
          const tenantPortalPath = path.join(process.cwd(), '..', 'tenant-portal')
          const schemaPath = path.join(tenantPortalPath, 'prisma', 'schema.prisma')

          // Use Prisma's db push to apply schema to the database
          const env = {
            ...process.env,
            DATABASE_URL: connectionString,
          }

          console.log('   Applying tenant portal schema...')
          const { stdout, stderr } = await execAsync(
            `npx prisma db push --schema="${schemaPath}" --skip-generate --accept-data-loss`,
            {
              env,
              cwd: tenantPortalPath,
              timeout: 120000, // 2 minute timeout
            }
          )

          if (stderr && !stderr.includes('warnings') && !stderr.includes('Your database is now in sync')) {
            console.error('   Prisma stderr:', stderr)
          }
          
          if (stdout) {
            console.log('   Prisma output:', stdout)
          }
          
          // Verify the migration worked
          const verifyClient = new Client({ connectionString })
          await verifyClient.connect()
          
          const verifyCheck = await verifyClient.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_schema = 'public' 
              AND table_name = 'users'
            ) as table_exists
          `)

          const nowExists = verifyCheck.rows[0].table_exists
          await verifyClient.end()

          if (nowExists) {
            console.log('✅ Schema migration successful - users table now exists')
          } else {
            console.log('❌ Schema migration failed - users table still missing')
          }

        } else {
          console.log('ℹ️  Schema is already up to date')
        }

      } catch (error) {
        console.log(`❌ Error processing tenant: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    console.log('\n🎉 Schema fix process completed')

  } catch (error) {
    console.error('❌ Schema fix process failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  await fixIsolatedTenantSchema()
}

if (require.main === module) {
  main()
}