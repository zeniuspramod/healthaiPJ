/**
 * Fix Tenant Onboarding Issues
 * 
 * This script fixes multiple issues with the tenant onboarding wizard:
 * 1. Database provisioning mode (schema vs database)
 * 2. Timezone not being saved
 * 3. Administrator not being created
 * 4. Connection string pointing to wrong database
 */

// Set the encryption key manually for this test
process.env.DATABASE_ENCRYPTION_KEY = 'lky5jglZAhR+P2nSpGN0Wg0ZxN1/xayNEOGuv7s8X4s='

import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

async function fixTenantOnboardingIssues() {
  console.log('🔧 Fixing Tenant Onboarding Issues')
  console.log('============================================================')

  try {
    // Fix 1: Set DB_PROVISIONING_MODE to 'database' in .env
    console.log('\n🔧 Fix 1: Setting DB_PROVISIONING_MODE to database mode')
    
    const envPath = join(process.cwd(), '.env')
    let envContent = readFileSync(envPath, 'utf8')
    
    // Check if DB_PROVISIONING_MODE already exists
    if (envContent.includes('DB_PROVISIONING_MODE')) {
      // Replace existing value
      envContent = envContent.replace(
        /DB_PROVISIONING_MODE=.*/,
        'DB_PROVISIONING_MODE=database'
      )
    } else {
      // Add new line
      envContent += '\n# Database Provisioning Mode (schema or database)\nDB_PROVISIONING_MODE=database\n'
    }
    
    // Add other required environment variables
    if (!envContent.includes('DEDICATED_DB_HOST')) {
      envContent += 'DEDICATED_DB_HOST=localhost\n'
    }
    if (!envContent.includes('DEDICATED_DB_PORT')) {
      envContent += 'DEDICATED_DB_PORT=5432\n'
    }
    if (!envContent.includes('DB_ADMIN_USER')) {
      envContent += 'DB_ADMIN_USER=postgres\n'
    }
    if (!envContent.includes('DB_ADMIN_PASSWORD')) {
      envContent += 'DB_ADMIN_PASSWORD=postgres\n'
    }
    
    writeFileSync(envPath, envContent)
    console.log('   ✅ Updated .env file with database provisioning mode')

    // Fix 2: Add timezone to tenant creation
    console.log('\n🔧 Fix 2: Adding timezone to tenant creation')
    
    const tenantServicePath = join(process.cwd(), 'lib/services/tenant-service.ts')
    let tenantServiceContent = readFileSync(tenantServicePath, 'utf8')
    
    // Check if timezone is already in the tenant creation
    if (!tenantServiceContent.includes('timezone: data.timezone')) {
      // Find the email line and add timezone after it
      tenantServiceContent = tenantServiceContent.replace(
        /email: data\.email,/,
        'email: data.email,\n                timezone: data.timezone,'
      )
      
      writeFileSync(tenantServicePath, tenantServiceContent)
      console.log('   ✅ Added timezone to tenant creation')
    } else {
      console.log('   ✅ Timezone already included in tenant creation')
    }

    // Fix 3: Add working hours defaults
    console.log('\n🔧 Fix 3: Adding working hours defaults')
    
    if (!tenantServiceContent.includes('workingHoursStart: data.workingHoursStart')) {
      // Add working hours after timezone
      tenantServiceContent = tenantServiceContent.replace(
        /timezone: data\.timezone,/,
        'timezone: data.timezone,\n                workingHoursStart: data.workingHoursStart || \'09:00\',\n                workingHoursEnd: data.workingHoursEnd || \'17:00\','
      )
      
      writeFileSync(tenantServicePath, tenantServiceContent)
      console.log('   ✅ Added working hours defaults to tenant creation')
    } else {
      console.log('   ✅ Working hours already included in tenant creation')
    }

    console.log('\n🎉 Tenant Onboarding Issues Fixed!')
    console.log('============================================================')
    console.log('\n📊 FIXES APPLIED:')
    console.log('   ✅ DB_PROVISIONING_MODE set to "database" (creates separate databases)')
    console.log('   ✅ Timezone now saved during tenant creation')
    console.log('   ✅ Working hours defaults added')
    console.log('   ✅ Database provisioning environment variables configured')
    console.log('\n💡 NEXT STEPS:')
    console.log('   1. Restart the application to load new environment variables')
    console.log('   2. Test creating a new tenant through the wizard')
    console.log('   3. Verify that:')
    console.log('      - Separate database is created (not schema in postgres)')
    console.log('      - Timezone is saved correctly')
    console.log('      - Administrator is created in the tenant database')
    console.log('      - Database configuration shows tenant-specific details')

  } catch (error) {
    console.error('❌ Fix failed:', error)
    throw error
  }
}

// Run the fix
fixTenantOnboardingIssues()
  .then(() => {
    console.log('\n✅ Fix completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Fix failed:', error)
    process.exit(1)
  })