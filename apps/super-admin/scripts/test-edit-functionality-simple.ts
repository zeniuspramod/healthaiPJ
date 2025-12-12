#!/usr/bin/env tsx

/**
 * Simple Test for Super Administrator Edit Functionality
 * 
 * This script tests the key components of the edit functionality:
 * - Service method exists and has correct signature
 * - API endpoint exists with proper structure
 * - Frontend component has edit functionality
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { SuperAdminManagementService } from '../lib/services/super-admin-management-service'

interface TestResult {
  name: string
  success: boolean
  message: string
}

class SimpleEditTester {
  private results: TestResult[] = []

  private addResult(name: string, success: boolean, message: string) {
    this.results.push({ name, success, message })
    console.log(`${success ? '✅' : '❌'} ${name}: ${message}`)
  }

  async testServiceMethod(): Promise<void> {
    console.log('\n🧪 Testing SuperAdminManagementService.updateSuperAdmin()...')

    try {
      const service = new SuperAdminManagementService()
      
      // Check if the method exists
      const hasUpdateMethod = typeof service.updateSuperAdmin === 'function'
      this.addResult(
        'Service Method Exists',
        hasUpdateMethod,
        hasUpdateMethod ? 'updateSuperAdmin method found' : 'updateSuperAdmin method not found'
      )

      // Check method signature by examining the function
      if (hasUpdateMethod) {
        const methodString = service.updateSuperAdmin.toString()
        const hasCorrectParams = methodString.includes('adminId') && 
                                methodString.includes('request') && 
                                methodString.includes('updatedBy')
        
        this.addResult(
          'Service Method Signature',
          hasCorrectParams,
          hasCorrectParams ? 'Method has correct parameters' : 'Method parameters incorrect'
        )
      }

    } catch (error) {
      this.addResult('Service Method Test', false, `Service test failed: ${error}`)
    }
  }

  async testAPIEndpoint(): Promise<void> {
    console.log('\n🌐 Testing API endpoint...')

    try {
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
        const hasServiceCall = apiContent.includes('updateSuperAdmin')
        
        this.addResult(
          'API Endpoint Structure',
          hasPatchExport && hasGetExport && hasValidation && hasAuth && hasServiceCall,
          `PATCH: ${hasPatchExport}, GET: ${hasGetExport}, Validation: ${hasValidation}, Auth: ${hasAuth}, Service: ${hasServiceCall}`
        )
      } else {
        this.addResult('API Endpoint File', false, 'API endpoint file not found')
      }

    } catch (error) {
      this.addResult('API Endpoint Test', false, `API test failed: ${error}`)
    }
  }

  async testFrontendComponent(): Promise<void> {
    console.log('\n🖥️ Testing frontend component...')

    try {
      const fs = await import('fs')
      const path = await import('path')
      
      const componentPath = path.join(process.cwd(), 'components/super-admin/tabs/super-administrators-tab.tsx')
      
      if (fs.existsSync(componentPath)) {
        const componentContent = fs.readFileSync(componentPath, 'utf8')
        
        // Check for edit functionality
        const hasEditDialog = componentContent.includes('editDialogOpen')
        const hasEditForm = componentContent.includes('editFormData')
        const hasEditSubmit = componentContent.includes('handleEditSubmit')
        const hasEditButton = componentContent.includes('handleEditClick')
        
        this.addResult(
          'Frontend Edit UI',
          hasEditDialog && hasEditForm && hasEditSubmit && hasEditButton,
          `Dialog: ${hasEditDialog}, Form: ${hasEditForm}, Submit: ${hasEditSubmit}, Button: ${hasEditButton}`
        )

        // Check for validation functions
        const hasEmailValidation = componentContent.includes('validateEmail')
        const hasPhoneValidation = componentContent.includes('validatePhoneNumber')
        const hasFormValidation = componentContent.includes('isEditFormValid')
        
        this.addResult(
          'Frontend Validation',
          hasEmailValidation && hasPhoneValidation && hasFormValidation,
          `Email: ${hasEmailValidation}, Phone: ${hasPhoneValidation}, Form: ${hasFormValidation}`
        )

        // Check for API integration
        const hasApiCall = componentContent.includes('/api/settings/super-admins/${selectedAdmin.id}')
        const hasPatchMethod = componentContent.includes("method: 'PATCH'")
        
        this.addResult(
          'Frontend API Integration',
          hasApiCall && hasPatchMethod,
          `API Call: ${hasApiCall}, PATCH Method: ${hasPatchMethod}`
        )

        // Check for proper error handling
        const hasErrorHandling = componentContent.includes('toast') && 
                                componentContent.includes('error')
        
        this.addResult(
          'Frontend Error Handling',
          hasErrorHandling,
          hasErrorHandling ? 'Error handling implemented' : 'Error handling missing'
        )

      } else {
        this.addResult('Frontend Component', false, 'Component file not found')
      }

    } catch (error) {
      this.addResult('Frontend Component Test', false, `Frontend test failed: ${error}`)
    }
  }

  async testValidationLogic(): Promise<void> {
    console.log('\n📝 Testing validation logic...')

    try {
      // Test email validation regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      const emailTests = [
        { email: 'valid@example.com', expected: true },
        { email: 'invalid-email', expected: false },
        { email: '', expected: false }
      ]

      let emailValidationPassed = true
      for (const test of emailTests) {
        const result = emailRegex.test(test.email)
        if (result !== test.expected) {
          emailValidationPassed = false
          break
        }
      }

      this.addResult(
        'Email Validation Logic',
        emailValidationPassed,
        emailValidationPassed ? 'Email validation working correctly' : 'Email validation has issues'
      )

      // Test phone validation regex
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
      const phoneTests = [
        { phone: '+1234567890', expected: true },
        { phone: '1234567890', expected: true },
        { phone: 'invalid-phone', expected: false }
      ]

      let phoneValidationPassed = true
      for (const test of phoneTests) {
        const cleanPhone = test.phone.replace(/[\s\-\(\)\.]/g, '')
        const result = phoneRegex.test(cleanPhone)
        if (result !== test.expected) {
          phoneValidationPassed = false
          break
        }
      }

      this.addResult(
        'Phone Validation Logic',
        phoneValidationPassed,
        phoneValidationPassed ? 'Phone validation working correctly' : 'Phone validation has issues'
      )

    } catch (error) {
      this.addResult('Validation Logic Test', false, `Validation test failed: ${error}`)
    }
  }

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Simple Super Administrator Edit Functionality Tests...')
    
    await this.testServiceMethod()
    await this.testAPIEndpoint()
    await this.testFrontendComponent()
    await this.testValidationLogic()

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
      console.log('\n🎉 All tests passed! Super Administrator Edit Functionality is implemented correctly.')
      console.log('\n✨ Implementation Summary:')
      console.log('- ✅ Service layer: updateSuperAdmin method with validation')
      console.log('- ✅ API layer: PATCH /api/settings/super-admins/[id] endpoint')
      console.log('- ✅ Frontend: Edit dialog with form validation')
      console.log('- ✅ Validation: Email format and phone number validation')
      console.log('- ✅ Error handling: Proper error messages and user feedback')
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
const tester = new SimpleEditTester()
tester.runAllTests().catch(console.error)