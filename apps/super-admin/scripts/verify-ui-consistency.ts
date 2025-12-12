/**
 * Verification script to check UI consistency between Specialties and Integrations tabs
 * 
 * This script verifies that both tabs use the same UI patterns:
 * - 2-column grid layout
 * - Green background for assigned items
 * - Orange toggle color
 * - Icon for each item
 * - Consistent spacing and styling
 */

import * as fs from 'fs'
import * as path from 'path'

function verifyUIConsistency() {
  console.log('🎨 Verifying UI Consistency Between Tabs\n')
  console.log('=' .repeat(60))

  const specialtiesPath = path.join(__dirname, '../components/super-admin/tabs/specialties-tab.tsx')
  const integrationsPath = path.join(__dirname, '../components/super-admin/tabs/integrations-tab.tsx')

  const specialtiesContent = fs.readFileSync(specialtiesPath, 'utf-8')
  const integrationsContent = fs.readFileSync(integrationsPath, 'utf-8')

  let passed = 0
  let failed = 0

  // Check 1: 2-column grid layout
  console.log('\n📋 Check 1: 2-Column Grid Layout')
  console.log('-'.repeat(60))
  const gridPattern = /grid grid-cols-1 md:grid-cols-2 gap-3/
  const specialtiesHasGrid = gridPattern.test(specialtiesContent)
  const integrationsHasGrid = gridPattern.test(integrationsContent)
  
  if (specialtiesHasGrid && integrationsHasGrid) {
    console.log('✅ Both tabs use 2-column grid layout')
    passed++
  } else {
    console.log('❌ Grid layout mismatch')
    console.log(`   Specialties: ${specialtiesHasGrid}`)
    console.log(`   Integrations: ${integrationsHasGrid}`)
    failed++
  }

  // Check 2: Green background for assigned items
  console.log('\n📋 Check 2: Green Background for Assigned Items')
  console.log('-'.repeat(60))
  const greenBgPattern = /bg-green-50 border-green-200/
  const specialtiesHasGreen = greenBgPattern.test(specialtiesContent)
  const integrationsHasGreen = greenBgPattern.test(integrationsContent)
  
  if (specialtiesHasGreen && integrationsHasGreen) {
    console.log('✅ Both tabs use green background for assigned items')
    passed++
  } else {
    console.log('❌ Green background mismatch')
    console.log(`   Specialties: ${specialtiesHasGreen}`)
    console.log(`   Integrations: ${integrationsHasGreen}`)
    failed++
  }

  // Check 3: Orange toggle color
  console.log('\n📋 Check 3: Orange Toggle Color')
  console.log('-'.repeat(60))
  const orangeTogglePattern = /data-\[state=checked\]:bg-\[#FF6B35\]/
  const specialtiesHasOrange = orangeTogglePattern.test(specialtiesContent)
  const integrationsHasOrange = orangeTogglePattern.test(integrationsContent)
  
  if (specialtiesHasOrange && integrationsHasOrange) {
    console.log('✅ Both tabs use orange toggle color')
    passed++
  } else {
    console.log('❌ Orange toggle color mismatch')
    console.log(`   Specialties: ${specialtiesHasOrange}`)
    console.log(`   Integrations: ${integrationsHasOrange}`)
    failed++
  }

  // Check 4: Icon usage
  console.log('\n📋 Check 4: Icon Usage')
  console.log('-'.repeat(60))
  const specialtiesIconPattern = /Stethoscope className="h-5 w-5 text-\[#FF6B35\] flex-shrink-0"/
  const integrationsIconPattern = /Plug className="h-5 w-5 text-\[#FF6B35\] flex-shrink-0"/
  const specialtiesHasIcon = specialtiesIconPattern.test(specialtiesContent)
  const integrationsHasIcon = integrationsIconPattern.test(integrationsContent)
  
  if (specialtiesHasIcon && integrationsHasIcon) {
    console.log('✅ Both tabs use icons with consistent styling')
    console.log('   Specialties: Stethoscope icon')
    console.log('   Integrations: Plug icon')
    passed++
  } else {
    console.log('❌ Icon usage mismatch')
    console.log(`   Specialties: ${specialtiesHasIcon}`)
    console.log(`   Integrations: ${integrationsHasIcon}`)
    failed++
  }

  // Check 5: Flex layout structure
  console.log('\n📋 Check 5: Flex Layout Structure')
  console.log('-'.repeat(60))
  const flexPattern = /flex items-center gap-3 flex-1 min-w-0/
  const specialtiesHasFlex = flexPattern.test(specialtiesContent)
  const integrationsHasFlex = flexPattern.test(integrationsContent)
  
  if (specialtiesHasFlex && integrationsHasFlex) {
    console.log('✅ Both tabs use consistent flex layout structure')
    passed++
  } else {
    console.log('❌ Flex layout structure mismatch')
    console.log(`   Specialties: ${specialtiesHasFlex}`)
    console.log(`   Integrations: ${integrationsHasFlex}`)
    failed++
  }

  // Check 6: Truncate text
  console.log('\n📋 Check 6: Text Truncation')
  console.log('-'.repeat(60))
  const truncatePattern = /truncate/
  const specialtiesHasTruncate = truncatePattern.test(specialtiesContent)
  const integrationsHasTruncate = truncatePattern.test(integrationsContent)
  
  if (specialtiesHasTruncate && integrationsHasTruncate) {
    console.log('✅ Both tabs use text truncation for long names')
    passed++
  } else {
    console.log('❌ Text truncation mismatch')
    console.log(`   Specialties: ${specialtiesHasTruncate}`)
    console.log(`   Integrations: ${integrationsHasTruncate}`)
    failed++
  }

  // Check 7: Loading state
  console.log('\n📋 Check 7: Loading State')
  console.log('-'.repeat(60))
  const loadingPattern = /Loader2 className="h-6 w-6 animate-spin text-\[#FF6B35\]"/
  const specialtiesHasLoading = loadingPattern.test(specialtiesContent)
  const integrationsHasLoading = loadingPattern.test(integrationsContent)
  
  if (specialtiesHasLoading && integrationsHasLoading) {
    console.log('✅ Both tabs use consistent loading state styling')
    passed++
  } else {
    console.log('❌ Loading state mismatch')
    console.log(`   Specialties: ${specialtiesHasLoading}`)
    console.log(`   Integrations: ${integrationsHasLoading}`)
    failed++
  }

  // Check 8: Toggle loading indicator
  console.log('\n📋 Check 8: Toggle Loading Indicator')
  console.log('-'.repeat(60))
  const toggleLoadingPattern = /Loader2 className="h-4 w-4 animate-spin text-\[#FF6B35\]"/
  const specialtiesHasToggleLoading = toggleLoadingPattern.test(specialtiesContent)
  const integrationsHasToggleLoading = toggleLoadingPattern.test(integrationsContent)
  
  if (specialtiesHasToggleLoading && integrationsHasToggleLoading) {
    console.log('✅ Both tabs use consistent toggle loading indicator')
    passed++
  } else {
    console.log('❌ Toggle loading indicator mismatch')
    console.log(`   Specialties: ${specialtiesHasToggleLoading}`)
    console.log(`   Integrations: ${integrationsHasToggleLoading}`)
    failed++
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 UI CONSISTENCY VERIFICATION SUMMARY')
  console.log('='.repeat(60))
  console.log(`✅ Checks Passed: ${passed}`)
  console.log(`❌ Checks Failed: ${failed}`)
  console.log(`📈 Consistency Score: ${((passed / (passed + failed)) * 100).toFixed(1)}%`)
  
  if (failed === 0) {
    console.log('\n🎉 Perfect! Both tabs have consistent UI styling.')
  } else {
    console.log('\n⚠️  Some inconsistencies found. Please review the checks above.')
  }

  return failed === 0
}

// Run the verification
const success = verifyUIConsistency()
console.log('\n✨ Verification completed')
process.exit(success ? 0 : 1)
