#!/usr/bin/env tsx

/**
 * Configuration Validation Script
 * Validates the tenant portal environment configuration
 */

import { validateConfig, getConfig } from '../lib/config/environment'

async function main() {
  console.log('🔍 Validating Tenant Portal Configuration...\n')

  try {
    // Validate configuration
    const validation = validateConfig()
    
    if (validation.valid) {
      console.log('✅ Configuration validation passed!')
      
      // Display configuration summary
      const config = getConfig()
      console.log('\n📋 Configuration Summary:')
      console.log(`   Environment: ${config.build.nodeEnv}`)
      console.log(`   Database: ${config.database.applicationUrl.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`)
      console.log(`   Auth Gateway: ${config.auth.authGatewayUrl}`)
      console.log(`   Super Admin API: ${config.platform.superAdminApiUrl}`)
      console.log(`   App URL: ${config.platform.appUrl}`)
      console.log(`   Payment Provider: ${config.payment.provider}`)
      console.log(`   Currency: ${config.payment.currency}`)
      console.log(`   Jitsi Domain: ${config.healthcare.jitsiDomain}`)
      
      if (config.platform.tenantId) {
        console.log(`   Tenant ID: ${config.platform.tenantId}`)
      }
      if (config.platform.tenantName) {
        console.log(`   Tenant Name: ${config.platform.tenantName}`)
      }
      
      console.log('\n🔧 Redis Configuration:')
      console.log(`   Host: ${config.redis.host}`)
      console.log(`   Port: ${config.redis.port}`)
      console.log(`   TLS: ${config.redis.tls ? 'enabled' : 'disabled'}`)
      console.log(`   Password: ${config.redis.password ? 'configured' : 'not configured'}`)
      
      console.log('\n🌐 Portal URLs:')
      console.log(`   Tenant Portal: ${config.urls.tenant}`)
      console.log(`   Patient Portal: ${config.urls.patient}`)
      console.log(`   Diagnostic Portal: ${config.urls.diagnostic}`)
      console.log(`   Super Admin Portal: ${config.urls.superAdmin}`)
      
    } else {
      console.log('❌ Configuration validation failed!')
      console.log('\n🚨 Errors:')
      validation.errors.forEach(error => {
        console.log(`   - ${error}`)
      })
      
      console.log('\n💡 Tips:')
      console.log('   - Check your .env file in healthai-platform/apps/tenant/')
      console.log('   - Ensure all required environment variables are set')
      console.log('   - Use .env.production.example as a template for production')
      
      process.exit(1)
    }
    
  } catch (error) {
    console.error('💥 Configuration validation crashed:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}

export { main as validateConfiguration }
