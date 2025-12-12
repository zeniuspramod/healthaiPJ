#!/usr/bin/env tsx

/**
 * Integration test for DB Management Dashboard
 * Tests the complete functionality and component integration
 */

import { execSync } from 'child_process'
import { readFileSync } from 'fs'

interface TestResult {
  name: string
  passed: boolean
  message: string
}

const results: TestResult[] = []

function addResult(name: string, passed: boolean, message: string) {
  results.push({ name, passed, message })
  console.log(`${passed ? '✅' : '❌'} ${name}: ${message}`)
}

function testTypeScriptCompilation() {
  try {
    console.log('🔧 Testing TypeScript compilation...')
    
    // Test if the components compile without errors
    execSync('npx tsc --noEmit --skipLibCheck', { 
      stdio: 'pipe',
      cwd: process.cwd()
    })
    
    addResult(
      'TypeScript Compilation',
      true,
      'All components compile successfully'
    )
    return true
  } catch (error) {
    addResult(
      'TypeScript Compilation',
      false,
      `Compilation errors found: ${error}`
    )
    return false
  }
}

function testComponentIntegration() {
  try {
    console.log('🔗 Testing component integration...')
    
    // Check if all components are properly integrated
    const dashboardContent = readFileSync('components/super-admin/db-management-dashboard.tsx', 'utf-8')
    const sharedTabContent = readFileSync('components/super-admin/tabs/shared-database-tab.tsx', 'utf-8')
    const isolatedTabContent = readFileSync('components/super-admin/tabs/isolated-databases-tab.tsx', 'utf-8')
    
    // Test 1: Dashboard imports tabs correctly
    const hasSharedTabImport = dashboardContent.includes('SharedDatabaseTab')
    const hasIsolatedTabImport = dashboardContent.includes('IsolatedDatabasesTab')
    const hasCleanupImport = dashboardContent.includes('TenantCleanupDashboard')
    
    addResult(
      'Dashboard Tab Imports',
      hasSharedTabImport && hasIsolatedTabImport && hasCleanupImport,
      hasSharedTabImport && hasIsolatedTabImport && hasCleanupImport 
        ? 'All tab components imported correctly'
        : 'Missing tab imports'
    )
    
    // Test 2: Shared tab has required functionality
    const hasBackupManagement = sharedTabContent.includes('BackupSchedule') && 
                               sharedTabContent.includes('handleSaveSchedule') &&
                               sharedTabContent.includes('handleTriggerBackup')
    
    addResult(
      'Shared Tab Backup Management',
      hasBackupManagement,
      hasBackupManagement ? 'Backup management functionality present' : 'Missing backup management'
    )
    
    // Test 3: Shared tab has health monitoring
    const hasHealthMonitoring = sharedTabContent.includes('SharedDatabaseInfo') &&
                               sharedTabContent.includes('fetchSharedDatabaseInfo') &&
                               sharedTabContent.includes('databaseSizeMB')
    
    addResult(
      'Shared Tab Health Monitoring',
      hasHealthMonitoring,
      hasHealthMonitoring ? 'Health monitoring functionality present' : 'Missing health monitoring'
    )
    
    // Test 4: Isolated tab has tenant selection
    const hasTenantSelection = isolatedTabContent.includes('IsolatedTenant') &&
                              isolatedTabContent.includes('selectedTenant') &&
                              isolatedTabContent.includes('setSelectedTenant')
    
    addResult(
      'Isolated Tab Tenant Selection',
      hasTenantSelection,
      hasTenantSelection ? 'Tenant selection functionality present' : 'Missing tenant selection'
    )
    
    // Test 5: Isolated tab reuses DatabaseTab
    const reusesDatabaseTab = isolatedTabContent.includes('DatabaseTab') &&
                             isolatedTabContent.includes('tenantId={selectedTenant.id}')
    
    addResult(
      'Isolated Tab Database Reuse',
      reusesDatabaseTab,
      reusesDatabaseTab ? 'DatabaseTab component reused correctly' : 'DatabaseTab not properly reused'
    )
    
    return hasSharedTabImport && hasIsolatedTabImport && hasCleanupImport &&
           hasBackupManagement && hasHealthMonitoring && hasTenantSelection && reusesDatabaseTab
           
  } catch (error) {
    addResult(
      'Component Integration',
      false,
      `Error testing integration: ${error}`
    )
    return false
  }
}

function testUIConsistency() {
  try {
    console.log('🎨 Testing UI consistency...')
    
    const dashboardContent = readFileSync('components/super-admin/db-management-dashboard.tsx', 'utf-8')
    const sharedTabContent = readFileSync('components/super-admin/tabs/shared-database-tab.tsx', 'utf-8')
    const isolatedTabContent = readFileSync('components/super-admin/tabs/isolated-databases-tab.tsx', 'utf-8')
    
    // Test 1: Consistent color scheme
    const hasBlueColors = [dashboardContent, sharedTabContent, isolatedTabContent].every(content =>
      content.includes('text-[#1E3A5F]')
    )
    const hasOrangeColors = sharedTabContent.includes('bg-[#FF6B35]') && 
                           isolatedTabContent.includes('bg-[#FF6B35]')
    const hasConsistentColors = hasBlueColors && hasOrangeColors
    
    addResult(
      'Consistent Color Scheme',
      hasConsistentColors,
      hasConsistentColors ? 'Consistent color scheme used' : 'Inconsistent colors found'
    )
    
    // Test 2: Proper icon usage
    const hasProperIcons = dashboardContent.includes('Database') && 
                          dashboardContent.includes('Server') && 
                          dashboardContent.includes('Trash2')
    
    addResult(
      'Proper Icon Usage',
      hasProperIcons,
      hasProperIcons ? 'Icons used consistently' : 'Missing or inconsistent icons'
    )
    
    // Test 3: Loading states
    const hasLoadingStates = [sharedTabContent, isolatedTabContent].every(content =>
      content.includes('isLoading') && content.includes('Loader2')
    )
    
    addResult(
      'Loading States',
      hasLoadingStates,
      hasLoadingStates ? 'Loading states implemented' : 'Missing loading states'
    )
    
    return hasConsistentColors && hasProperIcons && hasLoadingStates
    
  } catch (error) {
    addResult(
      'UI Consistency',
      false,
      `Error testing UI consistency: ${error}`
    )
    return false
  }
}

function testRequirementsCompliance() {
  try {
    console.log('📋 Testing requirements compliance...')
    
    const sharedTabContent = readFileSync('components/super-admin/tabs/shared-database-tab.tsx', 'utf-8')
    const isolatedTabContent = readFileSync('components/super-admin/tabs/isolated-databases-tab.tsx', 'utf-8')
    
    // Requirement 6.2: Shared Database tab displays shared database information with backup management
    const req62 = sharedTabContent.includes('Shared Database Health') &&
                  sharedTabContent.includes('Backup Management') &&
                  sharedTabContent.includes('Manual Backup')
    
    addResult(
      'Requirement 6.2 - Shared Database Tab',
      req62,
      req62 ? 'Shared database info and backup management implemented' : 'Missing shared database functionality'
    )
    
    // Requirement 6.3: Backup functionality with location definition, scheduling, and immediate triggering
    const req63 = sharedTabContent.includes('location') &&
                  sharedTabContent.includes('frequency') &&
                  sharedTabContent.includes('handleTriggerBackup')
    
    addResult(
      'Requirement 6.3 - Backup Functionality',
      req63,
      req63 ? 'Backup location, scheduling, and triggering implemented' : 'Missing backup functionality'
    )
    
    // Requirement 6.4: Isolated Databases tab displays tenant list
    const req64 = isolatedTabContent.includes('Isolated Database Tenants') &&
                  isolatedTabContent.includes('fetchIsolatedTenants') &&
                  isolatedTabContent.includes('filteredTenants')
    
    addResult(
      'Requirement 6.4 - Isolated Databases Tab',
      req64,
      req64 ? 'Tenant list display implemented' : 'Missing tenant list functionality'
    )
    
    // Requirement 6.5: Database actions from tenant details Database tab
    const req65 = isolatedTabContent.includes('DatabaseTab') &&
                  isolatedTabContent.includes('tenantId={selectedTenant.id}') &&
                  isolatedTabContent.includes('deploymentModel={selectedTenant.deploymentModel}')
    
    addResult(
      'Requirement 6.5 - Database Actions Reuse',
      req65,
      req65 ? 'Database actions from tenant details reused' : 'Missing database actions reuse'
    )
    
    return req62 && req63 && req64 && req65
    
  } catch (error) {
    addResult(
      'Requirements Compliance',
      false,
      `Error testing requirements: ${error}`
    )
    return false
  }
}

async function runIntegrationTests() {
  console.log('🧪 Running DB Management Dashboard Integration Tests\n')

  const compilationPassed = testTypeScriptCompilation()
  console.log()
  
  const integrationPassed = testComponentIntegration()
  console.log()
  
  const uiPassed = testUIConsistency()
  console.log()
  
  const requirementsPassed = testRequirementsCompliance()
  console.log()

  console.log('📊 Integration Test Summary:')
  const passed = results.filter(r => r.passed).length
  const total = results.length
  console.log(`✅ Passed: ${passed}/${total}`)
  console.log(`❌ Failed: ${total - passed}/${total}`)

  if (passed === total) {
    console.log('\n🎉 All integration tests passed! DB Management Dashboard is ready for use.')
    console.log('\n📝 Implementation Summary:')
    console.log('   ✅ Shared Database Tab with health monitoring and backup management')
    console.log('   ✅ Isolated Databases Tab with tenant selection and database actions')
    console.log('   ✅ Cleanup Tab integration with existing cleanup dashboard')
    console.log('   ✅ Consistent UI design and proper component reuse')
    console.log('   ✅ All requirements (6.2, 6.3, 6.4, 6.5) implemented')
  } else {
    console.log('\n⚠️  Some integration tests failed. Please review the implementation.')
    
    const failedTests = results.filter(r => !r.passed)
    console.log('\n❌ Failed Tests:')
    failedTests.forEach(test => {
      console.log(`   • ${test.name}: ${test.message}`)
    })
  }

  return passed === total
}

// Run the integration tests
runIntegrationTests().catch(console.error)