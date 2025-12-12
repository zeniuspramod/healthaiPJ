#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkAndCleanup() {
  try {
    console.log('Checking test data...')
    
    // Check for test super admins
    const testAdmins = await prisma.superAdmin.findMany({
      where: {
        email: {
          in: [
            'test-updater@example.com',
            'test-admin@example.com',
            'updated-admin@example.com',
            'existing-admin@example.com'
          ]
        }
      }
    })
    
    console.log(`Found ${testAdmins.length} test super admins:`)
    testAdmins.forEach(admin => {
      console.log(`- ${admin.id}: ${admin.email}`)
    })

    if (testAdmins.length > 0) {
      const adminIds = testAdmins.map(admin => admin.id)
      
      // Check for audit logs referencing these admins
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          adminId: {
            in: adminIds
          }
        }
      })
      
      console.log(`Found ${auditLogs.length} audit logs referencing test admins`)
      
      if (auditLogs.length > 0) {
        console.log('Deleting audit logs...')
        const auditResult = await prisma.auditLog.deleteMany({
          where: {
            adminId: {
              in: adminIds
            }
          }
        })
        console.log(`Deleted ${auditResult.count} audit log entries`)
      }
      
      // Now delete the super admins
      console.log('Deleting test super admins...')
      const adminResult = await prisma.superAdmin.deleteMany({
        where: {
          id: {
            in: adminIds
          }
        }
      })
      console.log(`Deleted ${adminResult.count} test super admin entries`)
    }

    console.log('Cleanup completed successfully')
  } catch (error) {
    console.error('Cleanup failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkAndCleanup()