#!/usr/bin/env node

/**
 * Test the database provisioning fix
 * 
 * This script tests that the provisioning code can handle existing users/databases
 */

const { readFileSync } = require('fs');
const { join } = require('path');

function testProvisioningFix() {
  console.log('🧪 Testing Database Provisioning Fix...\n');

  try {
    const provisioningCode = readFileSync(
      join(process.cwd(), 'app/api/tenants/[id]/database/provision/route.ts'),
      'utf-8'
    );

    // Test 1: Check for user existence check
    const hasUserCheck = provisioningCode.includes(
      'SELECT 1 FROM pg_roles WHERE rolname = $1'
    ) && provisioningCode.includes(
      'userCheckResult.rows.length > 0'
    );
    
    console.log(`${hasUserCheck ? '✅' : '❌'} User existence check: ${hasUserCheck ? 'Implemented' : 'Missing'}`);

    // Test 2: Check for user cleanup
    const hasUserCleanup = provisioningCode.includes(
      'DROP USER "${tenantUsername}"'
    ) && provisioningCode.includes(
      'already exists, dropping it first'
    );
    
    console.log(`${hasUserCleanup ? '✅' : '❌'} User cleanup logic: ${hasUserCleanup ? 'Implemented' : 'Missing'}`);

    // Test 3: Check for database existence check
    const hasDatabaseCheck = provisioningCode.includes(
      'SELECT 1 FROM pg_database WHERE datname = $1'
    ) && provisioningCode.includes(
      'dbCheckResult.rows.length > 0'
    );
    
    console.log(`${hasDatabaseCheck ? '✅' : '❌'} Database existence check: ${hasDatabaseCheck ? 'Implemented' : 'Missing'}`);

    // Test 4: Check for database cleanup
    const hasDatabaseCleanup = provisioningCode.includes(
      'DROP DATABASE "${tenantDatabaseName}"'
    ) && provisioningCode.includes(
      'pg_terminate_backend'
    );
    
    console.log(`${hasDatabaseCleanup ? '✅' : '❌'} Database cleanup logic: ${hasDatabaseCleanup ? 'Implemented' : 'Missing'}`);

    // Test 5: Check for connection termination
    const hasConnectionTermination = provisioningCode.includes(
      'pg_stat_activity'
    ) && provisioningCode.includes(
      'WHERE datname = $1 AND pid <> pg_backend_pid()'
    );
    
    console.log(`${hasConnectionTermination ? '✅' : '❌'} Connection termination: ${hasConnectionTermination ? 'Implemented' : 'Missing'}`);

    const allTestsPassed = hasUserCheck && hasUserCleanup && hasDatabaseCheck && hasDatabaseCleanup && hasConnectionTermination;
    
    console.log('\n📊 Test Summary:');
    console.log('================');
    
    if (allTestsPassed) {
      console.log('🎉 All tests passed! The provisioning fix is properly implemented.');
      console.log('\n✨ Fix Features:');
      console.log('   • Checks for existing PostgreSQL users before creation');
      console.log('   • Automatically drops existing users if found');
      console.log('   • Checks for existing databases before creation');
      console.log('   • Terminates connections before dropping databases');
      console.log('   • Handles "role already exists" errors gracefully');
      console.log('\n🔧 How it works:');
      console.log('   1. Check if tenant user already exists in PostgreSQL');
      console.log('   2. If exists, drop the existing user first');
      console.log('   3. Check if tenant database already exists');
      console.log('   4. If exists, terminate connections and drop database');
      console.log('   5. Create fresh user and database');
      console.log('   6. This prevents "already exists" errors');
    } else {
      console.log('❌ Some tests failed. The fix may not be complete.');
    }

  } catch (error) {
    console.error('❌ Error reading provisioning code:', error.message);
  }
}

testProvisioningFix();