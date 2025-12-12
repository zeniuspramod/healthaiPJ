#!/usr/bin/env tsx

/**
 * Test script to verify the tenant wizard database provisioning fix
 * This script tests that tenant ID is properly passed to the database provisioning API
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testTenantWizardFix() {
  console.log('🧪 Testing Tenant Wizard Database Provisioning Fix...\n')

  try {
    // Step 1: Create a test tenant via API
    console.log('1️⃣ Creating test tenant...')
    
    const tenantData = {
      name: 'Test Tenant for Wizard Fix',
      type: 'clinic',
      street: '123 Test Street',
      city: 'Test City',
      state: 'Test State',
      zipCode: '12345',
      country: 'USA',
      phone: '+1-555-0123',
      email: `test-wizard-fix-${Date.now()}@example.com`,
      timezone: 'UTC',
      deploymentModel: 'isolated',
      databaseProvisioningMode: 'new',
      primaryContact: {
        name: 'Test Contact',
        email: 'contact@example.com',
        phone: '+1-555-0124',
        title: 'Administrator'
      }
    }

    const createResponse = await fetch('http://localhost:3000/api/tenants', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token' // This would be a real token in production
      },
      body: JSON.stringify(tenantData)
    })

    if (!createResponse.ok) {
      const errorData = await createResponse.json()
      console.error('❌ Failed to create tenant:', errorData)
      return
    }

    const tenant = await createResponse.json()
    console.log(`✅ Tenant created successfully: ${tenant.id}`)

    // Step 2: Test database provisioning API directly
    console.log('\n2️⃣ Testing database provisioning API...')
    
    const provisionResponse = await fetch(`http://localhost:3000/api/tenants/${tenant.id}/database/provision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      },
      body: JSON.stringify({
        mode: 'new'
      })
    })

    const provisionResult = await provisionResponse.json()
    
    if (provisionResponse.ok) {
      console.log('✅ Database provisioning API works correctly')
      console.log('📊 Provisioning result:', provisionResult)
    } else {
      console.error('❌ Database provisioning failed:', provisionResult)
      
      // Check if it's the "Tenant ID is required" error
      if (provisionResult.error?.message === 'Tenant ID is required') {
        console.error('🐛 BUG CONFIRMED: Tenant ID is not being passed correctly to the API')
      }
    }

    // Step 3: Test rollback functionality
    console.log('\n3️⃣ Testing rollback functionality...')
    
    const deleteResponse = await fetch(`http://localhost:3000/api/tenants/${tenant.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer test-token'
      }
    })

    if (deleteResponse.ok) {
      const deleteResult = await deleteResponse.json()
      console.log('✅ Rollback functionality works:', deleteResult.message)
    } else {
      const deleteError = await deleteResponse.json()
      console.error('❌ Rollback failed:', deleteError)
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testTenantWizardFix().catch(console.error)