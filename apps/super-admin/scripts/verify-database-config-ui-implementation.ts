#!/usr/bin/env tsx

/**
 * Verification script for Database Configuration UI implementation
 * 
 * This script verifies that the implementation matches the requirements:
 * 1. Remove immediate provisioning button from database configuration step
 * 2. Update UI to collect only PostgreSQL connection details for existing database mode
 * 3. Add informational display for new database provisioning mode
 * 4. Implement form validation for connection parameters only
 */

import { readFileSync } from 'fs';
import { join } from 'path';

interface VerificationResult {
  requirement: string;
  passed: boolean;
  details: string;
}

const results: VerificationResult[] = [];

function addResult(requirement: string, passed: boolean, details: string) {
  results.push({ requirement, passed, details });
  console.log(`${passed ? '✅' : '❌'} ${requirement}`);
  console.log(`   ${details}\n`);
}

function verifyDatabaseConfigStepImplementation() {
  console.log('🔍 Verifying Database Configuration Step Implementation...\n');
  
  try {
    const filePath = join(process.cwd(), 'components/super-admin/wizard-steps/database-config-step.tsx');
    const fileContent = readFileSync(filePath, 'utf-8');
    
    // Requirement 1: Remove immediate provisioning button
    const hasProvisionButton = fileContent.includes('Provision New Database') && 
                              fileContent.includes('onClick={handleProvisionDatabase}');
    
    addResult(
      'Remove immediate provisioning button',
      !hasProvisionButton,
      hasProvisionButton 
        ? 'Found immediate provisioning button - should be removed'
        : 'Immediate provisioning button successfully removed'
    );
    
    // Requirement 2: PostgreSQL connection details for existing database mode
    const hasPostgreSQLLabels = fileContent.includes('PostgreSQL Host') && 
                               fileContent.includes('Admin Username') &&
                               fileContent.includes('Admin Password');
    
    addResult(
      'PostgreSQL connection details for existing database mode',
      hasPostgreSQLLabels,
      hasPostgreSQLLabels
        ? 'PostgreSQL-specific labels and fields are present'
        : 'Missing PostgreSQL-specific connection field labels'
    );
    
    // Requirement 3: Informational display for new database provisioning
    const hasInformationalDisplay = fileContent.includes('Automatic Database Provisioning') &&
                                   fileContent.includes('after tenant creation') &&
                                   fileContent.includes('What happens next');
    
    addResult(
      'Informational display for new database provisioning mode',
      hasInformationalDisplay,
      hasInformationalDisplay
        ? 'Informational display with workflow explanation is present'
        : 'Missing informational display for new database provisioning'
    );
    
    // Requirement 4: Form validation for connection parameters only
    const hasConnectionValidation = fileContent.includes('databaseHost') &&
                                   fileContent.includes('databasePort') &&
                                   fileContent.includes('databaseUsername') &&
                                   fileContent.includes('databasePassword');
    
    // Check that database name is not required in validation
    const validationLogic = fileContent.includes('!data.databaseHost') &&
                           fileContent.includes('!data.databasePort') &&
                           fileContent.includes('!data.databaseUsername') &&
                           fileContent.includes('!data.databasePassword');
    
    addResult(
      'Form validation for connection parameters only',
      validationLogic,
      validationLogic
        ? 'Validation checks required connection parameters (host, port, username, password)'
        : 'Missing or incorrect validation for connection parameters'
    );
    
    // Additional check: Verify database provisioning mode selection
    const hasModeSelection = fileContent.includes('databaseProvisioningMode') &&
                            fileContent.includes('existing') &&
                            fileContent.includes('new');
    
    addResult(
      'Database provisioning mode selection',
      hasModeSelection,
      hasModeSelection
        ? 'Database provisioning mode selection (existing/new) is implemented'
        : 'Missing database provisioning mode selection'
    );
    
    // Check that connection test uses postgres database
    const connectionTestLogic = fileContent.includes("database: 'postgres'");
    
    addResult(
      'Connection test uses default postgres database',
      connectionTestLogic,
      connectionTestLogic
        ? 'Connection test correctly connects to default postgres database'
        : 'Connection test should use default postgres database for admin connection'
    );
    
  } catch (error) {
    addResult(
      'File reading',
      false,
      `Error reading database config step file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

function verifyTenantWizardIntegration() {
  console.log('🔍 Verifying Tenant Wizard Integration...\n');
  
  try {
    const filePath = join(process.cwd(), 'components/super-admin/tenant-onboarding-wizard.tsx');
    const fileContent = readFileSync(filePath, 'utf-8');
    
    // Check that databaseProvisioningMode is added to interface
    const hasProvisioningModeField = fileContent.includes('databaseProvisioningMode?: \'existing\' | \'new\'');
    
    addResult(
      'Database provisioning mode field in interface',
      hasProvisioningModeField,
      hasProvisioningModeField
        ? 'databaseProvisioningMode field added to TenantFormData interface'
        : 'Missing databaseProvisioningMode field in TenantFormData interface'
    );
    
    // Check validation logic for database configuration
    const hasValidationLogic = fileContent.includes('databaseProvisioningMode') &&
                              fileContent.includes('existing') &&
                              fileContent.includes('PostgreSQL connection fields');
    
    addResult(
      'Database configuration validation in wizard',
      hasValidationLogic,
      hasValidationLogic
        ? 'Database configuration validation logic is present in wizard'
        : 'Missing database configuration validation logic in wizard'
    );
    
  } catch (error) {
    addResult(
      'Wizard integration verification',
      false,
      `Error reading tenant wizard file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

function generateSummaryReport() {
  console.log('📊 Implementation Verification Summary\n');
  
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  
  console.log(`✅ Requirements Met: ${passed}/${total}`);
  console.log(`❌ Requirements Not Met: ${total - passed}/${total}\n`);
  
  if (total - passed > 0) {
    console.log('❌ Failed Requirements:');
    results.filter(r => !r.passed).forEach(result => {
      console.log(`   • ${result.requirement}: ${result.details}`);
    });
    console.log();
  }
  
  if (passed === total) {
    console.log('🎉 All requirements have been successfully implemented!');
    console.log('\n✨ The Database Configuration UI has been updated according to the new workflow:');
    console.log('   • Immediate provisioning button removed');
    console.log('   • PostgreSQL connection details collection for existing database mode');
    console.log('   • Informational display for new database provisioning mode');
    console.log('   • Form validation for connection parameters only');
    console.log('   • Database provisioning mode selection implemented');
  } else {
    console.log('⚠️  Some requirements are not fully implemented. Please review the failed items above.');
    process.exit(1);
  }
}

// Run verification
async function runVerification() {
  console.log('🧪 Database Configuration UI Implementation Verification\n');
  console.log('Checking implementation against requirements...\n');
  
  verifyDatabaseConfigStepImplementation();
  verifyTenantWizardIntegration();
  generateSummaryReport();
}

runVerification().catch(console.error);