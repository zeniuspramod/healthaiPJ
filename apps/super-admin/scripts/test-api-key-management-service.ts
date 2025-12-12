/**
 * Test script for API Key Management Service
 */

import { apiKeyManagementService } from '../lib/services/api-key-management-service'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testAPIKeyManagementService() {
  console.log('🔑 Testing API Key Management Service...\n')

  try {
    // Find a super admin to use for testing
    const superAdmin = await prisma.superAdmin.findFirst()
    if (!superAdmin) {
      console.error('❌ No super admin found. Please create one first.')
      return
    }

    console.log(`📋 Using Super Admin: ${superAdmin.firstName} ${superAdmin.lastName} (${superAdmin.email})`)

    // Test 1: Generate Super Admin API Key
    console.log('\n1️⃣ Testing Super Admin API Key Generation...')
    const superAdminKey = await apiKeyManagementService.generateSuperAdminAPIKey(
      superAdmin.id,
      'Test Super Admin Key'
    )
    console.log('✅ Generated Super Admin API Key:', {
      keyId: superAdminKey.keyId,
      label: superAdminKey.label,
      keyLength: superAdminKey.key.length,
      hashedKeyLength: superAdminKey.hashedKey.length,
    })

    // Test 2: Validate Super Admin API Key
    console.log('\n2️⃣ Testing Super Admin API Key Validation...')
    const isValidSuperAdmin = await apiKeyManagementService.validateSuperAdminAPIKey(superAdminKey.key)
    console.log('✅ Super Admin API Key validation:', isValidSuperAdmin)

    const isInvalidSuperAdmin = await apiKeyManagementService.validateSuperAdminAPIKey('invalid-key')
    console.log('✅ Invalid Super Admin API Key validation:', isInvalidSuperAdmin)

    // Test 3: List Super Admin API Keys
    console.log('\n3️⃣ Testing Super Admin API Key Listing...')
    const superAdminKeys = await apiKeyManagementService.listSuperAdminAPIKeys()
    console.log('✅ Super Admin API Keys count:', superAdminKeys.length)
    console.log('✅ Latest key:', superAdminKeys[0])

    // Test 4: Get Usage Stats
    console.log('\n4️⃣ Testing Usage Statistics...')
    const usageStats = await apiKeyManagementService.getAPIKeyUsageStats(superAdminKey.keyId)
    console.log('✅ Usage stats:', usageStats)

    // Test 5: Record API Key Usage
    console.log('\n5️⃣ Testing Usage Recording...')
    await apiKeyManagementService.recordAPIKeyUsage(
      superAdminKey.keyId,
      '/api/test',
      'GET',
      200,
      '127.0.0.1',
      'test-agent'
    )
    console.log('✅ Recorded API key usage')

    // Test 6: Get Updated Usage Stats
    console.log('\n6️⃣ Testing Updated Usage Statistics...')
    const updatedStats = await apiKeyManagementService.getAPIKeyUsageStats(superAdminKey.keyId)
    console.log('✅ Updated usage stats:', updatedStats)

    // Test 7: Find a tenant for tenant API key testing
    console.log('\n7️⃣ Testing Tenant API Key Generation...')
    const tenant = await prisma.tenant.findFirst()
    if (!tenant) {
      console.log('⚠️ No tenant found for tenant API key testing')
    } else {
      console.log(`📋 Using Tenant: ${tenant.name} (${tenant.id})`)

      // Generate tenant API key
      const tenantKey = await apiKeyManagementService.generateTenantAPIKey(
        tenant.id,
        'Test Tenant Key'
      )
      console.log('✅ Generated Tenant API Key:', {
        keyId: tenantKey.keyId,
        label: tenantKey.label,
        keyLength: tenantKey.key.length,
      })

      // Validate tenant API key
      const isValidTenant = await apiKeyManagementService.validateTenantAPIKey(tenant.id, tenantKey.key)
      console.log('✅ Tenant API Key validation:', isValidTenant)

      // Get tenant API key info
      const tenantKeyInfo = await apiKeyManagementService.getTenantAPIKey(tenant.id)
      console.log('✅ Tenant API Key info:', tenantKeyInfo)
    }

    // Test 8: Update API Key Label
    console.log('\n8️⃣ Testing Label Update...')
    await apiKeyManagementService.updateAPIKeyLabel(superAdminKey.keyId, 'Updated Test Label')
    console.log('✅ Updated API key label')

    // Test 9: Get Detailed Usage Stats
    console.log('\n9️⃣ Testing Detailed Usage Statistics...')
    const detailedStats = await apiKeyManagementService.getDetailedUsageStats(superAdminKey.keyId, 7)
    console.log('✅ Detailed usage stats:', detailedStats)

    // Test 10: Revoke Super Admin API Key
    console.log('\n🔟 Testing Super Admin API Key Revocation...')
    await apiKeyManagementService.revokeSuperAdminAPIKey(superAdminKey.keyId)
    console.log('✅ Revoked Super Admin API Key')

    // Verify revocation
    const isValidAfterRevocation = await apiKeyManagementService.validateSuperAdminAPIKey(superAdminKey.key)
    console.log('✅ API Key validation after revocation:', isValidAfterRevocation)

    console.log('\n🎉 All API Key Management Service tests completed successfully!')

  } catch (error) {
    console.error('❌ Error testing API Key Management Service:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testAPIKeyManagementService().catch(console.error)