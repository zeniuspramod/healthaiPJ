/**
 * Test script for Message Queue and Reminder Services
 * 
 * Usage: npx tsx scripts/test-messaging.ts
 */

import { MessageQueueService, ReminderService } from '@healthai/services'

async function testMessaging() {
    console.log('🧪 Testing Message Queue and Reminder Services\n')

    // Use a test tenant ID (replace with actual tenant ID from your database)
    const testTenantId = 'test_tenant_id'

    try {
        // Test 1: Queue a WhatsApp message
        console.log('📱 Test 1: Queueing WhatsApp message...')
        const whatsappMessage = await MessageQueueService.queueMessage(testTenantId, {
            recipientType: 'patient',
            recipientId: 'patient_123',
            phone: '+919876543210',
            channel: 'whatsapp',
            messageType: 'transactional',
            content: 'Hello! This is a test message from HealthAI.',
            priority: 8
        })
        console.log('✅ WhatsApp message queued:', whatsappMessage.id)
        console.log('')

        // Test 2: Queue an SMS message
        console.log('📧 Test 2: Queueing SMS message...')
        const smsMessage = await MessageQueueService.queueMessage(testTenantId, {
            recipientType: 'patient',
            recipientId: 'patient_123',
            phone: '+919876543210',
            channel: 'sms',
            messageType: 'reminder',
            content: 'Reminder: Your appointment is tomorrow at 10:00 AM',
            priority: 9
        })
        console.log('✅ SMS message queued:', smsMessage.id)
        console.log('')

        // Test 3: Queue an email
        console.log('📬 Test 3: Queueing email message...')
        const emailMessage = await MessageQueueService.queueMessage(testTenantId, {
            recipientType: 'patient',
            recipientId: 'patient_123',
            email: 'patient@example.com',
            channel: 'email',
            messageType: 'promotional',
            subject: 'Special Health Checkup Offer',
            content: '<h1>Get 20% off on our comprehensive health checkup package!</h1>',
            priority: 5
        })
        console.log('✅ Email message queued:', emailMessage.id)
        console.log('')

        // Test 4: Get queue statistics
        console.log('📊 Test 4: Getting queue statistics...')
        const stats = await MessageQueueService.getQueueStats(testTenantId)
        console.log('Queue Stats:', stats)
        console.log('')

        // Test 5: Process the queue
        console.log('⚙️  Test 5: Processing message queue...')
        const processResult = await MessageQueueService.processQueue(testTenantId, 10)
        console.log('✅ Processed:', processResult.processed, 'messages')
        console.log('Results:', processResult.results)
        console.log('')

        // Test 6: Schedule appointment reminder (requires actual appointment)
        console.log('⏰ Test 6: Scheduling appointment reminder...')
        console.log('⚠️  Skipping - requires actual appointment ID')
        console.log('   Use: await ReminderService.scheduleAppointmentReminder(tenantId, appointmentId, "24h")')
        console.log('')

        // Test 7: Get reminder statistics
        console.log('📈 Test 7: Getting reminder statistics...')
        const reminderStats = await ReminderService.getReminderStats(testTenantId)
        console.log('Reminder Stats:', reminderStats)
        console.log('')

        console.log('✨ All tests completed successfully!')
        console.log('')
        console.log('📝 Next Steps:')
        console.log('   1. Start background workers: npx tsx apps/diagnostic-center/scripts/start-workers.ts')
        console.log('   2. Create actual appointments to test reminder scheduling')
        console.log('   3. Monitor queue metrics in real-time')

    } catch (error) {
        console.error('❌ Test failed:', error)
        throw error
    }
}

// Run tests
testMessaging()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error)
        process.exit(1)
    })
