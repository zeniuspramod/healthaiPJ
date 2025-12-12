#!/usr/bin/env tsx

/**
 * Test script for Shared Database Tab implementation
 * Tests the basic functionality and component structure
 */

import { execSync } from 'child_process'
import { readFileSync, existsSync } from 'fs'
import path from 'path'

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

function testFileExists(filePath: string, description: string) {
  const fullPath = path.join(process.cwd(), filePath)
  const exists = existsSync(fullPath)
  addResult(
    `File Exists: ${description}`,
    exists,
    exists ? `Found at ${filePath}` : `Missing: ${filePath}`
  )
  return exists
}

function testComponentStructure(filePath: string, expectedExports: string[]) {
  try {
    const content = readFileSync(filePath, 'utf-8')
    let allFound = true
    const missing: string[] = []
    
    for (const exportName of expectedExports) {
      if (!content.includes(exportName)) {
        allFound = false
        missing.push(exportName)
      }
    }
    
    addResult(
      `Component Structure: ${path.basename(filePath)}`,
      allFound,
      allFound ? 'All expected exports found' : `Missing: ${missing.join(', ')}`
    )
    return allFound
  } catch (error) {
    addResult(
      `Component Structure: ${path.basename(filePath)}`,
      false,
      `Error reading file: ${error}`
    )
    return false
  }
}

function testImportStructure(filePath: string, expectedImports: string[]) {
  try {
    const content = readFileSync(filePath, 'utf-8')
    let allFound = true
    const missing: string[] = []
    
    for (const importName of expectedImports) {
      if (!content.includes(importName)) {
        allFound = false
        missing.push(importName)
      }
    }
    
    addResult(
      `Import Structure: ${path.basename(filePath)}`,
      allFound,
      allFound ? 'All expected imports found' : `Missing: ${missing.join(', ')}`
    )
    return allFound
  } catch (error) {
    addResult(
      `Import Structure: ${path.basename(filePath)}`,
      false,
      `Error reading file: ${error}`
    )
    return false
  }
}

async function runTests() {
  console.log('🧪 Testing Shared Database Tab Implementation\n')

  // Test 1: Check if all required files exist
  console.log('📁 Testing File Structure...')
  testFileExists('app/db-management/page.tsx', 'DB Management Page')
  testFileExists('components/super-admin/db-management-dashboard.tsx', 'DB Management Dashboard')
  testFileExists('components/super-admin/tabs/shared-database-tab.tsx', 'Shared Database Tab')
  testFileExists('components/super-admin/tabs/isolated-databases-tab.tsx', 'Isolated Databases Tab')

  console.log('\n🔍 Testing Component Structure...')
  
  // Test 2: Check DB Management Dashboard structure
  testComponentStructure(
    'components/super-admin/db-management-dashboard.tsx',
    ['DBManagementDashboard', 'SharedDatabaseTab', 'IsolatedDatabasesTab', 'TenantCleanupDashboard']
  )

  // Test 3: Check Shared Database Tab structure
  testComponentStructure(
    'components/super-admin/tabs/shared-database-tab.tsx',
    ['SharedDatabaseTab', 'SharedDatabaseInfo', 'BackupSchedule']
  )

  // Test 4: Check Isolated Databases Tab structure
  testComponentStructure(
    'components/super-admin/tabs/isolated-databases-tab.tsx',
    ['IsolatedDatabasesTab', 'IsolatedTenant', 'DatabaseTab']
  )

  console.log('\n📦 Testing Import Structure...')
  
  // Test 5: Check imports in main dashboard
  testImportStructure(
    'components/super-admin/db-management-dashboard.tsx',
    ['Tabs', 'TabsContent', 'TabsList', 'TabsTrigger', 'Database', 'Server', 'Trash2']
  )

  // Test 6: Check imports in shared database tab
  testImportStructure(
    'components/super-admin/tabs/shared-database-tab.tsx',
    ['useState', 'useEffect', 'Card', 'Button', 'Input', 'Label', 'Select', 'Switch', 'useToast']
  )

  // Test 7: Check imports in isolated databases tab
  testImportStructure(
    'components/super-admin/tabs/isolated-databases-tab.tsx',
    ['useState', 'useEffect', 'DatabaseTab', 'Search', 'RefreshCw']
  )

  console.log('\n📊 Test Summary:')
  const passed = results.filter(r => r.passed).length
  const total = results.length
  console.log(`✅ Passed: ${passed}/${total}`)
  console.log(`❌ Failed: ${total - passed}/${total}`)

  if (passed === total) {
    console.log('\n🎉 All tests passed! Shared Database Tab implementation is complete.')
  } else {
    console.log('\n⚠️  Some tests failed. Please review the implementation.')
  }

  return passed === total
}

// Run the tests
runTests().catch(console.error)