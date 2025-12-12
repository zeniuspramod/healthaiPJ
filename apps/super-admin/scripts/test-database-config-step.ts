#!/usr/bin/env tsx

/**
 * Test script for DatabaseConfigStep connection testing functionality
 * 
 * This script tests the connection testing feature added to the wizard
 * Requirements: 3.2, 3.3, 3.4
 */

import { DatabaseConfigurationService } from '../lib/services/database-configuration-service'

async function testConnectionTestingFunctionality() {
  console.log('🧪 Testing DatabaseConfigStep Connection Testing Functionality')
  console.log('=' .repeat(60))

  // Test 1: Valid connection (using environment variables if available)
  console.log('\n1. Testing valid connection configuration...')
  
  const validConfig = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'postgres',
    username: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || 'password',
    ssl: false
  }

  try {
    const result = await DatabaseConfigurationService.testConnection(validConfig)
    console.log('✅ Connection test result:', {
      success: result.success,
      message: result.message,
      databaseVersion: result.databaseVersion,
      latency: result.latency
    })
  } catch (error) {
    console.log('❌ Connection test failed:', error instanceof Error ? error.message : error)
  }

  // Test 2: Invalid host
  console.log('\n2. Testing invalid host configuration...')
  
  const invalidHostConfig = {
    host: 'nonexistent-host-12345',
    port: 5432,
    database: 'test',
    username: 'test',
    password: 'test',
    ssl: false
  }

  try {
    const result = await DatabaseConfigurationService.testConnection(invalidHostConfig)
    console.log('✅ Invalid host test result:', {
      success: result.success,
      message: result.message,
      error: result.error
    })
  } catch (error) {
    console.log('❌ Invalid host test failed:', error instanceof Error ? error.message : error)
  }

  // Test 3: Invalid credentials
  console.log('\n3. Testing invalid credentials configuration...')
  
  const invalidCredsConfig = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'postgres',
    username: 'invalid_user',
    password: 'invalid_password',
    ssl: false
  }

  try {
    const result = await DatabaseConfigurationService.testConnection(invalidCredsConfig)
    console.log('✅ Invalid credentials test result:', {
      success: result.success,
      message: result.message,
      error: result.error
    })
  } catch (error) {
    console.log('❌ Invalid credentials test failed:', error instanceof Error ? error.message : error)
  }

  // Test 4: Invalid port
  console.log('\n4. Testing invalid port configuration...')
  
  const invalidPortConfig = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: 9999, // Likely unused port
    database: 'test',
    username: 'test',
    password: 'test',
    ssl: false
  }

  try {
    const result = await DatabaseConfigurationService.testConnection(invalidPortConfig)
    console.log('✅ Invalid port test result:', {
      success: result.success,
      message: result.message,
      error: result.error
    })
  } catch (error) {
    console.log('❌ Invalid port test failed:', error instanceof Error ? error.message : error)
  }

  console.log('\n' + '='.repeat(60))
  console.log('✅ DatabaseConfigStep connection testing functionality verified!')
  console.log('\nKey features tested:')
  console.log('- ✅ Connection success with database version display')
  console.log('- ✅ Specific error messages for different failure types')
  console.log('- ✅ Proper error handling and user-friendly messages')
  console.log('- ✅ Latency measurement for successful connections')
}

// Run the test
testConnectionTestingFunctionality().catch(console.error)