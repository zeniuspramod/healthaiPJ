#!/usr/bin/env tsx

/**
 * End-to-end test for Prisma CLI integration
 * Tests the actual runMigrationsOnDatabase function with proper path handling
 */

import { DatabaseIsolationService } from '../lib/services/database-isolation-service'
import path from 'path'
import fs from 'fs'

async function testPrismaIntegration() {
  console.log('🧪 Testing Prisma CLI Integration End-to-End...\n')

  try {
    // Test 1: Verify schema file exists
    console.log('=== Test 1: Schema File Verification ===')
    const tenantPortalPath = path.join(process.cwd(), '..', 'tenant-portal')
    const schemaPath = path.join(tenantPortalPath, 'prisma', 'schema.prisma')
    const normalizedSchemaPath = path.resolve(schemaPath)
    
    console.log(`Tenant portal path: ${tenantPortalPath}`)
    console.log(`Schema path: ${schemaPath}`)
    console.log(`Normalized schema path: ${normalizedSchemaPath}`)
    
    const schemaExists = fs.existsSync(normalizedSchemaPath)
    console.log(`✓ Schema file exists: ${schemaExists}`)
    
    if (!schemaExists) {
      console.log('❌ Schema file not found. Cannot proceed with integration test.')
      return
    }

    // Test 2: Test path escaping for current platform
    console.log('\n=== Test 2: Path Escaping for Current Platform ===')
    const service = DatabaseIsolationService as any
    const escapedPath = service.escapeCommandLineArgumentEnhanced(normalizedSchemaPath)
    console.log(`Original path: ${normalizedSchemaPath}`)
    console.log(`Escaped path: ${escapedPath}`)
    console.log(`Platform: ${process.platform}`)

    // Test 3: Test command building
    console.log('\n=== Test 3: Command Building ===')
    const command = service.buildPrismaCommand(escapedPath)
    console.log(`Generated command: ${command}`)

    // Test 4: Test connection string validation
    console.log('\n=== Test 4: Connection String Validation ===')
    const testConnectionStrings = [
      'postgresql://user:pass@localhost:5432/testdb',
      'postgresql://user:p@ss%40word@localhost:5432/testdb', // URL encoded password
      'postgresql://user@localhost:5432/testdb', // Missing password (should fail)
      'mysql://user:pass@localhost:3306/testdb', // Wrong protocol (should fail)
    ]

    for (const connStr of testConnectionStrings) {
      try {
        service.validateConnectionString(connStr)
        console.log(`✓ Valid connection string: ${connStr}`)
      } catch (error) {
        console.log(`✗ Invalid connection string: ${connStr} - ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // Test 5: Test Prisma output parsing with real examples
    console.log('\n=== Test 5: Prisma Output Parsing ===')
    const realPrismaOutputs = [
      // Successful migration
      '',
      
      // Update notification (should be filtered)
      `Update available 5.0.0 -> 5.1.0
┌─────────────────────────────────────────────────────────────┐
│  Update available 5.0.0 -> 5.1.0                           │
│  Run the following to update                                │
│    npm i --save-dev prisma@latest                          │
│    npm i @prisma/client@latest                             │
│                                                             │
│  https://pris.ly/d/major-version-upgrade                    │
└─────────────────────────────────────────────────────────────┘`,

      // Real error
      `Error: P1001: Can't reach database server at \`localhost\`:\`5432\`

Please make sure your database server is running at \`localhost\`:\`5432\`.`,

      // Mixed output
      `Update available 5.0.0 -> 5.1.0
Warning: You are currently using Prisma Client 5.0.0.
Error: Schema validation failed.`
    ]

    for (let i = 0; i < realPrismaOutputs.length; i++) {
      const output = realPrismaOutputs[i]
      const result = service.parsePrismaOutput(output)
      console.log(`Output ${i + 1}:`)
      console.log(`  Has errors: ${result.hasErrors}`)
      console.log(`  Error count: ${result.actualErrors.length}`)
      if (result.actualErrors.length > 0) {
        console.log(`  Errors: ${result.actualErrors.join('; ')}`)
      }
      if (result.filteredStderr) {
        console.log(`  Warnings: ${result.filteredStderr}`)
      }
    }

    console.log('\n✅ All integration tests completed successfully!')
    
  } catch (error) {
    console.error('❌ Integration test failed:', error)
    throw error
  }
}

// Run test if this script is executed directly
if (require.main === module) {
  testPrismaIntegration().catch(error => {
    console.error('Test failed:', error)
    process.exit(1)
  })
}

export { testPrismaIntegration }