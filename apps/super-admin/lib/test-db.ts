import { prisma } from './db'

async function testConnection() {
  try {
    await prisma.$connect()
    console.log('✅ Database connection successful!')
    
    // Test a simple query
    const count = await prisma.superAdmin.count()
    console.log(`✅ Found ${count} super admins in database`)
    
    await prisma.$disconnect()
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    process.exit(1)
  }
}

testConnection()
