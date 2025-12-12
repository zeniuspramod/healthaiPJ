#!/usr/bin/env tsx

/**
 * Script to verify that all button color fixes have been applied correctly
 * 
 * This script checks that primary action buttons are using the correct
 * bg-[#FF6B35] hover:bg-[#FF6B35]/90 styling instead of the old
 * bg-secondary or bg-[#1E3A5F] colors.
 */

import { execSync } from 'child_process'
import { readFileSync } from 'fs'
import { glob } from 'glob'

interface ButtonColorIssue {
  file: string
  line: number
  content: string
  issue: string
}

async function checkButtonColors() {
  console.log('🎨 Verifying Button Color Fixes...\n')
  
  const issues: ButtonColorIssue[] = []
  
  // Find all TypeScript React files in the super-admin components
  const files = await glob('super-admin-portal/components/super-admin/**/*.tsx')
  
  console.log(`📁 Checking ${files.length} component files...\n`)
  
  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf-8')
      const lines = content.split('\n')
      
      lines.forEach((line, index) => {
        const lineNumber = index + 1
        
        // Check for old button colors that should be updated
        if (line.includes('Button') && line.includes('className')) {
          // Check for old secondary color on primary buttons
          if (line.includes('bg-secondary') && 
              (line.includes('Create') || line.includes('Save') || line.includes('Submit') || 
               line.includes('Generate') || line.includes('Add') || line.includes('Done') ||
               line.includes('Confirm') || line.includes('Reset'))) {
            issues.push({
              file,
              line: lineNumber,
              content: line.trim(),
              issue: 'Primary button using bg-secondary instead of bg-[#FF6B35]'
            })
          }
          
          // Check for old blue color
          if (line.includes('bg-[#1E3A5F]')) {
            issues.push({
              file,
              line: lineNumber,
              content: line.trim(),
              issue: 'Button using old blue color bg-[#1E3A5F] instead of bg-[#FF6B35]'
            })
          }
          
          // Check for inconsistent hover states
          if (line.includes('bg-[#FF6B35]') && !line.includes('hover:bg-[#FF6B35]/90')) {
            issues.push({
              file,
              line: lineNumber,
              content: line.trim(),
              issue: 'Button missing consistent hover state hover:bg-[#FF6B35]/90'
            })
          }
        }
      })
    } catch (error) {
      console.error(`❌ Error reading file ${file}:`, error)
    }
  }
  
  // Report results
  if (issues.length === 0) {
    console.log('✅ All button colors are correctly applied!')
    console.log('🎯 Primary buttons are using bg-[#FF6B35] hover:bg-[#FF6B35]/90')
  } else {
    console.log(`⚠️  Found ${issues.length} button color issues:\n`)
    
    issues.forEach((issue, index) => {
      console.log(`${index + 1}. ${issue.file}:${issue.line}`)
      console.log(`   Issue: ${issue.issue}`)
      console.log(`   Code: ${issue.content}`)
      console.log('')
    })
  }
  
  // Check for correct usage examples
  console.log('\n📊 Button Color Usage Summary:')
  
  try {
    // Count correct primary button usage
    const correctPrimaryButtons = execSync(
      'grep -r "bg-\\[#FF6B35\\]" super-admin-portal/components/super-admin/ --include="*.tsx" | wc -l',
      { encoding: 'utf-8' }
    ).trim()
    
    // Count API Keys reference (should be the template)
    const apiKeysButtons = execSync(
      'grep -r "bg-\\[#FF6B35\\]" super-admin-portal/components/super-admin/super-admin-api-keys-section.tsx | wc -l',
      { encoding: 'utf-8' }
    ).trim()
    
    console.log(`✅ Found ${correctPrimaryButtons} buttons using correct primary color`)
    console.log(`📋 API Keys section (reference): ${apiKeysButtons} buttons`)
    
    // Check for remaining secondary buttons (should be minimal)
    const remainingSecondary = execSync(
      'grep -r "bg-secondary" super-admin-portal/components/super-admin/ --include="*.tsx" | wc -l',
      { encoding: 'utf-8' }
    ).trim()
    
    console.log(`📝 Remaining bg-secondary usage: ${remainingSecondary} (should be for non-primary buttons only)`)
    
  } catch (error) {
    console.log('📊 Could not generate usage statistics (grep not available)')
  }
  
  console.log('\n🎨 Color Scheme Summary:')
  console.log('✅ Primary buttons: bg-[#FF6B35] hover:bg-[#FF6B35]/90')
  console.log('✅ Secondary buttons: variant="outline" or variant="ghost"')
  console.log('✅ Destructive buttons: variant="destructive"')
  
  return issues.length === 0
}

async function main() {
  console.log('🚀 Button Color Fix Verification\n')
  
  const success = await checkButtonColors()
  
  if (success) {
    console.log('\n🎉 All button colors have been successfully updated!')
    console.log('🎯 The Super Admin Portal now has consistent button styling matching the API Keys tab.')
  } else {
    console.log('\n⚠️  Some button color issues were found and need to be addressed.')
  }
}

if (require.main === module) {
  main().catch(console.error)
}