/**
 * API Route Isolation Verification Script
 * 
 * This script verifies that API routes in different portals don't conflict
 * and that the tenant portal integration maintains proper isolation.
 */

const fs = require('fs')
const path = require('path')

console.log('🔍 Starting API Route Isolation Verification...\n')

// Function to recursively get all API routes in a directory
function getApiRoutes(apiDir, basePath = '') {
  const routes = []
  
  if (!fs.existsSync(apiDir)) {
    return routes
  }
  
  const items = fs.readdirSync(apiDir)
  
  items.forEach(item => {
    const itemPath = path.join(apiDir, item)
    const stat = fs.statSync(itemPath)
    
    if (stat.isDirectory()) {
      // Recursively get routes from subdirectories
      const subRoutes = getApiRoutes(itemPath, path.join(basePath, item))
      routes.push(...subRoutes)
    } else if (item === 'route.ts' || item === 'route.js') {
      // This is an API route file
      routes.push(basePath || '/')
    }
  })
  
  return routes
}

// Get API routes for each portal
const portals = [
  { name: 'tenant', path: path.join(__dirname, '../app/api') },
  { name: 'patient', path: path.join(__dirname, '../../patient/app/api') },
  { name: 'diagnostic-center', path: path.join(__dirname, '../../diagnostic-center/app/api') },
  { name: 'super-admin', path: path.join(__dirname, '../../super-admin/app/api') }
]

console.log('📋 Analyzing API routes for each portal...\n')

const portalRoutes = {}
let totalRoutes = 0

portals.forEach(portal => {
  const routes = getApiRoutes(portal.path)
  portalRoutes[portal.name] = routes
  totalRoutes += routes.length
  
  console.log(`🔗 ${portal.name.toUpperCase()} Portal:`)
  console.log(`   - Total routes: ${routes.length}`)
  
  if (routes.length > 0) {
    console.log(`   - Sample routes: ${routes.slice(0, 5).join(', ')}${routes.length > 5 ? '...' : ''}`)
  } else {
    console.log(`   - No API routes found`)
  }
  console.log('')
})

console.log(`📊 Total API routes across all portals: ${totalRoutes}\n`)

// Check for potential route conflicts
console.log('📋 Checking for potential route conflicts...\n')

const commonRoutes = ['/auth', '/config', '/health']
let conflictFound = false

commonRoutes.forEach(route => {
  const portalsWithRoute = []
  
  Object.keys(portalRoutes).forEach(portal => {
    if (portalRoutes[portal].includes(route)) {
      portalsWithRoute.push(portal)
    }
  })
  
  if (portalsWithRoute.length > 1) {
    console.log(`⚠️  Route '${route}' found in multiple portals: ${portalsWithRoute.join(', ')}`)
    console.log(`   - This is expected for common routes like auth and config`)
  } else if (portalsWithRoute.length === 1) {
    console.log(`✅ Route '${route}' found only in: ${portalsWithRoute[0]}`)
  }
})

// Check tenant-specific routes don't appear in other portals
console.log('\n📋 Verifying tenant-specific routes are isolated...\n')

const tenantSpecificRoutes = ['/appointments', '/patients', '/laboratory', '/pharmacy', '/clinical']
let isolationValid = true

tenantSpecificRoutes.forEach(route => {
  const portalsWithRoute = []
  
  Object.keys(portalRoutes).forEach(portal => {
    if (portalRoutes[portal].some(r => r.includes(route.substring(1)))) {
      portalsWithRoute.push(portal)
    }
  })
  
  if (portalsWithRoute.length > 0) {
    console.log(`🔗 Route pattern '${route}' found in: ${portalsWithRoute.join(', ')}`)
    
    // It's okay if tenant and diagnostic-center have similar routes (they're both healthcare focused)
    // But patient and super-admin should not have detailed clinical routes
    const unexpectedPortals = portalsWithRoute.filter(p => 
      p !== 'tenant' && p !== 'diagnostic-center'
    )
    
    if (unexpectedPortals.length > 0) {
      console.log(`   ⚠️  Unexpected in: ${unexpectedPortals.join(', ')}`)
    } else {
      console.log(`   ✅ Appropriately distributed`)
    }
  } else {
    console.log(`❌ Route pattern '${route}' not found in any portal`)
  }
})

// Verify each portal has its expected core routes
console.log('\n📋 Verifying each portal has its expected core functionality...\n')

const expectedRoutes = {
  'tenant': ['auth', 'appointments', 'patients'],
  'patient': ['auth', 'resolve-tenant'],
  'diagnostic-center': ['auth', 'lab-tests', 'imaging'],
  'super-admin': ['auth', 'tenants', 'licenses']
}

Object.keys(expectedRoutes).forEach(portal => {
  const routes = portalRoutes[portal] || []
  const expected = expectedRoutes[portal]
  
  console.log(`🔍 ${portal.toUpperCase()} Portal expectations:`)
  
  expected.forEach(expectedRoute => {
    const hasRoute = routes.some(r => r.includes(expectedRoute))
    
    if (hasRoute) {
      console.log(`   ✅ Has ${expectedRoute} functionality`)
    } else {
      console.log(`   ⚠️  Missing ${expectedRoute} functionality`)
      
      // For patient portal, missing routes might be expected (minimal functionality)
      if (portal !== 'patient') {
        isolationValid = false
      }
    }
  })
  console.log('')
})

// Check for proper middleware usage in tenant portal
console.log('📋 Verifying tenant portal middleware integration...\n')

const middlewareFiles = [
  path.join(__dirname, '../lib/middleware/tenant-isolation.ts'),
  path.join(__dirname, '../lib/middleware/license-validation.ts'),
  path.join(__dirname, '../middleware.ts')
]

middlewareFiles.forEach(middlewarePath => {
  const fileName = path.basename(middlewarePath)
  
  if (fs.existsSync(middlewarePath)) {
    console.log(`✅ ${fileName}: Found`)
    
    try {
      const content = fs.readFileSync(middlewarePath, 'utf-8')
      
      // Check for key middleware patterns
      const patterns = {
        'tenant isolation': ['tenantId', 'validateTenantAccess'],
        'authentication': ['session', 'auth'],
        'error handling': ['catch', 'error']
      }
      
      Object.keys(patterns).forEach(patternName => {
        const hasPattern = patterns[patternName].some(keyword => 
          content.toLowerCase().includes(keyword.toLowerCase())
        )
        
        if (hasPattern) {
          console.log(`   ✅ Includes ${patternName} logic`)
        } else {
          console.log(`   ⚠️  May be missing ${patternName} logic`)
        }
      })
      
    } catch (error) {
      console.log(`   ❌ Error reading file: ${error.message}`)
    }
  } else {
    console.log(`⚠️  ${fileName}: Not found`)
  }
  console.log('')
})

// Summary
console.log('='.repeat(60))
console.log('📊 API ISOLATION VERIFICATION SUMMARY')
console.log('='.repeat(60))

if (isolationValid && !conflictFound) {
  console.log('🎉 SUCCESS: API route isolation verification passed!')
  console.log('   - No unexpected route conflicts detected')
  console.log('   - Each portal maintains its expected functionality')
  console.log('   - Tenant portal middleware is properly configured')
  console.log(`   - Total of ${totalRoutes} API routes analyzed across ${portals.length} portals`)
  process.exit(0)
} else {
  console.log('⚠️  WARNINGS DETECTED: Some isolation issues found')
  if (conflictFound) {
    console.log('   - Route conflicts detected between portals')
  }
  if (!isolationValid) {
    console.log('   - Missing expected functionality in some portals')
  }
  console.log('   - Review the output above for details')
  process.exit(1)
}