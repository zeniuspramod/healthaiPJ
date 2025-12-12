import { PrismaClient } from '@prisma/client'

async function testConnection() {
  const prisma = new PrismaClient()
  
  try {
    console.log('Testing database connection...')
    
    // Test connection by running a simple query
    await prisma.$connect()
    console.log('✓ Successfully connected to the database')
    
    // Try to query the TenantConfig table (should exist in the schema)
    const configCount = await prisma.tenantConfig.count()
    console.log(`✓ Successfully queried TenantConfig table: ${configCount} records found`)
    
    // Try to query the User table
    const userCount = await prisma.user.count()
    console.log(`✓ Successfully queried User table: ${userCount} records found`)
    
    // Try to query the Patient table
    const patientCount = await prisma.patient.count()
    console.log(`✓ Successfully queried Patient table: ${patientCount} records found`)
    
    console.log('\n✅ Database connection test passed!')
    console.log('The Tenant Portal is correctly configured to use the Tenant-Patient Shared Database.')
    
  } catch (error) {
    console.error('❌ Database connection test failed:')
    console.error(error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

testConnection()
