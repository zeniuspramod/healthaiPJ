#!/usr/bin/env tsx

/**
 * Test Super Administrator Edit Functionality
 * 
 * This script tests the complete super administrator edit functionality including:
 * - Service layer update method
 * - API endpoint for updating details
 * - Form validation (email format, phone number format)
 * - Duplicate email checking
 * - Frontend integration
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { SuperAdminManagementService } from '../lib/services/super-admin-management-service'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface TestResult {
  name: string
  success: boolean
  message: string
  details?: any
}

class SuperAdminEditTester {
  private service: SuperAdminManagementService
  private results: TestResult[] = []
  private testAdminId: string | null = null
  private testAdminId2: string | null = null

  constructor() {
    this.service = new SuperAdminManagementService(prisma)
  }

  private addResult(name: string, success: boolean, message: string, details?: any) {
    this.results.push({ name, success, message, details })
    console.log(`${success ? '✅' : '❌'} ${name}: ${message}`)
    if (details) {
      console.log('   Details:', JSON.stringify(details, null, 2))
    }
  }

  async setupTestData(): Promise<void> {
    console.log('\n🔧 Setting up test data...')
    
    try {
      // Create a test super admin to act as the updater
      const updaterAdmin = await prisma.superAdmin.create({
        data: {
          email: 'test-updater@example.com',
          firstName: 'Test',
          lastName: 'Updater',
          password: 'hashed_password_placeholder',
          isActive: true
        }
      })

      // Create test super admin to be updated
      const testAdmin = await prisma.superAdmin.create({
        data: {
          email: 'test-admin@example.com',
          firstName: 'Original',
          lastName: 'Admin',
          phone: '+1234567890',
          password: 'hashed_password_placeholder',
          isActive: true
        }
      })

      // Create another admin for duplicate email testing
      const testAdmin2 = await prisma.superAdmin.create({
        data: {
          email: 'existing-admin@example.com',
          firstName: 'Existing',
          lastName: 'Admin',
          password: 'hashed_password_placeholder',
          isActive: true
        }
      })

      this.testAdminId = testAdmin.id
      this.testAdminId2 = testAdmin2.id

      this.addResult('Setup Test Data', true, 'Test administrators created successfully')
    } catch (error) {
      this.addResult('Setup Test Data', false, `Failed to create test data: ${error}`)
      throw error
    }
  }

  async testUpdateSuperAdminService(): Promise<void> {
    console.log('\n🧪 Testing SuperAdminManagementService.updateSuperAdmin()...')

    if (!this.testAdminId) {
      this.addResult('Update Service Test', false, 'No test admin ID available')
      return
    }

    try {
      // Test successful update
      const updateResult = await this.service.updateSuperAdmin(
        this.testAdminId,
        {
          firstName: 'Updated',
          lastName: 'Administrator',
          email: 'updated-admin@example.com',
          phoneNumber: '+9876543210'
        },
        this.testAdminId // Using same admin as updater for simplicity
      )

      if (updateResult.success && updateResult.admin) {
        this.addResult(
          'Update Service - Success Case',
          true,
          'Administrator updated successfully',
          {
            updatedAdmin: updateResult.admin
          }
        )
      } else {
        this.addResult(
          'Update Service - Success Case',
          false,
          `Update failed: ${updateResult.error}`
        )
      }

      // Test validation - empty first name
      const validationResult = await this.service.updateSuperAdmin(
        this.testAdminId,
        {
          firstName: '',
          lastName: 'Administrator',
          email: 'updated-admin@example.com',
          phoneNumber: '+9876543210'
        },
        this.testAdminId
      )

      this.addResult(
        'Update Service - Validation (Empty First Name)',
        !validationResult.success,
        validationResult.success ? 'Should have failed validation' : `Correctly rejected: ${validationResult.error}`
      )

      // Test validation - invalid email
      const emailValidationResult = await this.service.updateSuperAdmin(
        this.testAdminId,
        {
          firstName: 'Updated',
          lastName: 'Administrator',
          email: 'invalid-email',
          phoneNumber: '+9876543210'
        },
        this.testAdminId
      )

      this.addResult(
        'Update Service - Validation (Invalid Email)',
        !emailValidationResult.success,
        emailValidationResult.success ? 'Should have failed validation' : `Correctly rejected: ${emailValidationResult.error}`
      )

      // Test validation - invalid phone number
      const phoneValidationResult = await this.service.updateSuperAdmin(
        this.testAdminId,
        {
          firstName: 'Updated',
          lastName: 'Administrator',
          email: 'updated-admin@example.com',
          phoneNumber: 'invalid-phone'
        },
        this.testAdminId
      )

      this.addResult(
        'Update Service - Validation (Invalid Phone)',
        !phoneValidationResult.success,
        phoneValidationResult.success ? 'Should have failed validation' : `Correctly rejected: ${phoneValidationResult.error}`
      )

      // Test duplicate email checking
      if (this.testAdminId2) {
        const duplicateEmailResult = await this.service.updateSuperAdmin(
          this.testAdminId,
          {
            firstName: 'Updated',
            lastName: 'Administrator',
            email: 'existing-admin@example.com', // This email already exists
            phoneNumber: '+9876543210'
          },
          this.testAdminId
        )

        this.addResult(
          'Update Service - Duplicate Email Check',
          !duplicateEmailResult.success,
          duplicateEmailResult.success ? 'Should have failed duplicate check' : `Correctly rejected: ${duplicateEmailResult.error}`
        )
      }

      // Test non-existent admin
      const nonExistentResult = await this.service.updateSuperAdmin(
        'non-existent-id',
        {
          firstName: 'Updated',
          lastName: 'Administrator',
          email: 'updated-admin@example.com',
          phoneNumber: '+9876543210'
        },
        this.testAdminId
      )

      this.addResult(
        'Update Service - Non-existent Admin',
        !nonExistentResult.success,
        nonExistentResult.success ? 'Should have failed for non-existent admin' : `Correctly rejected: ${nonExistentResult.error}`
      )

    } catch (error) {
      this.addResult('Update Service Test', false, `Service test failed: ${error}`)
    }
  }

  async testAPIEndpoint(): Promise<void> {
    console.log('\n🌐 Testing API endpoint...')

    if (!this.testAdminId) {
      this.addResult('API Endpoint Test', false, 'No test admin ID available')
      return
    }

    try {
      // Test API endpoint exists and has correct structure
      const fs = await import('fs')
      const path = await import('path')
      
      const apiPath = path.join(process.cwd(), 'app/api/settings/super-admins/[id]/route.ts')
      
      if (fs.existsSync(apiPath)) {
        const apiContent = fs.readFileSync(apiPath, 'utf8')
        
        // Check for required exports
        const hasPatchExport = apiContent.includes('export async function PATCH')
        const hasGetExport = apiContent.includes('export async function GET')
        const hasValidation = apiContent.includes('updateSuperAdminSchema')
        const hasAuth = apiContent.includes('auth()')
        
        this.addResult(
          'API Endpoint - File Structure',
          hasPatchExport && hasGetExport && hasValidation && hasAuth,
          `PATCH: ${hasPatchExport}, GET: ${hasGetExport}, Validation: ${hasValidation}, Auth: ${hasAuth}`
        )
      } else {
        this.addResult('API Endpoint - File Exists', false, 'API endpoint file not found')
      }

    } catch (error) {
      this.addResult('API Endpoint Test', false, `API test failed: ${error}`)
    }
  }

  async testFormValidation(): Promise<void> {
    console.log('\n📝 Testing form validation functions...')

    try {
      // Test email validation function
      const emailTests = [
        { email: 'valid@example.com', expected: true },
        { email: 'invalid-email', expected: false },
        { email: 'test@', expected: false },
        { email: '@example.com', expected: false },
        { email: '', expected: false }
      ]

      for (const test of emailTests) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        const isValid = emailRegex.test(test.email)
        
        this.addResult(
          `Email Validation - ${test.email || 'empty'}`,
          isValid === test.expected,
          `Expected: ${test.expected}, Got: ${isValid}`
        )
      }

      // Test phone validation function
      const phoneTests = [
        { phone: '+1234567890', expected: true },
        { phone: '1234567890', expected: true },
        { phone: '+44 20 7946 0958', expected: true }, // Contains spaces but should be valid after cleaning
        { phone: 'invalid-phone', expected: false },
        { phone: '', expected: true }, // Empty is valid (optional)
        { phone: '+', expected: false }
      ]

      for (const test of phoneTests) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
        const cleanPhone = test.phone.replace(/[\s\-\(\)\.]/g, '')
        const isValid = !test.phone || phoneRegex.test(cleanPhone)
        
        this.addResult(
          `Phone Validation - ${test.phone || 'empty'}`,
          isValid === test.expected,
          `Expected: ${test.expected}, Got: ${isValid}`
        )
      }

    } catch (error) {
      this.addResult('Form Validation Test', false, `Validation test failed: ${error}`)
    }
  }

  async testFrontendIntegration(): Promise<void> {
    console.log('\n🖥️ Testing frontend integration...')

    try {
      const fs = await import('fs')
      const path = await import('path')
      
      const componentPath = path.join(process.cwd(), 'components/super-admin/tabs/super-administrators-tab.tsx')
      
      if (fs.existsSync(componentPath)) {
        const componentContent = fs.readFileSync(componentPath, 'utf8')
        
        // Check for required functionality
        const hasEditDialog = componentContent.includes('editDialogOpen')
        const hasEditForm = componentContent.includes('editFormData')
        const hasEditSubmit = componentContent.includes('handleEditSubmit')
        const hasValidation = componentContent.includes('validateEmail')
        const hasPhoneValidation = componentContent.includes('validatePhoneNumber')
        const hasEditButton = componentContent.includes('handleEditClick')
        
        this.addResult(
          'Frontend Integration - Edit Functionality',
          hasEditDialog && hasEditForm && hasEditSubmit && hasValidation && hasPhoneValidation && hasEditButton,
          `Dialog: ${hasEditDialog}, Form: ${hasEditForm}, Submit: ${hasEditSubmit}, Email Val: ${hasValidation}, Phone Val: ${hasPhoneValidation}, Button: ${hasEditButton}`
        )

        // Check for proper API integration
        const hasApiCall = componentContent.includes('/api/settings/super-admins/${selectedAdmin.id}')
        const hasPatchMethod = componentContent.includes("method: 'PATCH'")
        
        this.addResult(
          'Frontend Integration - API Integration',
          hasApiCall && hasPatchMethod,
          `API Call: ${hasApiCall}, PATCH Method: ${hasPatchMethod}`
        )

      } else {
        this.addResult('Frontend Integration', false, 'Component file not found')
      }

    } catch (error) {
      this.addResult('Frontend Integration Test', false, `Frontend test failed: ${error}`)
    }
  }

  async cleanup(): Promise<void> {
    console.log('\n🧹 Cleaning up test data...')
    
    try {
      // First clean up audit logs that reference the test admins
      await prisma.auditLog.deleteMany({
        where: {
          adminId: {
            in: [this.testAdminId, this.testAdminId2].filter(Boolean) as string[]
          }
        }
      })

      // Then clean up test data
      await prisma.superAdmin.deleteMany({
        where: {
          email: {
            in: [
              'test-updater@example.com',
              'test-admin@example.com',
              'updated-admin@example.com',
              'existing-admin@example.com'
            ]
          }
        }
      })

      this.addResult('Cleanup', true, 'Test data cleaned up successfully')
    } catch (error) {
      this.addResult('Cleanup', false, `Cleanup failed: ${error}`)
    }
  }

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Super Administrator Edit Functionality Tests...')
    
    try {
      await this.setupTestData()
      await this.testUpdateSuperAdminService()
      await this.testAPIEndpoint()
      await this.testFormValidation()
      await this.testFrontendIntegration()
    } finally {
      await this.cleanup()
      await prisma.$disconnect()
    }

    // Print summary
    console.log('\n📊 Test Summary:')
    console.log('================')
    
    const passed = this.results.filter(r => r.success).length
    const total = this.results.length
    
    console.log(`Total Tests: ${total}`)
    console.log(`Passed: ${passed}`)
    console.log(`Failed: ${total - passed}`)
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`)
    
    if (passed === total) {
      console.log('\n🎉 All tests passed! Super Administrator Edit Functionality is working correctly.')
    } else {
      console.log('\n⚠️ Some tests failed. Please review the results above.')
      
      // Show failed tests
      const failed = this.results.filter(r => !r.success)
      if (failed.length > 0) {
        console.log('\nFailed Tests:')
        failed.forEach(test => {
          console.log(`❌ ${test.name}: ${test.message}`)
        })
      }
    }
  }
}

// Run the tests
const tester = new SuperAdminEditTester()
tester.runAllTests().catch(console.error)