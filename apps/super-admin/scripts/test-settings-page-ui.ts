#!/usr/bin/env tsx

/**
 * Test script to verify the enhanced settings page UI implementation
 * Tests the tabbed interface and component integration
 */

import { execSync } from 'child_process'
import fs from 'fs'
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
  const exists = fs.existsSync(filePath)
  addResult(
    `File Existence - ${description}`,
    exists,
    exists ? 'File exists' : 'File not found'
  )
  return exists
}

function testComponentStructure(filePath: string, requiredElements: string[], description: string) {
  if (!fs.existsSync(filePath)) {
    addResult(`Component Structure - ${description}`, false, 'File not found')
    return false
  }

  const content = fs.readFileSync(filePath, 'utf-8')
  const missingElements = requiredElements.filter(element => !content.includes(element))
  
  const passed = missingElements.length === 0
  addResult(
    `Component Structure - ${description}`,
    passed,
    passed ? 'All required elements present' : `Missing: ${missingElements.join(', ')}`
  )
  return passed
}

function testImports(filePath: string, requiredImports: string[], description: string) {
  if (!fs.existsSync(filePath)) {
    addResult(`Imports - ${description}`, false, 'File not found')
    return false
  }

  const content = fs.readFileSync(filePath, 'utf-8')
  const missingImports = requiredImports.filter(imp => !content.includes(imp))
  
  const passed = missingImports.length === 0
  addResult(
    `Imports - ${description}`,
    passed,
    passed ? 'All required imports present' : `Missing: ${missingImports.join(', ')}`
  )
  return passed
}

async function runTests() {
  console.log('🧪 Testing Enhanced Settings Page UI Implementation\n')

  // Test 1: Check if all component files exist
  const componentFiles = [
    {
      path: 'app/settings/page.tsx',
      description: 'Main Settings Page'
    },
    {
      path: 'components/super-admin/tabs/super-administrators-tab.tsx',
      description: 'Super Administrators Tab'
    },
    {
      path: 'components/super-admin/tabs/password-management-tab.tsx',
      description: 'Password Management Tab'
    },
    {
      path: 'components/super-admin/tabs/email-configuration-tab.tsx',
      description: 'Email Configuration Tab'
    }
  ]

  componentFiles.forEach(({ path, description }) => {
    testFileExists(path, description)
  })

  // Test 2: Check main settings page structure
  testComponentStructure(
    'app/settings/page.tsx',
    [
      'Tabs',
      'TabsList',
      'TabsTrigger',
      'TabsContent',
      'SuperAdministratorsTab',
      'PasswordManagementTab',
      'EmailConfigurationTab',
      'handleTabChange',
      'super-admins',
      'password',
      'email',
      'api-keys'
    ],
    'Main Settings Page Tabbed Interface'
  )

  // Test 3: Check Super Administrators Tab structure
  testComponentStructure(
    'components/super-admin/tabs/super-administrators-tab.tsx',
    [
      'SuperAdministratorsTab',
      'Table',
      'Dialog',
      'Button',
      'UserPlus',
      'createDialogOpen',
      'handleCreateAdmin',
      'handleStatusToggle',
      'handleResetPassword',
      'passwordOption',
      'generate',
      'custom'
    ],
    'Super Administrators Tab Component'
  )

  // Test 4: Check Password Management Tab structure
  testComponentStructure(
    'components/super-admin/tabs/password-management-tab.tsx',
    [
      'PasswordManagementTab',
      'currentPassword',
      'newPassword',
      'confirmPassword',
      'passwordStrength',
      'validatePasswordStrength',
      'handlePasswordChange',
      'generateSecurePassword',
      'Progress',
      'CheckCircle',
      'XCircle'
    ],
    'Password Management Tab Component'
  )

  // Test 5: Check Email Configuration Tab structure
  testComponentStructure(
    'components/super-admin/tabs/email-configuration-tab.tsx',
    [
      'EmailConfigurationTab',
      'EmailConfig',
      'apiKey',
      'fromEmail',
      'fromName',
      'emailSendingEnabled',
      'handleSaveConfig',
      'handleTestConnection',
      'handleSendTestEmail',
      'connectionStatus',
      'Switch'
    ],
    'Email Configuration Tab Component'
  )

  // Test 6: Check required imports in main settings page
  testImports(
    'app/settings/page.tsx',
    [
      "import { Tabs, TabsContent, TabsList, TabsTrigger }",
      "import { SuperAdministratorsTab }",
      "import { PasswordManagementTab }",
      "import { EmailConfigurationTab }",
      "useRouter",
      "useSearchParams"
    ],
    'Main Settings Page Imports'
  )

  // Test 7: Check TypeScript compilation
  try {
    console.log('\n🔍 Testing TypeScript compilation...')
    execSync('npx tsc --noEmit --project tsconfig.json', {
      cwd: 'super-admin-portal',
      stdio: 'pipe'
    })
    addResult('TypeScript Compilation', true, 'No compilation errors')
  } catch (error) {
    addResult('TypeScript Compilation', false, 'Compilation errors found')
  }

  // Test 8: Check component exports
  const tabComponents = [
    'components/super-admin/tabs/super-administrators-tab.tsx',
    'components/super-admin/tabs/password-management-tab.tsx',
    'components/super-admin/tabs/email-configuration-tab.tsx'
  ]

  tabComponents.forEach(filePath => {
    const componentName = path.basename(filePath, '.tsx')
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join('')
    
    testComponentStructure(
      filePath,
      [`export function ${componentName}`],
      `${componentName} Export`
    )
  })

  // Summary
  console.log('\n📊 Test Summary')
  console.log('================')
  
  const passed = results.filter(r => r.passed).length
  const total = results.length
  const percentage = Math.round((passed / total) * 100)
  
  console.log(`✅ Passed: ${passed}/${total} (${percentage}%)`)
  console.log(`❌ Failed: ${total - passed}/${total}`)
  
  if (passed === total) {
    console.log('\n🎉 All tests passed! Enhanced Settings Page UI implementation is complete.')
  } else {
    console.log('\n⚠️  Some tests failed. Please review the implementation.')
    
    const failedTests = results.filter(r => !r.passed)
    console.log('\nFailed Tests:')
    failedTests.forEach(test => {
      console.log(`  - ${test.name}: ${test.message}`)
    })
  }

  return passed === total
}

// Run tests
runTests().catch(console.error)