#!/usr/bin/env tsx

/**
 * Test script for Prisma CLI integration fixes
 * Tests Windows path handling, command escaping, and error parsing
 */

import { DatabaseIsolationService } from '../lib/services/database-isolation-service'
import path from 'path'

interface TestResult {
  name: string
  success: boolean
  message: string
}

class PrismaCliTestSuite {
  private results: TestResult[] = []

  private addResult(name: string, success: boolean, message: string) {
    this.results.push({ name, success, message })
    const status = success ? '✓' : '✗'
    console.log(`${status} ${name}: ${message}`)
  }

  /**
   * Test command line argument escaping for various scenarios
   */
  async testCommandLineEscaping(): Promise<void> {
    console.log('\n=== Testing Command Line Escaping ===')

    const testCases = [
      {
        name: 'Simple path without spaces',
        input: '/home/user/project/schema.prisma',
        platform: 'linux'
      },
      {
        name: 'Path with spaces on Linux',
        input: '/home/user/my project/schema.prisma',
        platform: 'linux'
      },
      {
        name: 'Windows path without spaces',
        input: 'C:\\Users\\user\\project\\schema.prisma',
        platform: 'win32'
      },
      {
        name: 'Windows path with spaces',
        input: 'C:\\Users\\user\\my project\\schema.prisma',
        platform: 'win32'
      },
      {
        name: 'Path with quotes',
        input: '/home/user/"quoted folder"/schema.prisma',
        platform: 'linux'
      },
      {
        name: 'Windows path with special characters',
        input: 'C:\\Users\\user\\project & test\\schema.prisma',
        platform: 'win32'
      }
    ]

    for (const testCase of testCases) {
      try {
        // Temporarily change platform for testing
        const originalPlatform = process.platform
        Object.defineProperty(process, 'platform', { 
          value: testCase.platform,
          configurable: true 
        })

        // Access the private method through type assertion
        const service = DatabaseIsolationService as any
        const escaped = service.escapeCommandLineArgumentEnhanced(testCase.input)

        // Restore original platform
        Object.defineProperty(process, 'platform', { 
          value: originalPlatform,
          configurable: true 
        })

        // Validate escaping based on platform
        let isValid = false
        if (testCase.platform === 'win32') {
          // On Windows, paths with spaces/special chars should be quoted
          if (testCase.input.match(/[\s"&<>|^]/)) {
            isValid = escaped.startsWith('"') && escaped.endsWith('"')
          } else {
            isValid = !escaped.includes('/')  // Should convert to backslashes
          }
        } else {
          // On Unix, special characters should be escaped
          if (testCase.input.match(/[\s"'\\$`|&;<>(){}[\]*?~]/)) {
            isValid = escaped.includes('\\')
          } else {
            isValid = escaped === testCase.input
          }
        }

        this.addResult(
          testCase.name,
          isValid,
          `${testCase.input} -> ${escaped}`
        )
      } catch (error) {
        this.addResult(
          testCase.name,
          false,
          `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      }
    }
  }

  /**
   * Test Prisma command building
   */
  async testPrismaCommandBuilding(): Promise<void> {
    console.log('\n=== Testing Prisma Command Building ===')

    try {
      const service = DatabaseIsolationService as any
      const testSchemaPath = '/path/to/schema.prisma'
      const command = service.buildPrismaCommand(testSchemaPath)

      const expectedParts = [
        'npx prisma db push',
        '--schema=/path/to/schema.prisma',
        '--skip-generate',
        '--accept-data-loss',
        '--force-reset'
      ]

      const hasAllParts = expectedParts.every(part => command.includes(part))

      this.addResult(
        'Prisma command building',
        hasAllParts,
        `Generated command: ${command}`
      )
    } catch (error) {
      this.addResult(
        'Prisma command building',
        false,
        `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Test Prisma output parsing
   */
  async testPrismaOutputParsing(): Promise<void> {
    console.log('\n=== Testing Prisma Output Parsing ===')

    const testCases = [
      {
        name: 'Clean output (no errors)',
        stderr: '',
        expectedErrors: 0,
        expectedHasErrors: false
      },
      {
        name: 'Update notification only',
        stderr: `Update available 5.0.0 -> 5.1.0
│  Run the following to update
│    npm i --save-dev prisma@latest
│    npm i @prisma/client@latest`,
        expectedErrors: 0,
        expectedHasErrors: false
      },
      {
        name: 'Warning message',
        stderr: 'Warning: This is just a warning message',
        expectedErrors: 0,
        expectedHasErrors: false
      },
      {
        name: 'Actual error',
        stderr: 'Error: Connection failed to database',
        expectedErrors: 1,
        expectedHasErrors: true
      },
      {
        name: 'Mixed output',
        stderr: `Update available 5.0.0 -> 5.1.0
Warning: Deprecated feature used
Error: Failed to connect
│  Run the following to update`,
        expectedErrors: 1,
        expectedHasErrors: true
      }
    ]

    for (const testCase of testCases) {
      try {
        const service = DatabaseIsolationService as any
        const result = service.parsePrismaOutput(testCase.stderr)

        const errorsMatch = result.actualErrors.length === testCase.expectedErrors
        const hasErrorsMatch = result.hasErrors === testCase.expectedHasErrors

        this.addResult(
          testCase.name,
          errorsMatch && hasErrorsMatch,
          `Errors: ${result.actualErrors.length}/${testCase.expectedErrors}, HasErrors: ${result.hasErrors}/${testCase.expectedHasErrors}`
        )
      } catch (error) {
        this.addResult(
          testCase.name,
          false,
          `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      }
    }
  }

  /**
   * Test path normalization and validation
   */
  async testPathHandling(): Promise<void> {
    console.log('\n=== Testing Path Handling ===')

    const testPaths = [
      '../tenant-portal/prisma/schema.prisma',
      './prisma/schema.prisma',
      '/absolute/path/to/schema.prisma',
      'C:\\Windows\\Path\\schema.prisma'
    ]

    for (const testPath of testPaths) {
      try {
        const normalized = path.resolve(testPath)
        const isAbsolute = path.isAbsolute(normalized)

        this.addResult(
          `Path normalization: ${testPath}`,
          isAbsolute,
          `${testPath} -> ${normalized}`
        )
      } catch (error) {
        this.addResult(
          `Path normalization: ${testPath}`,
          false,
          `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      }
    }
  }

  /**
   * Run all tests and display summary
   */
  async runAllTests(): Promise<void> {
    console.log('🧪 Starting Prisma CLI Integration Tests...\n')

    await this.testCommandLineEscaping()
    await this.testPrismaCommandBuilding()
    await this.testPrismaOutputParsing()
    await this.testPathHandling()

    // Display summary
    console.log('\n=== Test Summary ===')
    const passed = this.results.filter(r => r.success).length
    const total = this.results.length
    const failed = total - passed

    console.log(`Total tests: ${total}`)
    console.log(`Passed: ${passed}`)
    console.log(`Failed: ${failed}`)

    if (failed > 0) {
      console.log('\n❌ Failed tests:')
      this.results
        .filter(r => !r.success)
        .forEach(r => console.log(`  - ${r.name}: ${r.message}`))
    }

    console.log(`\n${failed === 0 ? '✅' : '❌'} Tests ${failed === 0 ? 'PASSED' : 'FAILED'}`)
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const testSuite = new PrismaCliTestSuite()
  testSuite.runAllTests().catch(error => {
    console.error('Test suite failed:', error)
    process.exit(1)
  })
}

export { PrismaCliTestSuite }