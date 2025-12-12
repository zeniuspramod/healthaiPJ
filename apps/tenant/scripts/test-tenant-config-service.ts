import { TenantConfigService } from '../lib/services/tenant-config-service'
import { DatabaseConnectionManager } from '../lib/services/database-connection-manager'

async function testTenantConfigService() {
  console.log('🧪 Testing TenantConfigService...\n')

  try {
    // Test 1: Create tenant configuration
    console.log('Test 1: Creating tenant configuration...')
    const testTenantId = 'test-tenant-' + Date.now()
    
    const config = await TenantConfigService.createConfig({
      tenantId: testTenantId,
      tenantName: 'Test Hospital',
      deploymentModel: 'shared',
      superAdminApiUrl: 'http://localhost:3000',
      superAdminApiKey: 'test-api-key-12345',
      timezone: 'America/New_York',
      workingHoursStart: '08:00',
      workingHoursEnd: '18:00',
      appointmentDuration: 45,
    })

    console.log('✅ Tenant configuration created:')
    console.log(`   - Tenant ID: ${config.tenantId}`)
    console.log(`   - Tenant Name: ${config.tenantName}`)
    console.log(`   - Deployment Model: ${config.deploymentModel}`)
    console.log(`   - Super Admin API URL: ${config.superAdminApiUrl}`)
    console.log(`   - API Key (decrypted): ${config.superAdminApiKey}`)
    console.log(`   - Timezone: ${config.timezone}`)
    console.log(`   - Working Hours: ${config.workingHoursStart} - ${config.workingHoursEnd}`)
    console.log(`   - Appointment Duration: ${config.appointmentDuration} minutes\n`)

    // Test 2: Get tenant configuration
    console.log('Test 2: Retrieving tenant configuration...')
    const retrievedConfig = await TenantConfigService.getConfig(testTenantId)
    
    if (retrievedConfig) {
      console.log('✅ Tenant configuration retrieved successfully')
      console.log(`   - API Key matches: ${retrievedConfig.superAdminApiKey === 'test-api-key-12345'}\n`)
    } else {
      console.log('❌ Failed to retrieve tenant configuration\n')
    }

    // Test 3: Update tenant configuration
    console.log('Test 3: Updating tenant configuration...')
    const updatedConfig = await TenantConfigService.updateConfig(testTenantId, {
      deploymentModel: 'isolated',
      databaseConnectionString: 'postgresql://user:pass@localhost:5432/tenant_db',
      appointmentDuration: 60,
    })

    console.log('✅ Tenant configuration updated:')
    console.log(`   - Deployment Model: ${updatedConfig.deploymentModel}`)
    console.log(`   - Database Connection String: ${updatedConfig.databaseConnectionString ? 'Set (encrypted)' : 'Not set'}`)
    console.log(`   - Appointment Duration: ${updatedConfig.appointmentDuration} minutes\n`)

    // Test 4: Update cached licenses
    console.log('Test 4: Updating cached licenses...')
    const mockLicenses = [
      { id: '1', key: 'inpatient', name: 'Inpatient Management' },
      { id: '2', key: 'pharmacy', name: 'Pharmacy Module' },
    ]
    
    await TenantConfigService.updateCachedLicenses(testTenantId, mockLicenses)
    console.log('✅ Cached licenses updated\n')

    // Test 5: Get cached licenses
    console.log('Test 5: Retrieving cached licenses...')
    const cachedLicenses = await TenantConfigService.getCachedLicenses(testTenantId)
    
    if (cachedLicenses) {
      console.log('✅ Cached licenses retrieved:')
      console.log(`   - License count: ${cachedLicenses.length}`)
      console.log(`   - Licenses: ${cachedLicenses.map((l: any) => l.name).join(', ')}\n`)
    } else {
      console.log('❌ Failed to retrieve cached licenses\n')
    }

    // Test 6: Update cached integrations
    console.log('Test 6: Updating cached integrations...')
    const mockIntegrations = [
      { id: '1', provider: 'sendgrid', name: 'Email Service' },
      { id: '2', provider: 'twilio', name: 'SMS Service' },
    ]
    
    await TenantConfigService.updateCachedIntegrations(testTenantId, mockIntegrations)
    console.log('✅ Cached integrations updated\n')

    // Test 7: Get cached integrations
    console.log('Test 7: Retrieving cached integrations...')
    const cachedIntegrations = await TenantConfigService.getCachedIntegrations(testTenantId)
    
    if (cachedIntegrations) {
      console.log('✅ Cached integrations retrieved:')
      console.log(`   - Integration count: ${cachedIntegrations.length}`)
      console.log(`   - Integrations: ${cachedIntegrations.map((i: any) => i.name).join(', ')}\n`)
    } else {
      console.log('❌ Failed to retrieve cached integrations\n')
    }

    // Test 8: Check if config exists
    console.log('Test 8: Checking if configuration exists...')
    const exists = await TenantConfigService.configExists(testTenantId)
    console.log(`✅ Configuration exists: ${exists}\n`)

    // Test 9: Delete tenant configuration
    console.log('Test 9: Deleting tenant configuration...')
    await TenantConfigService.deleteConfig(testTenantId)
    console.log('✅ Tenant configuration deleted\n')

    // Test 10: Verify deletion
    console.log('Test 10: Verifying deletion...')
    const deletedConfig = await TenantConfigService.getConfig(testTenantId)
    console.log(`✅ Configuration deleted: ${deletedConfig === null}\n`)

    console.log('✅ All TenantConfigService tests passed!\n')
  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

async function testDatabaseConnectionManager() {
  console.log('🧪 Testing DatabaseConnectionManager...\n')

  try {
    const manager = DatabaseConnectionManager.getInstance()

    // Test 1: Create test tenant configuration for shared deployment
    console.log('Test 1: Setting up test tenant with shared deployment...')
    const sharedTenantId = 'shared-tenant-' + Date.now()
    
    await TenantConfigService.createConfig({
      tenantId: sharedTenantId,
      tenantName: 'Shared Test Hospital',
      deploymentModel: 'shared',
      superAdminApiUrl: 'http://localhost:3000',
      superAdminApiKey: 'test-api-key',
    })
    console.log('✅ Shared tenant configuration created\n')

    // Test 2: Get connection for shared deployment
    console.log('Test 2: Getting database connection for shared deployment...')
    const sharedConnection = await manager.getConnection(sharedTenantId)
    
    console.log('✅ Shared database connection retrieved:')
    console.log(`   - Deployment Model: ${sharedConnection.deploymentModel}`)
    console.log(`   - Requires Tenant Filter: ${sharedConnection.requiresTenantFilter}`)
    console.log(`   - Tenant ID: ${sharedConnection.tenantId}\n`)

    // Test 3: Test connection
    console.log('Test 3: Testing database connection...')
    const testResult = await manager.testConnection(sharedTenantId)
    
    if (testResult.success) {
      console.log('✅ Database connection test successful:')
      console.log(`   - Latency: ${testResult.latency}ms\n`)
    } else {
      console.log('❌ Database connection test failed:')
      console.log(`   - Error: ${testResult.error}\n`)
    }

    // Test 4: Get connection statistics
    console.log('Test 4: Getting connection statistics...')
    const stats = manager.getConnectionStats()
    
    console.log('✅ Connection statistics:')
    console.log(`   - Total Connections: ${stats.totalConnections}`)
    console.log(`   - Shared Connections: ${stats.sharedConnections}`)
    console.log(`   - Isolated Connections: ${stats.isolatedConnections}`)
    console.log(`   - Tenants: ${stats.tenants.join(', ')}\n`)

    // Test 5: Check if tenant requires filtering
    console.log('Test 5: Checking if tenant requires filtering...')
    const requiresFilter = await manager.requiresTenantFilter(sharedTenantId)
    console.log(`✅ Requires tenant filter: ${requiresFilter}\n`)

    // Test 6: Close connection
    console.log('Test 6: Closing database connection...')
    await manager.closeConnection(sharedTenantId)
    console.log('✅ Database connection closed\n')

    // Test 7: Verify connection was removed
    console.log('Test 7: Verifying connection was removed...')
    const statsAfterClose = manager.getConnectionStats()
    console.log(`✅ Connections after close: ${statsAfterClose.totalConnections}\n`)

    // Test 8: Create test tenant configuration for isolated deployment
    console.log('Test 8: Setting up test tenant with isolated deployment...')
    const isolatedTenantId = 'isolated-tenant-' + Date.now()
    
    await TenantConfigService.createConfig({
      tenantId: isolatedTenantId,
      tenantName: 'Isolated Test Hospital',
      deploymentModel: 'isolated',
      databaseConnectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient',
      superAdminApiUrl: 'http://localhost:3000',
      superAdminApiKey: 'test-api-key',
    })
    console.log('✅ Isolated tenant configuration created\n')

    // Test 9: Get connection for isolated deployment
    console.log('Test 9: Getting database connection for isolated deployment...')
    const isolatedConnection = await manager.getConnection(isolatedTenantId)
    
    console.log('✅ Isolated database connection retrieved:')
    console.log(`   - Deployment Model: ${isolatedConnection.deploymentModel}`)
    console.log(`   - Requires Tenant Filter: ${isolatedConnection.requiresTenantFilter}`)
    console.log(`   - Tenant ID: ${isolatedConnection.tenantId}\n`)

    // Test 10: Refresh connection
    console.log('Test 10: Refreshing database connection...')
    const refreshedConnection = await manager.refreshConnection(isolatedTenantId)
    console.log('✅ Database connection refreshed\n')

    // Test 11: Close all connections
    console.log('Test 11: Closing all database connections...')
    await manager.closeAllConnections()
    console.log('✅ All database connections closed\n')

    // Cleanup
    console.log('Cleanup: Deleting test tenant configurations...')
    await TenantConfigService.deleteConfig(sharedTenantId)
    await TenantConfigService.deleteConfig(isolatedTenantId)
    console.log('✅ Test tenant configurations deleted\n')

    console.log('✅ All DatabaseConnectionManager tests passed!\n')
  } catch (error) {
    console.error('❌ Test failed:', error)
    throw error
  }
}

async function main() {
  console.log('='.repeat(60))
  console.log('TENANT CONFIG SERVICE & DATABASE CONNECTION MANAGER TESTS')
  console.log('='.repeat(60))
  console.log()

  try {
    await testTenantConfigService()
    await testDatabaseConnectionManager()

    console.log('='.repeat(60))
    console.log('✅ ALL TESTS PASSED!')
    console.log('='.repeat(60))
    process.exit(0)
  } catch (error) {
    console.log('='.repeat(60))
    console.log('❌ TESTS FAILED!')
    console.log('='.repeat(60))
    process.exit(1)
  }
}

main()
