#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanup() {
  try {
    console.log('Cleaning up test data...')
    
    // First clean up audit logs
    const auditResult = await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { adminId: { contains: 'test' } },
          { entityId: { contains: 'test' } }
        ]
      }
    })
    console.log(`Deleted ${auditResult.count} audit log entries`)

    // Then clean up super admins
    const adminResult = await prisma.superAdmin.deleteMany({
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
    console.log(`Deleted ${adminResult.count} test super admin entries`)

    console.log('Cleanup completed successfully')
  } catch (error) {
    console.error('Cleanup failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

cleanup()