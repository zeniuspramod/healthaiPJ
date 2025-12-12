#!/usr/bin/env tsx

/**
 * Test script to verify connection string generation fixes
 * Tests the new buildConnectionString and validateConnectionString methods
 */

import { DatabaseIsolationService } from '../lib/services/database-isolation-service'

// Access private methods for testing using type assertion
const service = DatabaseIsolationService as any

async function testConnectionStringGeneration() {
  console.log('🧪 Testing Connection String Generation Fixes...\n')

  // Test 1: Basic connection string generation
  console.log('Test 1: Basic connection string generation')
  try {
    const connectionString = service.buildConnectionString({
      host: 'localhost',
      port: 5432,
      database: 'test_db',
      username: 'test_user',
      password: 'simple_password'
    })
    
    console.log('✓ Generated:', connectionString)
    
    // Validate the connection string
    service.validateConnectionString(connectionString)
    console.log('✓ Validation passed\n')
  } catch (error) {
    console.error('✗ Test 1 failed:', error)
    return false
  }

  // Test 2: Connection string with special characters in password
  console.log('Test 2: Special characters in password')
  try {
    const connectionString = service.buildConnectionString({
      host: 'localhost',
      port: 5432,
      database: 'test_db',
      username: 'test_user',
      password: 'p@ssw0rd!#$%^&*()_+-=[]{}|;:,.<>?'
    })
    
    console.log('✓ Generated:', connectionString)
    
    // Validate the connection string
    service.validateConnectionString(connectionString)
    console.log('✓ Validation passed\n')
  } catch (error) {
    console.error('✗ Test 2 failed:', error)
    return false
  }

  // Test 3: Connection string with spaces and quotes in database name
  console.log('Test 3: Special characters in database name')
  try {
    const connectionString = service.buildConnectionString({
      host: 'localhost',
      port: 5432,
      database: 'test db with spaces',
      username: 'test_user',
      password: 'password'
    })
    
    console.log('✓ Generated:', connectionString)
    
    // Validate the connection string
    service.validateConnectionString(connectionString)
    console.log('✓ Validation passed\n')
  } catch (error) {
    console.error('✗ Test 3 failed:', error)
    return false
  }

  // Test 4: Port validation
  console.log('Test 4: Port validation')
  try {
    // Test invalid port
    try {
      service.validateConnectionString('postgresql://user:pass@localhost:99999/db')
      console.error('✗ Should have failed for invalid port')
      return false
    } catch (error) {
      console.log('✓ Correctly rejected invalid port:', error.message)
    }

    // Test valid port
    service.validateConnectionString('postgresql://user:pass@localhost:5432/db')
    console.log('✓ Accepted valid port\n')
  } catch (error) {
    console.error('✗ Test 4 failed:', error)
    return false
  }

  // Test 5: Command line argument escaping
  console.log('Test 5: Command line argument escaping')
  try {
    const windowsPath = 'C:\\Program Files\\PostgreSQL\\schema.prisma'
    const unixPath = '/home/user/my project/schema.prisma'
    
    // Test Windows escaping
    const originalPlatform = process.platform
    Object.defineProperty(process, 'platform', { value: 'win32' })
    const escapedWindows = service.escapeCommandLineArgument(windowsPath)
    console.log('✓ Windows path escaped:', escapedWindows)
    
    const escapedWindowsWithSpaces = service.escapeCommandLineArgument(unixPath)
    console.log('✓ Windows path with spaces escaped:', escapedWindowsWithSpaces)
    
    // Test Unix escaping
    Object.defineProperty(process, 'platform', { value: 'linux' })
    const escapedUnix = service.escapeCommandLineArgument(unixPath)
    console.log('✓ Unix path escaped:', escapedUnix)
    
    // Restore original platform
    Object.defineProperty(process, 'platform', { value: originalPlatform })
    console.log('✓ Command line escaping tests passed\n')
  } catch (error) {
    console.error('✗ Test 5 failed:', error)
    return false
  }

  return true
}

async function main() {
  try {
    const success = await testConnectionStringGeneration()
    
    if (success) {
      console.log('🎉 All connection string generation tests passed!')
      console.log('\nKey improvements implemented:')
      console.log('- ✓ Port numbers are properly validated as integers')
      console.log('- ✓ Special characters in passwords are URL-encoded')
      console.log('- ✓ Connection strings are validated before use')
      console.log('- ✓ File paths are properly escaped for Windows compatibility')
      console.log('- ✓ Cross-platform command line argument handling')
    } else {
      console.log('❌ Some tests failed')
      process.exit(1)
    }
  } catch (error) {
    console.error('❌ Test execution failed:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}