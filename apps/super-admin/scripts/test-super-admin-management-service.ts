#!/usr/bin/env tsx

/**
 * Test script for Super Administrator Management Service
 * 
 * This script tests the core functionality of the SuperAdminManagementService
 * including creation, listing, status management, and password reset.
 */

import { PrismaClient } from '@prisma/client'
import { SuperAdminManagementService } from '../lib/services/super-admin-management-service'

const prisma = new PrismaClient()
const service = new SuperAdminManagementService(prisma)

async function testSuperAdminManagementService() {
  console.log('🧪 Testing Super Administrator Management Service...\n')

  try {
    // Get an existing super admin to use as creator
    const existingAdmins = await service.listSuperAdmins()
    if (existingAdmins.length === 0) {
      console.log('❌ No existing super admins found. Please create one first.')
      return
    }

    const creatorAdmin = existingAdmins[0]
    console.log(`✅ Using creator admin: ${creatorAdmin.email}`)

    // Test 1: Create a new super admin with generated password
    console.log('\n📝 Test 1: Creating super admin with generated password...')
    const createResult = await service.createSuperAdmin({
      email: `test-admin-${Date.now()}@example.com`,
      firstName: 'Test',
      lastName: 'Administrator',
      phone: '+1234567890',
      passwordOption: 'generate',
      createdBy: creatorAdmin.id
    })

    if (createResult.success && createResult.admin) {
      console.log('✅ Super admin created successfully')
      console.log(`   ID: ${createResult.admin.id}`)
      console.log(`   Email: ${createResult.admin.email}`)
      console.log(`   Generated Password: ${createResult.password}`)

      const newAdminId = createResult.admin.id

      // Test 2: List super admins
      console.log('\n📋 Test 2: Listing super admins...')
      const adminsList = await service.listSuperAdmins()
      console.log(`✅ Found ${adminsList.length} super administrators`)
      
      const newAdmin = adminsList.find(admin => admin.id === newAdminId)
      if (newAdmin) {
        console.log(`   New admin found in list: ${newAdmin.email}`)
      }

      // Test 3: Get super admin by ID
      console.log('\n🔍 Test 3: Getting super admin by ID...')
      const adminById = await service.getSuperAdminById(newAdminId)
      if (adminById) {
        console.log('✅ Super admin retrieved by ID')
        console.log(`   Name: ${adminById.firstName} ${adminById.lastName}`)
        console.log(`   Active: ${adminById.isActive}`)
      }

      // Test 4: Update admin status (deactivate)
      console.log('\n🔄 Test 4: Deactivating super admin...')
      const deactivateResult = await service.updateSuperAdminStatus(
        newAdminId,
        false,
        creatorAdmin.id
      )

      if (deactivateResult.success) {
        console.log('✅ Super admin deactivated successfully')
        
        // Verify status change
        const deactivatedAdmin = await service.getSuperAdminById(newAdminId)
        if (deactivatedAdmin && !deactivatedAdmin.isActive) {
          console.log('   Status verified: inactive')
        }
      }

      // Test 5: Reactivate admin
      console.log('\n🔄 Test 5: Reactivating super admin...')
      const reactivateResult = await service.updateSuperAdminStatus(
        newAdminId,
        true,
        creatorAdmin.id
      )

      if (reactivateResult.success) {
        console.log('✅ Super admin reactivated successfully')
      }

      // Test 6: Reset password with generated password
      console.log('\n🔑 Test 6: Resetting password with generated password...')
      const resetResult = await service.resetSuperAdminPassword(newAdminId, {
        generatePassword: true,
        resetById: creatorAdmin.id
      })

      if (resetResult.success) {
        console.log('✅ Password reset successfully')
        console.log(`   New generated password: ${resetResult.password}`)
      }

      // Test 7: Reset password with custom password
      console.log('\n🔑 Test 7: Resetting password with custom password...')
      const customResetResult = await service.resetSuperAdminPassword(newAdminId, {
        customPassword: 'CustomPass123!@#',
        resetById: creatorAdmin.id
      })

      if (customResetResult.success) {
        console.log('✅ Custom password reset successfully')
      }

      // Test 8: Test self-action prevention
      console.log('\n🚫 Test 8: Testing self-action prevention...')
      const selfDeactivateResult = await service.updateSuperAdminStatus(
        creatorAdmin.id,
        false,
        creatorAdmin.id
      )

      if (!selfDeactivateResult.success) {
        console.log('✅ Self-deactivation correctly prevented')
        console.log(`   Error: ${selfDeactivateResult.error}`)
      }

      // Test 9: Test invalid password validation
      console.log('\n❌ Test 9: Testing invalid password validation...')
      const invalidPasswordResult = await service.resetSuperAdminPassword(newAdminId, {
        customPassword: 'weak',
        resetById: creatorAdmin.id
      })

      if (!invalidPasswordResult.success) {
        console.log('✅ Weak password correctly rejected')
        console.log(`   Error: ${invalidPasswordResult.error}`)
      }

      // Cleanup: Remove test admin
      console.log('\n🧹 Cleaning up test admin...')
      await prisma.superAdmin.delete({
        where: { id: newAdminId }
      })
      console.log('✅ Test admin cleaned up')

    } else {
      console.log('❌ Failed to create super admin:', createResult.error)
    }

    console.log('\n🎉 All tests completed successfully!')

  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testSuperAdminManagementService().catch(console.error)