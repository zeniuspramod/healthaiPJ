/**
 * Debug script for Tenant API Key validation
 */

import { apiKeyManagementService } from '../lib/services/api-key-management-service'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function debugTenantAPIKey() {
  console.log('🔍 Debugging Tenant API Key validation...\n')

  try {
    // Find a tenant
    const tenant = await prisma.tenant.findFirst()
    if (!tenant) {
      console.error('❌ No tenant found.')
      return
    }

    console.log(`📋 Using Tenant: ${tenant.name} (${tenant.id})`)

    // Generate tenant API key
    const tenantKey = await apiKeyManagementService.generateTenantAPIKey(
      tenant.id,
      'Debug Test Key'
    )
    console.log('✅ Generated Tenant API Key:', {
      keyId: tenantKey.keyId,
      key: tenantKey.key,
      hashedKey: tenantKey.hashedKey,
    })

    // Check what's stored in the database
    const storedTenant = await prisma.tenant.findUnique({
      where: { id: tenant.id },
      select: {
        tenantApiKeyHash: true,
        tenantApiKeyLabel: true,
        status: true,
      },
    })
    console.log('📊 Stored in database:', storedTenant)

    // Test bcrypt validation directly
    if (storedTenant?.tenantApiKeyHash) {
      const directValidation = await bcrypt.compare(tenantKey.key, storedTenant.tenantApiKeyHash)
      console.log('🔐 Direct bcrypt validation:', directValidation)
    }

    // Test our service validation
    const serviceValidation = await apiKeyManagementService.validateTenantAPIKey(tenant.id, tenantKey.key)
    console.log('🔧 Service validation:', serviceValidation)

    // Test finding tenant by API key
    const foundTenant = await apiKeyManagementService.findTenantByAPIKey(tenantKey.key)
    console.log('🔍 Found tenant by key:', foundTenant)

  } catch (error) {
    console.error('❌ Error debugging tenant API key:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the debug
debugTenantAPIKey().catch(console.error)