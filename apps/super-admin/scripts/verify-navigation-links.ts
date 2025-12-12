/**
 * Verification script for navigation links in Tenant Hierarchy Detail Panel
 * 
 * This script verifies that all navigation links point to the correct routes
 * in the new super-admin-portal (not the old portal).
 */

import * as fs from 'fs'
import * as path from 'path'

function verifyNavigationLinks() {
  console.log("🔍 Verifying Navigation Links in Tenant Hierarchy Detail Panel...\n")

  const componentPath = path.join(
    __dirname,
    '..',
    'components',
    'super-admin',
    'tenant-hierarchy-detail-panel.tsx'
  )

  const content = fs.readFileSync(componentPath, 'utf-8')

  const issues: string[] = []
  const successes: string[] = []

  // Check for old portal links
  const oldPortalLinkPattern = /href=\{`\/super-admin\/tenants\/\$\{[^}]+\}`\}/g
  const oldPortalMatches = content.match(oldPortalLinkPattern)

  if (oldPortalMatches && oldPortalMatches.length > 0) {
    issues.push(`❌ Found ${oldPortalMatches.length} link(s) pointing to old portal (/super-admin/tenants/)`)
    oldPortalMatches.forEach(match => {
      issues.push(`   - ${match}`)
    })
  } else {
    successes.push("✅ No links pointing to old portal (/super-admin/tenants/)")
  }

  // Check for correct new portal links
  const newPortalLinkPattern = /href=\{`\/tenants\/\$\{[^}]+\}`\}/g
  const newPortalMatches = content.match(newPortalLinkPattern)

  if (newPortalMatches && newPortalMatches.length > 0) {
    successes.push(`✅ Found ${newPortalMatches.length} link(s) correctly pointing to new portal (/tenants/)`)
    newPortalMatches.forEach(match => {
      successes.push(`   - ${match}`)
    })
  } else {
    issues.push("⚠️  No links found pointing to new portal (/tenants/)")
  }

  // Check for "Full Details" button
  if (content.includes('Full Details')) {
    const fullDetailsContext = content.match(/Link href=\{`[^`]+`\}>\s*<Button[^>]*>\s*<ExternalLink[^>]*\/>\s*Full Details/s)
    if (fullDetailsContext) {
      if (fullDetailsContext[0].includes('/tenants/')) {
        successes.push("✅ 'Full Details' button links to correct route")
      } else {
        issues.push("❌ 'Full Details' button links to incorrect route")
      }
    }
  }

  // Check for parent tenant link
  if (content.includes('Parent Organization')) {
    const parentLinkContext = content.match(/Parent Organization.*?Link href=\{`[^`]+`\}/s)
    if (parentLinkContext) {
      if (parentLinkContext[0].includes('/tenants/')) {
        successes.push("✅ Parent tenant link points to correct route")
      } else {
        issues.push("❌ Parent tenant link points to incorrect route")
      }
    }
  }

  // Print results
  console.log("=" .repeat(60))
  console.log("📊 VERIFICATION RESULTS")
  console.log("=".repeat(60) + "\n")

  if (successes.length > 0) {
    console.log("✅ Successes:")
    successes.forEach(success => console.log(success))
    console.log()
  }

  if (issues.length > 0) {
    console.log("❌ Issues Found:")
    issues.forEach(issue => console.log(issue))
    console.log()
  }

  console.log("=".repeat(60))
  
  if (issues.length === 0) {
    console.log("✅ All navigation links are correct!")
    console.log("\n📝 Summary:")
    console.log("   - All links point to new portal routes (/tenants/)")
    console.log("   - No links pointing to old portal (/super-admin/tenants/)")
    console.log("   - 'Full Details' button navigates correctly")
    console.log("   - Parent tenant link navigates correctly")
    return true
  } else {
    console.log(`❌ Found ${issues.length} issue(s) that need to be fixed`)
    return false
  }
}

const success = verifyNavigationLinks()
process.exit(success ? 0 : 1)
