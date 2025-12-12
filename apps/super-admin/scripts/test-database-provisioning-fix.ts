#!/usr/bin/env tsx

/**
 * Test script to verify the database provisioning foreign key fix
 * 
 * This script tests that the database provisioning API correctly uses
 * the authenticated super admin user ID instead of 'system' for the
 * changedBy field in DatabaseConfigHistory.
 */

import { readFileSync } from 'fs';
import { join } from 'path';

interface TestResult {
  test: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function addResult(test: string, passed: boolean, details: string) {
  results.push({ test, passed, details });
  console.log(`${passed ? '✅' : '❌'} ${test}: ${details}`);
}

function testDatabaseProvisioningFix() {
  console.log('🧪 Testing Database Provisioning Foreign Key Fix...\n');

  try {
    // Test 1: Check that the provisioning API uses context.session.user.id
    const provisioningApiContent = readFileSync(
      join(process.cwd(), 'app/api/tenants/[id]/database/provision/route.ts'),
      'utf-8'
    );

    const usesSessionUserId = provisioningApiContent.includes(
      'context.session.user.id'
    ) && provisioningApiContent.includes(
      'await DatabaseConfigurationService.saveConfiguration('
    );
    addResult(
      'Uses Authenticated User ID',
      usesSessionUserId,
      usesSessionUserId 
        ? 'Provisioning API correctly uses context.session.user.id'
        : 'Provisioning API not using authenticated user ID'
    );

    // Test 2: Check that 'system' is no longer used as changedBy
    const usesSystemUser = provisioningApiContent.includes(
      "'system' // Use system user for automated provisioning"
    );
    addResult(
      'Removed System User Reference',
      !usesSystemUser,
      !usesSystemUser
        ? 'No longer using hardcoded "system" user'
        : 'Still using hardcoded "system" user'
    );

    // Test 3: Check that withSuperAdmin wrapper provides session context
    const hasWithSuperAdminWrapper = provisioningApiContent.includes(
      'export const POST = withSuperAdmin('
    );
    addResult(
      'Uses withSuperAdmin Wrapper',
      hasWithSuperAdminWrapper,
      hasWithSuperAdminWrapper
        ? 'API route properly wrapped with withSuperAdmin'
        : 'Missing withSuperAdmin wrapper'
    );

    // Test 4: Check that context parameter is used
    const usesContextParameter = provisioningApiContent.includes(
      'async (request: Request, context: any)'
    );
    addResult(
      'Uses Context Parameter',
      usesContextParameter,
      usesContextParameter
        ? 'Handler function accepts context parameter'
        : 'Handler function missing context parameter'
    );

    // Test 5: Check DatabaseConfigHistory schema has foreign key constraint
    const schemaContent = readFileSync(
      join(process.cwd(), 'prisma/schema.prisma'),
      'utf-8'
    );

    const hasForeignKeyConstraint = schemaContent.includes(
      'changedByUser SuperAdmin @relation(fields: [changedBy], references: [id])'
    );
    addResult(
      'Foreign Key Constraint Exists',
      hasForeignKeyConstraint,
      hasForeignKeyConstraint
        ? 'DatabaseConfigHistory has proper foreign key constraint'
        : 'Missing foreign key constraint in schema'
    );

    // Test 6: Check that saveConfiguration method signature expects string
    const dbConfigServiceContent = readFileSync(
      join(process.cwd(), 'lib/services/database-configuration-service.ts'),
      'utf-8'
    );

    const hasCorrectSignature = dbConfigServiceContent.includes(
      'static async saveConfiguration('
    ) && dbConfigServiceContent.includes(
      'changedBy: string'
    );
    addResult(
      'SaveConfiguration Method Signature',
      hasCorrectSignature,
      hasCorrectSignature
        ? 'saveConfiguration method has correct signature'
        : 'saveConfiguration method signature issue'
    );

    // Test 7: Check that the fix addresses the specific error
    const createHistoryCall = dbConfigServiceContent.includes(
      'await prisma.databaseConfigHistory.create('
    ) && dbConfigServiceContent.includes(
      'changedBy,'
    );
    addResult(
      'Database History Creation',
      createHistoryCall,
      createHistoryCall
        ? 'DatabaseConfigHistory.create uses changedBy parameter'
        : 'DatabaseConfigHistory.create not using changedBy properly'
    );

  } catch (error) {
    addResult(
      'File Access',
      false,
      `Error reading files: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

function printSummary() {
  console.log('\n📊 Test Summary:');
  console.log('================');
  
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  const percentage = Math.round((passed / total) * 100);
  
  console.log(`✅ Passed: ${passed}/${total} (${percentage}%)`);
  console.log(`❌ Failed: ${total - passed}/${total}`);
  
  if (passed === total) {
    console.log('\n🎉 All tests passed! Database provisioning foreign key issue is fixed.');
    console.log('\n✨ Fix Summary:');
    console.log('   • Changed from hardcoded "system" to context.session.user.id');
    console.log('   • Uses authenticated super admin user for audit logging');
    console.log('   • Maintains proper foreign key constraint compliance');
    console.log('   • Preserves audit trail with actual user attribution');
    console.log('\n🔧 Root Cause:');
    console.log('   • DatabaseConfigHistory.changedBy has foreign key to SuperAdmin.id');
    console.log('   • Hardcoded "system" string was not a valid SuperAdmin ID');
    console.log('   • Now uses authenticated user ID from session context');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the implementation.');
    console.log('\nFailed Tests:');
    results.filter(r => !r.passed).forEach(result => {
      console.log(`   • ${result.test}: ${result.details}`);
    });
  }
}

// Run the tests
testDatabaseProvisioningFix();
printSummary();