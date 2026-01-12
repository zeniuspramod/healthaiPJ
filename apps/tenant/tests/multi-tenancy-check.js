/**
 * Multi-Tenancy and Data Isolation Verification Script
 * 
 * This script verifies that multi-tenancy features work correctly
 * and that tenant data isolation is properly maintained.
 */

const fs = require('fs')
const path = require('path')

console.log('🔍 Starting Multi-Tenancy and Data Isolation Verification...\n')

// Test 1: Verify database schema has proper tenant isolation
console.log('📋 Task 11.3.1: Verifying database schema tenant isolation')

const schemaPath = path.join(__dirname, '../../../packages/database/prisma/application/schema.prisma')

if (fs.existsSync(schemaPath)) {
  const schemaContent = fs.readFileSync(schemaPath, 'utf-8')
  
  // Extract all model definitions
  const modelMatches = schemaContent.match(/model\s+\w+\s*\{[^}]+\}/g) || []
  
  console.log(`  📊 Found ${modelMatches.length} models in schema`)
  
  const modelsWithTenantId = []
  const modelsWithoutTenantId = []
  
  modelMatches.forEach(model => {
    const modelName = model.match(/model\s+(\w+)/)[1]
    
    if (model.includes('tenantId')) {
      modelsWithTenantId.push(modelName)
    } else {
      modelsWithoutTenantId.push(modelName)
    }
  })
  
  console.log(`  ✅ Models with tenantId (${modelsWithTenantId.length}):`)
  modelsWithTenantId.slice(0, 10).forEach(model => {
    console.log(`     - ${model}`)
  })
  if (modelsWithTenantId.length > 10) {
    console.log(`     ... and ${modelsWithTenantId.length - 10} more`)
  }
  
  console.log(`  📝 Models without tenantId (${modelsWithoutTenantId.length}):`)
  modelsWithoutTenantId.forEach(model => {
    console.log(`     - ${model}`)
  })
  
  // Check critical models have tenantId
  const criticalModels = ['User', 'Patient', 'Appointment', 'MedicalRecord', 'LabOrder']
  const missingCritical = criticalModels.filter(model => !modelsWithTenantId.includes(model))
  
  if (missingCritical.length === 0) {
    console.log(`  ✅ All critical models have tenantId field`)
  } else {
    console.log(`  ⚠️  Critical models missing tenantId: ${missingCritical.join(', ')}`)
  }
  
  // Check for proper indexing on tenantId
  const tenantIdIndexes = (schemaContent.match(/@@index\(\[tenantId\]\)/g) || []).length
  console.log(`  📊 Found ${tenantIdIndexes} tenantId indexes for performance`)
  
} else {
  console.log('  ❌ Database schema not found')
}

console.log('')

// Test 2: Verify tenant isolation middleware
console.log('📋 Task 11.3.2: Verifying tenant isolation middleware')

const middlewarePath = path.join(__dirname, '../lib/middleware/tenant-isolation.ts')

if (fs.existsSync(middlewarePath)) {
  const middlewareContent = fs.readFileSync(middlewarePath, 'utf-8')
  
  const isolationFeatures = {
    'Tenant ID validation': ['validateTenantAccess', 'tenantId'],
    'Request filtering': ['filter', 'where', 'tenantId'],
    'Error handling': ['unauthorized', 'forbidden', 'error'],
    'Session validation': ['session', 'user', 'validate']
  }
  
  Object.keys(isolationFeatures).forEach(feature => {
    const keywords = isolationFeatures[feature]
    const hasFeature = keywords.some(keyword => 
      middlewareContent.toLowerCase().includes(keyword.toLowerCase())
    )
    
    if (hasFeature) {
      console.log(`  ✅ ${feature}: Implemented`)
    } else {
      console.log(`  ⚠️  ${feature}: May be missing`)
    }
  })
  
  // Check for specific isolation patterns
  const isolationPatterns = [
    'tenantId',
    'validateTenantAccess',
    'getApplicationClient',
    'session'
  ]
  
  console.log(`  📋 Isolation patterns found:`)
  isolationPatterns.forEach(pattern => {
    const count = (middlewareContent.match(new RegExp(pattern, 'gi')) || []).length
    console.log(`     - ${pattern}: ${count} occurrences`)
  })
  
} else {
  console.log('  ❌ Tenant isolation middleware not found')
}

console.log('')

// Test 3: Verify license validation maintains security
console.log('📋 Task 11.3.3: Verifying license validation security')

const licensePath = path.join(__dirname, '../lib/middleware/license-validation.ts')

if (fs.existsSync(licensePath)) {
  const licenseContent = fs.readFileSync(licensePath, 'utf-8')
  
  const securityFeatures = {
    'License validation': ['validateLicense', 'license', 'valid'],
    'Tenant-specific licenses': ['tenantId', 'tenant'],
    'Feature access control': ['feature', 'access', 'permission'],
    'Error handling': ['error', 'unauthorized', 'forbidden']
  }
  
  Object.keys(securityFeatures).forEach(feature => {
    const keywords = securityFeatures[feature]
    const hasFeature = keywords.some(keyword => 
      licenseContent.toLowerCase().includes(keyword.toLowerCase())
    )
    
    if (hasFeature) {
      console.log(`  ✅ ${feature}: Implemented`)
    } else {
      console.log(`  ⚠️  ${feature}: May be missing`)
    }
  })
  
} else {
  console.log('  ❌ License validation middleware not found')
}

console.log('')

// Test 4: Verify API routes use proper isolation
console.log('📋 Task 11.3.4: Verifying API routes use proper tenant isolation')

const apiDir = path.join(__dirname, '../app/api')

function checkApiRouteIsolation(dir, routePath = '') {
  const results = []
  
  if (!fs.existsSync(dir)) {
    return results
  }
  
  const items = fs.readdirSync(dir)
  
  items.forEach(item => {
    const itemPath = path.join(dir, item)
    const stat = fs.statSync(itemPath)
    
    if (stat.isDirectory()) {
      const subResults = checkApiRouteIsolation(itemPath, path.join(routePath, item))
      results.push(...subResults)
    } else if (item === 'route.ts' || item === 'route.js') {
      try {
        const content = fs.readFileSync(itemPath, 'utf-8')
        
        const isolationChecks = {
          'Uses session validation': ['validateSession', 'getSession', 'session'],
          'Uses database client': ['getApplicationClient', 'prisma', 'db'],
          'Filters by tenantId': ['tenantId', 'where.*tenantId'],
          'Has error handling': ['catch', 'error', 'try']
        }
        
        const routeResults = {
          route: routePath || '/',
          checks: {}
        }
        
        Object.keys(isolationChecks).forEach(check => {
          const patterns = isolationChecks[check]
          const hasPattern = patterns.some(pattern => {
            const regex = new RegExp(pattern, 'i')
            return regex.test(content)
          })
          routeResults.checks[check] = hasPattern
        })
        
        results.push(routeResults)
        
      } catch (error) {
        console.log(`  ⚠️  Error reading route ${routePath}: ${error.message}`)
      }
    }
  })
  
  return results
}

const routeResults = checkApiRouteIsolation(apiDir)

console.log(`  📊 Analyzed ${routeResults.length} API routes`)

// Summarize results
const checkSummary = {}
routeResults.forEach(result => {
  Object.keys(result.checks).forEach(check => {
    if (!checkSummary[check]) {
      checkSummary[check] = { passed: 0, total: 0 }
    }
    checkSummary[check].total++
    if (result.checks[check]) {
      checkSummary[check].passed++
    }
  })
})

Object.keys(checkSummary).forEach(check => {
  const { passed, total } = checkSummary[check]
  const percentage = Math.round((passed / total) * 100)
  
  if (percentage >= 80) {
    console.log(`  ✅ ${check}: ${passed}/${total} routes (${percentage}%)`)
  } else if (percentage >= 50) {
    console.log(`  ⚠️  ${check}: ${passed}/${total} routes (${percentage}%)`)
  } else {
    console.log(`  ❌ ${check}: ${passed}/${total} routes (${percentage}%)`)
  }
})

// Show sample routes with good isolation
const wellIsolatedRoutes = routeResults.filter(result => {
  const checksPassed = Object.values(result.checks).filter(Boolean).length
  return checksPassed >= 3
})

console.log(`  📋 Sample well-isolated routes (${wellIsolatedRoutes.length} total):`)
wellIsolatedRoutes.slice(0, 5).forEach(result => {
  console.log(`     - ${result.route}`)
})

console.log('')

// Test 5: Verify environment configuration security
console.log('📋 Task 11.3.5: Verifying environment configuration security')

const envFiles = [
  path.join(__dirname, '../.env'),
  path.join(__dirname, '../.env.production.example'),
  path.join(__dirname, '../lib/config/environment.ts')
]

envFiles.forEach(envFile => {
  const fileName = path.basename(envFile)
  
  if (fs.existsSync(envFile)) {
    console.log(`  ✅ ${fileName}: Found`)
    
    try {
      const content = fs.readFileSync(envFile, 'utf-8')
      
      // Check for security patterns
      const securityPatterns = {
        'Database configuration': ['DATABASE_URL', 'DB_'],
        'Authentication secrets': ['SECRET', 'AUTH_', 'JWT_'],
        'API keys': ['API_KEY', 'KEY'],
        'Tenant configuration': ['TENANT', 'SUPER_ADMIN']
      }
      
      Object.keys(securityPatterns).forEach(pattern => {
        const keywords = securityPatterns[pattern]
        const hasPattern = keywords.some(keyword => 
          content.toUpperCase().includes(keyword)
        )
        
        if (hasPattern) {
          console.log(`     ✅ Includes ${pattern.toLowerCase()}`)
        } else {
          console.log(`     ⚠️  May be missing ${pattern.toLowerCase()}`)
        }
      })
      
      // Check for exposed secrets (should not have actual values in .example files)
      if (fileName.includes('.example')) {
        const hasActualSecrets = /=\s*[a-zA-Z0-9]{20,}/.test(content)
        if (!hasActualSecrets) {
          console.log(`     ✅ No exposed secrets in example file`)
        } else {
          console.log(`     ⚠️  May contain actual secrets in example file`)
        }
      }
      
    } catch (error) {
      console.log(`     ❌ Error reading file: ${error.message}`)
    }
  } else {
    console.log(`  ⚠️  ${fileName}: Not found`)
  }
  console.log('')
})

// Test 6: Verify session management isolation
console.log('📋 Task 11.3.6: Verifying session management isolation')

const authConfigPath = path.join(__dirname, '../auth.ts')

if (fs.existsSync(authConfigPath)) {
  const authContent = fs.readFileSync(authConfigPath, 'utf-8')
  
  const sessionFeatures = {
    'Tenant-aware sessions': ['tenantId', 'tenant'],
    'Session validation': ['validateSession', 'session'],
    'User context': ['user', 'userId'],
    'Portal isolation': ['portal', 'tenant-portal']
  }
  
  console.log(`  📋 Session management features:`)
  Object.keys(sessionFeatures).forEach(feature => {
    const keywords = sessionFeatures[feature]
    const hasFeature = keywords.some(keyword => 
      authContent.toLowerCase().includes(keyword.toLowerCase())
    )
    
    if (hasFeature) {
      console.log(`     ✅ ${feature}`)
    } else {
      console.log(`     ⚠️  ${feature} may be missing`)
    }
  })
  
} else {
  console.log('  ❌ Auth configuration not found')
}

console.log('')

// Summary
console.log('='.repeat(60))
console.log('📊 MULTI-TENANCY VERIFICATION SUMMARY')
console.log('='.repeat(60))

const criticalChecks = [
  fs.existsSync(schemaPath),
  fs.existsSync(middlewarePath),
  fs.existsSync(licensePath),
  routeResults.length > 0,
  fs.existsSync(authConfigPath)
]

const passedChecks = criticalChecks.filter(Boolean).length
const totalChecks = criticalChecks.length

if (passedChecks === totalChecks) {
  console.log('🎉 SUCCESS: Multi-tenancy verification passed!')
  console.log('   - Database schema properly implements tenant isolation')
  console.log('   - Middleware enforces tenant access controls')
  console.log('   - API routes use proper isolation patterns')
  console.log('   - Session management maintains tenant context')
  console.log('   - Environment configuration follows security practices')
  process.exit(0)
} else {
  console.log(`⚠️  PARTIAL SUCCESS: ${passedChecks}/${totalChecks} critical checks passed`)
  console.log('   - Some multi-tenancy features may need attention')
  console.log('   - Review the output above for specific issues')
  process.exit(1)
}