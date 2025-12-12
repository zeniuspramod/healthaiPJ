#!/usr/bin/env tsx

/**
 * Diagnostic script to identify tenant portal authentication issues
 * This script simulates the authentication process to find where it's failing
 */

import bcrypt from 'bcryptjs'
import { Client } from 'pg'

console.log('🔍 Diagnosing Tenant Portal Authentication Issues...\n')

async function diagnoseAuthIssue() {
  // Test with a real tenant from the super admin database
  const superAdminClient = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/healthai_super_admin'
  })

  const sharedClient = new Client({
    connectionString: process.env.TENANT_PATIENT_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient'
  })

  try {
    // Connect to both databases
    await superAdminClient.connect()
    await sharedClient.connect()
    console.log('✅ Connected to both databases')

    // Test 1: Check if there are any tenants in super admin database
    console.log('\n1. Checking available tenants...')
    const tenantsResult = await superAdminClient.query(`
      SELECT id, name, "deploymentModel", subdomain 
      FROM tenants 
      ORDER BY "createdAt" DESC 
      LIMIT 5
    `)
    
    if (tenantsResult.rows.length === 0) {
      console.log('   ❌ No tenants found in super admin database')
      return
    }
    
    console.log(`   ✅ Found ${tenantsResult.rows.length} tenants:`)
    tenantsResult.rows.forEach((tenant, index) => {
      console.log(`      ${index + 1}. ${tenant.name} (${tenant.id}) - ${tenant.deploymentModel} - subdomain: ${tenant.subdomain || 'none'}`)
    })

    // Use the first tenant for testing
    const testTenant = tenantsResult.rows[0]
    console.log(`\n   🎯 Using tenant: ${testTenant.name} (${testTenant.id})`)

    // Test 2: Check if there are administrators for this tenant
    console.log('\n2. Checking administrators for this tenant...')
    const adminsResult = await sharedClient.query(`
      SELECT id, email, "firstName", "lastName", role, "isActive", "createdAt"
      FROM users 
      WHERE "tenantId" = $1 AND role IN ('admin', 'super_admin')
      ORDER BY "createdAt" DESC
    `, [testTenant.id])
    
    if (adminsResult.rows.length === 0) {
      console.log('   ❌ No administrators found for this tenant')
      console.log('   💡 This might be why login is failing - no admin users exist')
      
      // Create a test administrator
      console.log('\n   🔧 Creating a test administrator...')
      const testPassword = 'TestAdmin123!'
      const hashedPassword = await bcrypt.hash(testPassword, 12)
      const testUserId = 'test-admin-' + Date.now()
      
      try {
        await sharedClient.query(`
          INSERT INTO users (id, "tenantId", email, password, "firstName", "lastName", phone, role, "isActive", "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        `, [
          testUserId,
          testTenant.id,
          'test-admin@' + (testTenant.subdomain || 'tenant') + '.com',
          hashedPassword,
          'Test',
          'Administrator',
          '+1234567890',
          'admin',
          true,
          new Date(),
          new Date()
        ])
        
        console.log('   ✅ Test administrator created:')
        console.log(`      Email: test-admin@${testTenant.subdomain || 'tenant'}.com`)
        console.log(`      Password: ${testPassword}`)
        console.log(`      Tenant: ${testTenant.name}`)
        
      } catch (error) {
        console.log('   ❌ Failed to create test administrator:', error.message)
      }
      
    } else {
      console.log(`   ✅ Found ${adminsResult.rows.length} administrators:`)
      adminsResult.rows.forEach((admin, index) => {
        console.log(`      ${index + 1}. ${admin.firstName} ${admin.lastName} (${admin.email}) - ${admin.role} - Active: ${admin.isActive}`)
      })
    }

    // Test 3: Check tenant portal configuration
    console.log('\n3. Checking tenant portal configuration...')
    
    // Check if tenant has subdomain
    if (testTenant.subdomain) {
      console.log(`   ✅ Tenant has subdomain: ${testTenant.subdomain}`)
      console.log(`   💡 Tenant portal URL should be: http://${testTenant.subdomain}.localhost:3001`)
    } else {
      console.log('   ⚠️  Tenant has no subdomain configured')
      console.log('   💡 This might cause authentication issues if using subdomain-based auth')
    }

    // Test 4: Check super admin API configuration
    console.log('\n4. Checking super admin API configuration...')
    const apiConfigResult = await superAdminClient.query(`
      SELECT id, name, "tenantPortalUrl" 
      FROM tenants 
      WHERE id = $1
    `, [testTenant.id])
    
    if (apiConfigResult.rows.length > 0) {
      const tenant = apiConfigResult.rows[0]
      console.log(`   ✅ Tenant portal URL: ${tenant.tenantPortalUrl || 'Not configured'}`)
      
      if (!tenant.tenantPortalUrl) {
        console.log('   ⚠️  No tenant portal URL configured - this might affect email links')
      }
    }

    // Test 5: Simulate authentication process
    console.log('\n5. Simulating authentication process...')
    
    if (adminsResult.rows.length > 0) {
      const testAdmin = adminsResult.rows[0]
      console.log(`   🎯 Testing with admin: ${testAdmin.email}`)
      
      // Check if we can find the user by email
      const userLookupResult = await sharedClient.query(`
        SELECT id, email, password, "firstName", "lastName", role, "isActive", "tenantId"
        FROM users 
        WHERE email = $1
      `, [testAdmin.email])
      
      if (userLookupResult.rows.length === 0) {
        console.log('   ❌ User not found by email lookup')
      } else {
        const user = userLookupResult.rows[0]
        console.log('   ✅ User found by email lookup')
        console.log(`      Active: ${user.isActive}`)
        console.log(`      Role: ${user.role}`)
        console.log(`      Tenant ID: ${user.tenantId}`)
        
        // Check if user belongs to correct tenant
        if (user.tenantId === testTenant.id) {
          console.log('   ✅ User belongs to correct tenant')
        } else {
          console.log(`   ❌ User belongs to different tenant: ${user.tenantId} (expected: ${testTenant.id})`)
        }
        
        // Check if user is active
        if (user.isActive) {
          console.log('   ✅ User is active')
        } else {
          console.log('   ❌ User is inactive - this will cause login failure')
        }
        
        // Check if role is valid
        if (['admin', 'super_admin'].includes(user.role)) {
          console.log('   ✅ User has valid admin role')
        } else {
          console.log(`   ❌ User has invalid role: ${user.role}`)
        }
      }
    }

    console.log('\n📋 Summary and Recommendations:')
    console.log('   1. Verify tenant has administrators created')
    console.log('   2. Ensure administrators are active (isActive = true)')
    console.log('   3. Check subdomain configuration if using subdomain auth')
    console.log('   4. Verify tenant portal environment variables')
    console.log('   5. Test with the correct tenant portal URL')
    
    if (testTenant.subdomain) {
      console.log(`\n🌐 To test login, use: http://${testTenant.subdomain}.localhost:3001`)
    } else {
      console.log('\n🌐 To test login, use: http://localhost:3001')
    }

  } catch (error) {
    console.error('❌ Diagnostic failed:', error)
  } finally {
    await superAdminClient.end()
    await sharedClient.end()
  }
}

// Run the diagnostic
diagnoseAuthIssue().catch(console.error)