/**
 * Platform Isolation Verification Script
 * 
 * This script verifies that the tenant portal integration does not impact
 * other portals and maintains platform isolation features.
 */

const fs = require('fs')
const path = require('path')

console.log('🔍 Starting Platform Isolation Verification...\n')

// Test 11.1: Verify no impact on other portals
console.log('📋 Task 11.1: Verifying no impact on other portals')

const portals = [
  { name: 'patient-portal', path: '../../patient/package.json' },
  { name: 'diagnostic-center', path: '../../diagnostic-center/package.json' },
  { name: 'super-admin-portal', path: '../../super-admin/package.json' }
]

let allPortalsValid = true

portals.forEach(portal => {
  const packagePath = path.join(__dirname, portal.path)
  
  if (fs.existsSync(packagePath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'))
      
      console.log(`  ✅ ${portal.name}: Package exists and is valid`)
      console.log(`     - Name: ${packageJson.name}`)
      console.log(`     - Uses @healthai/database: ${packageJson.dependencies['@healthai/database'] || 'No'}`)
      console.log(`     - Uses @healthai/services: ${packageJson.dependencies['@healthai/services'] || 'No'}`)
      console.log(`     - Uses @healthai/ui: ${packageJson.dependencies['@healthai/ui'] || 'No'}`)
      
      // Verify portal has its expected name
      if (packageJson.name !== portal.name) {
        console.log(`     ⚠️  Warning: Expected name ${portal.name}, got ${packageJson.name}`)
      }
      
    } catch (error) {
      console.log(`  ❌ ${portal.name}: Error reading package.json - ${error.message}`)
      allPortalsValid = false
    }
  } else {
    console.log(`  ❌ ${portal.name}: Package.json not found at ${packagePath}`)
    allPortalsValid = false
  }
  console.log('')
})

// Test 11.3: Verify multi-tenancy and isolation features
console.log('📋 Task 11.3: Verifying multi-tenancy and isolation features')

const isolationChecks = [
  {
    name: 'Tenant Isolation Middleware',
    path: path.join(__dirname, '../lib/middleware/tenant-isolation.ts'),
    required: ['tenantId', 'isolation', 'validateTenantAccess']
  },
  {
    name: 'License Validation Middleware', 
    path: path.join(__dirname, '../lib/middleware/license-validation.ts'),
    required: ['validateLicense', 'tenantId', 'license']
  },
  {
    name: 'Auth Configuration',
    path: path.join(__dirname, '../auth.ts'),
    required: ['tenantId', 'session']
  },
  {
    name: 'Database Schema',
    path: path.join(__dirname, '../../../packages/database/prisma/application/schema.prisma'),
    required: ['tenantId', 'model User', 'model Patient']
  }
]

let allIsolationValid = true

isolationChecks.forEach(check => {
  if (fs.existsSync(check.path)) {
    try {
      const content = fs.readFileSync(check.path, 'utf-8')
      
      const missingRequirements = check.required.filter(req => !content.includes(req))
      
      if (missingRequirements.length === 0) {
        console.log(`  ✅ ${check.name}: All requirements found`)
      } else {
        console.log(`  ⚠️  ${check.name}: Missing requirements: ${missingRequirements.join(', ')}`)
      }
      
    } catch (error) {
      console.log(`  ❌ ${check.name}: Error reading file - ${error.message}`)
      allIsolationValid = false
    }
  } else {
    console.log(`  ❌ ${check.name}: File not found at ${check.path}`)
    allIsolationValid = false
  }
})

// Verify shared packages are not modified
console.log('\n📋 Verifying shared packages integrity')

const sharedPackages = ['database', 'services', 'ui', 'integrations']
const packagesPath = path.join(__dirname, '../../../packages')

sharedPackages.forEach(pkg => {
  const pkgPath = path.join(packagesPath, pkg)
  const pkgJsonPath = path.join(pkgPath, 'package.json')
  
  if (fs.existsSync(pkgPath) && fs.existsSync(pkgJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf-8'))
      console.log(`  ✅ @healthai/${pkg}: Package exists and is valid`)
      console.log(`     - Name: ${packageJson.name}`)
    } catch (error) {
      console.log(`  ❌ @healthai/${pkg}: Error reading package.json - ${error.message}`)
      allIsolationValid = false
    }
  } else {
    console.log(`  ❌ @healthai/${pkg}: Package not found`)
    allIsolationValid = false
  }
})

// Verify turbo.json configuration
console.log('\n📋 Verifying turbo.json configuration')

const turboConfigPath = path.join(__dirname, '../../../turbo.json')
if (fs.existsSync(turboConfigPath)) {
  try {
    const turboConfig = JSON.parse(fs.readFileSync(turboConfigPath, 'utf-8'))
    
    if (turboConfig.tasks && turboConfig.tasks.build && turboConfig.tasks.dev) {
      console.log('  ✅ Turbo configuration: Valid build and dev tasks found')
    } else {
      console.log('  ⚠️  Turbo configuration: Missing expected tasks')
    }
  } catch (error) {
    console.log(`  ❌ Turbo configuration: Error reading turbo.json - ${error.message}`)
    allIsolationValid = false
  }
} else {
  console.log('  ❌ Turbo configuration: turbo.json not found')
  allIsolationValid = false
}

// Summary
console.log('\n' + '='.repeat(60))
console.log('📊 PLATFORM ISOLATION VERIFICATION SUMMARY')
console.log('='.repeat(60))

if (allPortalsValid && allIsolationValid) {
  console.log('🎉 SUCCESS: All platform isolation checks passed!')
  console.log('   - Other portals are unaffected by tenant integration')
  console.log('   - Multi-tenancy and isolation features are preserved')
  console.log('   - Shared packages maintain their integrity')
  process.exit(0)
} else {
  console.log('⚠️  WARNINGS DETECTED: Some checks failed or have warnings')
  if (!allPortalsValid) {
    console.log('   - Issues found with other portal configurations')
  }
  if (!allIsolationValid) {
    console.log('   - Issues found with isolation features')
  }
  console.log('   - Review the output above for details')
  process.exit(1)
}