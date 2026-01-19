/**
 * Background Worker Initialization Script
 * Run this script to start processing messages and reminders
 * 
 * Usage: node scripts/start-workers.js
 */

import { setupRecurringJobs, getQueueMetrics } from '@healthai/services'
import { getManagementClient } from '@healthai/services'

async function startWorkers() {
    console.info('🚀 Starting background workers...')
    console.info('⏰ Time:', new Date().toISOString())

    try {
        // Get all active diagnostic center tenants
        const managementDb = getManagementClient()
        const tenants = await managementDb.tenant.findMany({
            where: {
                type: 'diagnostic_center',
                status: 'active'
            },
            select: {
                id: true,
                name: true
            }
        })

        console.info(`📋 Found ${tenants.length} active diagnostic centers`)

        if (tenants.length === 0) {
            console.warn('⚠️  No active diagnostic centers found. Exiting.')
            return
        }

        // Setup recurring jobs for all tenants
        const tenantIds = tenants.map(t => t.id)
        await setupRecurringJobs(tenantIds)

        console.info('✅ Background workers started successfully!')
        console.info('')
        console.info('📊 Queue Configuration:')
        console.info('   - Message processing: Every 1 minute')
        console.info('   - Reminder processing: Every 5 minutes')
        console.info('')
        console.info('🔍 Monitoring queue metrics...')

        // Display initial metrics
        const metrics = await getQueueMetrics()
        console.info('   Messages:', metrics.messages)
        console.info('   Reminders:', metrics.reminders)
        console.info('')
        console.info('✨ Workers are running. Press Ctrl+C to stop.')

        // Keep process alive
        setInterval(async () => {
            const currentMetrics = await getQueueMetrics()
            console.info(`[${new Date().toLocaleTimeString()}] Messages: ${currentMetrics.messages.waiting} waiting, ${currentMetrics.messages.active} active | Reminders: ${currentMetrics.reminders.waiting} waiting, ${currentMetrics.reminders.active} active`)
        }, 60000) // Log every minute

    } catch (error) {
        console.error('❌ Failed to start workers:', error)
        process.exit(1)
    }
}

// Start workers
startWorkers()
