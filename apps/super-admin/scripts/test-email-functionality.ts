#!/usr/bin/env tsx

/**
 * Test script to verify email functionality for tenant administrator management
 * 
 * This script tests:
 * 1. Email configuration detection
 * 2. Welcome email sending
 * 3. Password reset email sending
 * 4. Email provider connectivity
 */

import { sendTenantAdminWelcomeEmail, sendTenantAdminPasswordResetEmail } from '../lib/services/tenant-notification-service'

async function testEmailFunctionality() {
  console.log('🧪 Testing Email Functionality for Super Admin Portal...\n')

  try {
    // Test 1: Check email configuration
    console.log('1️⃣ Testing Email Configuration...')
    
    const hasResend = !!(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL)
    const hasSendGrid = !!(process.env.SENDGRID_API_KEY && process.env.SENDGRID_FROM_EMAIL)
    
    console.log('   Email Provider Configuration:')
    console.log(`   - Resend: ${hasResend ? '✅ Configured' : '❌ Not configured'}`)
    if (hasResend) {
      console.log(`     * API Key: ${process.env.RESEND_API_KEY?.substring(0, 10)}...`)
      console.log(`     * From Email: ${process.env.RESEND_FROM_EMAIL}`)
      console.log(`     * From Name: ${process.env.RESEND_FROM_NAME || 'HealthAI Super Admin'}`)
    }
    
    console.log(`   - SendGrid: ${hasSendGrid ? '✅ Configured' : '❌ Not configured'}`)
    if (hasSendGrid) {
      console.log(`     * API Key: ${process.env.SENDGRID_API_KEY?.substring(0, 10)}...`)
      console.log(`     * From Email: ${process.env.SENDGRID_FROM_EMAIL}`)
      console.log(`     * From Name: ${process.env.SENDGRID_FROM_NAME || 'HealthAI Super Admin'}`)
    }
    
    if (!hasResend && !hasSendGrid) {
      console.log('   ⚠️ No email provider configured. Email functionality will be disabled.')
      console.log('')
      console.log('   📋 To configure email, add one of the following to your .env file:')
      console.log('')
      console.log('   For Resend:')
      console.log('   RESEND_API_KEY="your-resend-api-key"')
      console.log('   RESEND_FROM_EMAIL="noreply@yourdomain.com"')
      console.log('   RESEND_FROM_NAME="HealthAI Super Admin"')
      console.log('')
      console.log('   For SendGrid:')
      console.log('   SENDGRID_API_KEY="your-sendgrid-api-key"')
      console.log('   SENDGRID_FROM_EMAIL="noreply@yourdomain.com"')
      console.log('   SENDGRID_FROM_NAME="HealthAI Super Admin"')
      console.log('')
      return
    }
    
    console.log('')

    // Test 2: Test welcome email (dry run)
    console.log('2️⃣ Testing Welcome Email Template...')
    
    const testWelcomeResult = await sendTenantAdminWelcomeEmail(
      'test-tenant-id',
      'test@example.com',
      {
        email: 'test@example.com',
        password: 'TempPass123!',
        tenantName: 'Test Healthcare Clinic',
        loginUrl: 'http://localhost:3001'
      }
    )
    
    console.log(`   Welcome Email Test: ${testWelcomeResult.success ? '✅ Success' : '❌ Failed'}`)
    if (!testWelcomeResult.success) {
      console.log(`   Error: ${testWelcomeResult.error}`)
    }
    console.log('')

    // Test 3: Test password reset email (dry run)
    console.log('3️⃣ Testing Password Reset Email Template...')
    
    const testResetResult = await sendTenantAdminPasswordResetEmail(
      'test-tenant-id',
      'test@example.com',
      {
        adminName: 'John Doe',
        tenantName: 'Test Healthcare Clinic',
        temporaryPassword: 'NewTempPass456!',
        loginUrl: 'http://localhost:3001',
        passwordExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
      }
    )
    
    console.log(`   Password Reset Email Test: ${testResetResult.success ? '✅ Success' : '❌ Failed'}`)
    if (!testResetResult.success) {
      console.log(`   Error: ${testResetResult.error}`)
    }
    console.log('')

    // Test 4: Email provider connectivity (if configured)
    if (hasResend || hasSendGrid) {
      console.log('4️⃣ Testing Email Provider Connectivity...')
      
      try {
        if (hasResend) {
          const { createResendProvider } = await import('../lib/integrations/providers/resend')
          const resendProvider = createResendProvider({
            apiKey: process.env.RESEND_API_KEY!,
            fromEmail: process.env.RESEND_FROM_EMAIL!,
            fromName: process.env.RESEND_FROM_NAME || 'HealthAI Super Admin'
          })
          
          const resendTest = await resendProvider.testConnection()
          console.log(`   Resend Connectivity: ${resendTest.success ? '✅ Connected' : '❌ Failed'}`)
          console.log(`   Latency: ${resendTest.latency}ms`)
          if (!resendTest.success) {
            console.log(`   Error: ${resendTest.message}`)
          }
        }
        
        if (hasSendGrid) {
          const { createSendGridProvider } = await import('../lib/integrations/providers/sendgrid')
          const sendGridProvider = createSendGridProvider({
            apiKey: process.env.SENDGRID_API_KEY!,
            fromEmail: process.env.SENDGRID_FROM_EMAIL!,
            fromName: process.env.SENDGRID_FROM_NAME || 'HealthAI Super Admin',
            replyTo: process.env.SENDGRID_REPLY_TO
          })
          
          const sendGridTest = await sendGridProvider.testConnection()
          console.log(`   SendGrid Connectivity: ${sendGridTest.success ? '✅ Connected' : '❌ Failed'}`)
          console.log(`   Latency: ${sendGridTest.latency}ms`)
          if (!sendGridTest.success) {
            console.log(`   Error: ${sendGridTest.message}`)
          }
        }
      } catch (error) {
        console.log(`   ❌ Connectivity test failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
      console.log('')
    }

    console.log('🎉 Email functionality test completed!')
    console.log('')
    console.log('📋 Summary:')
    console.log(`   • Email Provider: ${hasResend ? 'Resend' : hasSendGrid ? 'SendGrid' : 'None'}`)
    console.log(`   • Welcome Email: ${testWelcomeResult.success ? 'Working' : 'Failed'}`)
    console.log(`   • Password Reset Email: ${testResetResult.success ? 'Working' : 'Failed'}`)
    console.log('')
    console.log('🔧 Next Steps:')
    console.log('   1. Configure your email provider in .env file')
    console.log('   2. Test administrator creation in the UI')
    console.log('   3. Test password reset functionality')
    console.log('   4. Verify emails are delivered to recipients')

  } catch (error) {
    console.error('❌ Test failed:', error)
    console.log('')
    console.log('🔍 Common issues to check:')
    console.log('   • Environment variables are properly set')
    console.log('   • Email provider API keys are valid')
    console.log('   • From email addresses are verified with provider')
    console.log('   • Network connectivity to email provider APIs')
  }
}

// Run the test
testEmailFunctionality().catch(console.error)