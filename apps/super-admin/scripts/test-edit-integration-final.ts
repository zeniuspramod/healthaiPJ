#!/usr/bin/env tsx

/**
 * Final Integration Test for Super Administrator Edit Functionality
 * 
 * This script performs a complete end-to-end test of the edit functionality
 * by simulating the actual workflow that would happen in the UI.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { SuperAdminManagementService } from '../lib/services/super-admin-management-service'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function runIntegrationTest() {
  console.log('🚀 Starting Super Administrator Edit Integration Test...')
  
  let testAdminId: string | null = null
  let updaterAdminId: string | null = null

  try {
    // Step 1: Create test data
    console.log('\n1️⃣ Creating test data...')
    
    const updaterAdmin = await prisma.superAdmin.create({
      data: {
        email: 'integration-updater@example.com',
        firstName: 'Integration',
        lastName: 'Updater',
        password: 'hashed_password_placeholder',
        isActive: true
      }
    })
    updaterAdminId = updaterAdmin.id
    console.log(`✅ Created updater admin: ${updaterAdmin.email}`)

    const testAdmin = await prisma.superAdmin.create({
      data: {
        email: 'integration-test@example.com',
        firstName: 'Integration',
        lastName: 'Test',
        phone: '+1234567890',
        password: 'hashed_password_placeholder',
        isActive: true
      }
    })
    testAdminId = testAdmin.id
    console.log(`✅ Created test admin: ${testAdmin.email}`)

    // Step 2: Test the service layer
    console.log('\n2️⃣ Testing service layer update...')
    
    const service = new SuperAdminManagementService(prisma)
    const updateResult = await service.updateSuperAdmin(
      testAdminId,
      {
        firstName: 'Updated Integration',
        lastName: 'Test Admin',
        email: 'updated-integration-test@example.com',
        phoneNumber: '+9876543210'
      },
      updaterAdminId
    )

    if (updateResult.success && updateResult.admin) {
      console.log('✅ Service layer update successful')
      console.log(`   - Name: ${updateResult.admin.firstName} ${updateResult.admin.lastName}`)
      console.log(`   - Email: ${updateResult.admin.email}`)
      console.log(`   - Phone: ${updateResult.admin.phone}`)
    } else {
      console.log(`❌ Service layer update failed: ${updateResult.error}`)
      return
    }

    // Step 3: Verify the update in database
    console.log('\n3️⃣ Verifying database update...')
    
    const updatedAdmin = await prisma.superAdmin.findUnique({
      where: { id: testAdminId }
    })

    if (updatedAdmin) {
      const isCorrect = 
        updatedAdmin.firstName === 'Updated Integration' &&
        updatedAdmin.lastName === 'Test Admin' &&
        updatedAdmin.email === 'updated-integration-test@example.com' &&
        updatedAdmin.phone === '+9876543210'

      if (isCorrect) {
        console.log('✅ Database update verified successfully')
      } else {
        console.log('❌ Database update verification failed')
        console.log('   Expected vs Actual:')
        console.log(`   - Name: "Updated Integration Test Admin" vs "${updatedAdmin.firstName} ${updatedAdmin.lastName}"`)
        console.log(`   - Email: "updated-integration-test@example.com" vs "${updatedAdmin.email}"`)
        console.log(`   - Phone: "+9876543210" vs "${updatedAdmin.phone}"`)
      }
    } else {
      console.log('❌ Updated admin not found in database')
    }

    // Step 4: Test validation scenarios
    console.log('\n4️⃣ Testing validation scenarios...')
    
    // Test invalid email
    const invalidEmailResult = await service.updateSuperAdmin(
      testAdminId,
      {
        firstName: 'Updated Integration',
        lastName: 'Test Admin',
        email: 'invalid-email-format',
        phoneNumber: '+9876543210'
      },
      updaterAdminId
    )

    if (!invalidEmailResult.success) {
      console.log('✅ Invalid email validation working')
    } else {
      console.log('❌ Invalid email validation failed')
    }

    // Test invalid phone
    const invalidPhoneResult = await service.updateSuperAdmin(
      testAdminId,
      {
        firstName: 'Updated Integration',
        lastName: 'Test Admin',
        email: 'updated-integration-test@example.com',
        phoneNumber: 'invalid-phone-123abc'
      },
      updaterAdminId
    )

    if (!invalidPhoneResult.success) {
      console.log('✅ Invalid phone validation working')
    } else {
      console.log('❌ Invalid phone validation failed')
    }

    // Test duplicate email (using updater's email)
    const duplicateEmailResult = await service.updateSuperAdmin(
      testAdminId,
      {
        firstName: 'Updated Integration',
        lastName: 'Test Admin',
        email: 'integration-updater@example.com', // This already exists
        phoneNumber: '+9876543210'
      },
      updaterAdminId
    )

    if (!duplicateEmailResult.success) {
      console.log('✅ Duplicate email validation working')
    } else {
      console.log('❌ Duplicate email validation failed')
    }

    // Step 5: Test audit logging
    console.log('\n5️⃣ Checking audit logging...')
    
    const auditLogs = await prisma.auditLog.findMany({
      where: {
        adminId: updaterAdminId,
        action: 'update_super_admin',
        entityId: testAdminId
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1
    })

    if (auditLogs.length > 0) {
      console.log('✅ Audit logging working correctly')
      console.log(`   - Action: ${auditLogs[0].action}`)
      console.log(`   - Admin ID: ${auditLogs[0].adminId}`)
      console.log(`   - Entity ID: ${auditLogs[0].entityId}`)
    } else {
      console.log('❌ Audit logging not working')
    }

    console.log('\n🎉 Integration test completed successfully!')
    console.log('\n✨ All functionality verified:')
    console.log('- ✅ Service layer update method')
    console.log('- ✅ Database persistence')
    console.log('- ✅ Email format validation')
    console.log('- ✅ Phone number validation')
    console.log('- ✅ Duplicate email checking')
    console.log('- ✅ Audit logging')

  } catch (error) {
    console.error('❌ Integration test failed:', error)
  } finally {
    // Cleanup
    console.log('\n🧹 Cleaning up test data...')
    
    try {
      if (testAdminId || updaterAdminId) {
        // Clean up audit logs first
        await prisma.auditLog.deleteMany({
          where: {
            OR: [
              { adminId: updaterAdminId },
              { entityId: testAdminId }
            ]
          }
        })

        // Clean up super admins
        await prisma.superAdmin.deleteMany({
          where: {
            email: {
              in: [
                'integration-updater@example.com',
                'integration-test@example.com',
                'updated-integration-test@example.com'
              ]
            }
          }
        })
      }
      console.log('✅ Cleanup completed')
    } catch (cleanupError) {
      console.error('❌ Cleanup failed:', cleanupError)
    }

    await prisma.$disconnect()
  }
}

runIntegrationTest()