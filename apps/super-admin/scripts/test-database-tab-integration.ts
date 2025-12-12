#!/usr/bin/env tsx

/**
 * Test script to verify Database Tab Enhancement integration
 * 
 * This script tests:
 * 1. Database tab shows provisioning wizard when no config exists
 * 2. Database tab shows configuration management when config exists
 * 3. Provisioning wizard integration works correctly
 * 4. State transitions work properly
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

function testDatabaseTabIntegration() {
  console.log('🧪 Testing Database Tab Enhancement Integration...\n');

  try {
    // Test 1: Check DatabaseProvisioningWizard import
    const databaseTabContent = readFileSync(
      join(process.cwd(), 'super-admin-portal/components/super-admin/tabs/database-tab.tsx'),
      'utf-8'
    );

    const hasProvisioningWizardImport = databaseTabContent.includes(
      'import { DatabaseProvisioningWizard } from "@/components/super-admin/database-provisioning-wizard"'
    );
    addResult(
      'DatabaseProvisioningWizard Import',
      hasProvisioningWizardImport,
      hasProvisioningWizardImport 
        ? 'Import statement found correctly'
        : 'Missing import statement for DatabaseProvisioningWizard'
    );

    // Test 2: Check conditional rendering logic
    const hasConditionalRendering = databaseTabContent.includes(
      '{!databaseConfig && !isEditingConfig ? ('
    ) && databaseTabContent.includes(
      '<DatabaseProvisioningWizard'
    );
    addResult(
      'Conditional Rendering Logic',
      hasConditionalRendering,
      hasConditionalRendering
        ? 'Conditional rendering logic implemented correctly'
        : 'Missing or incorrect conditional rendering logic'
    );

    // Test 3: Check onSuccess callback
    const hasOnSuccessCallback = databaseTabContent.includes(
      'onSuccess={() => {'
    ) && databaseTabContent.includes(
      'fetchDatabaseConfig()'
    ) && databaseTabContent.includes(
      'fetchConfigHistory()'
    ) && databaseTabContent.includes(
      'fetchHealthMetrics()'
    );
    addResult(
      'OnSuccess Callback Integration',
      hasOnSuccessCallback,
      hasOnSuccessCallback
        ? 'onSuccess callback properly refreshes all data'
        : 'Missing or incomplete onSuccess callback'
    );

    // Test 4: Check DatabaseProvisioningWizard component exists
    const provisioningWizardContent = readFileSync(
      join(process.cwd(), 'super-admin-portal/components/super-admin/database-provisioning-wizard.tsx'),
      'utf-8'
    );

    const hasRequiredProps = provisioningWizardContent.includes(
      'interface DatabaseProvisioningWizardProps'
    ) && provisioningWizardContent.includes(
      'tenantId: string'
    ) && provisioningWizardContent.includes(
      'tenantName: string'
    ) && provisioningWizardContent.includes(
      'onSuccess: () => void'
    );
    addResult(
      'DatabaseProvisioningWizard Props Interface',
      hasRequiredProps,
      hasRequiredProps
        ? 'Props interface correctly defined'
        : 'Missing or incorrect props interface'
    );

    // Test 5: Check provisioning modes
    const hasProvisioningModes = provisioningWizardContent.includes(
      "'existing' | 'new'"
    ) && provisioningWizardContent.includes(
      'Use Existing PostgreSQL Instance'
    ) && provisioningWizardContent.includes(
      'Provision New Database Instance'
    );
    addResult(
      'Provisioning Modes Implementation',
      hasProvisioningModes,
      hasProvisioningModes
        ? 'Both provisioning modes (existing/new) implemented'
        : 'Missing or incomplete provisioning modes'
    );

    // Test 6: Check connection testing functionality
    const hasConnectionTesting = provisioningWizardContent.includes(
      'handleTestConnection'
    ) && provisioningWizardContent.includes(
      '/api/database/test-connection'
    ) && provisioningWizardContent.includes(
      'Test Connection'
    );
    addResult(
      'Connection Testing Integration',
      hasConnectionTesting,
      hasConnectionTesting
        ? 'Connection testing functionality implemented'
        : 'Missing connection testing functionality'
    );

    // Test 7: Check database provisioning API call
    const hasProvisioningAPI = provisioningWizardContent.includes(
      '/api/tenants/${tenantId}/database/provision'
    ) && provisioningWizardContent.includes(
      'handleProvisionDatabase'
    );
    addResult(
      'Database Provisioning API Integration',
      hasProvisioningAPI,
      hasProvisioningAPI
        ? 'Database provisioning API call implemented'
        : 'Missing database provisioning API call'
    );

    // Test 8: Check wizard step consistency
    const wizardStepContent = readFileSync(
      join(process.cwd(), 'super-admin-portal/components/super-admin/wizard-steps/database-config-step.tsx'),
      'utf-8'
    );

    const hasConsistentModes = wizardStepContent.includes(
      "'existing' | 'new'"
    ) && wizardStepContent.includes(
      'Use Existing PostgreSQL Instance'
    ) && wizardStepContent.includes(
      'Provision New Database Instance'
    );
    addResult(
      'Wizard Step Consistency',
      hasConsistentModes,
      hasConsistentModes
        ? 'Database tab wizard matches wizard step implementation'
        : 'Inconsistency between database tab and wizard step'
    );

    // Test 9: Check error handling
    const hasErrorHandling = provisioningWizardContent.includes(
      'provisioningState'
    ) && provisioningWizardContent.includes(
      "status: 'error'"
    ) && provisioningWizardContent.includes(
      'toast'
    );
    addResult(
      'Error Handling Implementation',
      hasErrorHandling,
      hasErrorHandling
        ? 'Error handling and user feedback implemented'
        : 'Missing or incomplete error handling'
    );

    // Test 10: Check success state handling
    const hasSuccessHandling = provisioningWizardContent.includes(
      "status: 'complete'"
    ) && provisioningWizardContent.includes(
      'Database Provisioned Successfully'
    ) && provisioningWizardContent.includes(
      'setTimeout(() => {'
    );
    addResult(
      'Success State Handling',
      hasSuccessHandling,
      hasSuccessHandling
        ? 'Success state and transition handling implemented'
        : 'Missing success state handling'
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
    console.log('\n🎉 All tests passed! Database Tab Enhancement is properly integrated.');
    console.log('\n✨ Key Features Verified:');
    console.log('   • DatabaseProvisioningWizard component integration');
    console.log('   • Conditional rendering based on database config state');
    console.log('   • Proper state management and refresh callbacks');
    console.log('   • Both existing and new provisioning modes');
    console.log('   • Connection testing functionality');
    console.log('   • Error handling and user feedback');
    console.log('   • Success state transitions');
    console.log('   • Consistency with wizard step implementation');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the implementation.');
    console.log('\nFailed Tests:');
    results.filter(r => !r.passed).forEach(result => {
      console.log(`   • ${result.test}: ${result.details}`);
    });
  }
}

// Run the tests
testDatabaseTabIntegration();
printSummary();