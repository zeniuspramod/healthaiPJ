/**
 * Diagnostic Script: Check Imaging Workflow Status
 * 
 * This script checks the status of imaging orders to help diagnose
 * issues with the reporting tab clearing and verification queue.
 * 
 * Usage:
 *   node apps/diagnostic-center/scripts/check-imaging-workflow.js [ORDER_NUMBER]
 * 
 * Examples:
 *   node apps/diagnostic-center/scripts/check-imaging-workflow.js
 *   node apps/diagnostic-center/scripts/check-imaging-workflow.js IMG-1234567890-ABC123
 */

const { PrismaClient } = require('@healthai/database')

async function checkImagingWorkflow(orderNumber) {
  const prisma = new PrismaClient()

  try {
    console.log('\n='.repeat(80))
    console.log('IMAGING WORKFLOW DIAGNOSTIC REPORT')
    console.log('='.repeat(80))
    console.log(`Generated: ${new Date().toISOString()}`)
    console.log('='.repeat(80))

    // If order number provided, check specific order
    if (orderNumber) {
      console.log(`\n📋 Checking Order: ${orderNumber}`)
      console.log('-'.repeat(80))

      const order = await prisma.imagingOrder.findFirst({
        where: { orderNumber },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              mrn: true
            }
          },
          items: {
            select: {
              serviceName: true
            }
          }
        }
      })

      if (!order) {
        console.log(`❌ Order not found: ${orderNumber}`)
        return
      }

      console.log(`\n✅ Order Found`)
      console.log(`   ID: ${order.id}`)
      console.log(`   Patient: ${order.patient.firstName} ${order.patient.lastName} (${order.patient.mrn})`)
      console.log(`   Services: ${order.items.map(i => i.serviceName).join(', ')}`)
      console.log(`\n📊 Status Information:`)
      console.log(`   Current Status: ${order.status}`)
      console.log(`   Priority: ${order.priority}`)
      console.log(`\n⏱️  Timestamps:`)
      console.log(`   Created: ${order.createdAt}`)
      console.log(`   Imaging Started: ${order.imagingStartedAt || 'Not started'}`)
      console.log(`   Imaging Completed: ${order.imagingCompletedAt || 'Not completed'}`)
      console.log(`   Report Started: ${order.reportStartedAt || 'Not started'}`)
      console.log(`   Report Submitted: ${order.reportedAt || 'Not submitted'}`)
      console.log(`   Last Updated: ${order.updatedAt}`)
      console.log(`\n📝 Report Content:`)
      console.log(`   Has Findings: ${order.findings ? 'Yes' : 'No'}`)
      console.log(`   Has Impression: ${order.impression ? 'Yes' : 'No'}`)
      console.log(`   Image Count: ${order.imageUrls?.length || 0}`)

      // Check which tab it should appear in
      console.log(`\n🎯 Expected Tab Location:`)
      if (order.status === 'scheduled' || order.status === 'in_progress') {
        console.log(`   ✅ Should appear in: IMAGING TAB`)
        console.log(`   ❌ Should NOT appear in: REPORTING TAB`)
        console.log(`   ❌ Should NOT appear in: RESULTS TAB`)
      } else if (order.status === 'completed') {
        console.log(`   ❌ Should NOT appear in: IMAGING TAB`)
        console.log(`   ✅ Should appear in: REPORTING TAB`)
        console.log(`   ❌ Should NOT appear in: RESULTS TAB`)
      } else if (order.status === 'draft') {
        console.log(`   ❌ Should NOT appear in: IMAGING TAB`)
        console.log(`   ❌ Should NOT appear in: REPORTING TAB`)
        console.log(`   ✅ Should appear in: RESULTS → IMAGING RESULTS TAB`)
      } else if (order.status === 'verified' || order.status === 'released') {
        console.log(`   ❌ Should NOT appear in: IMAGING TAB`)
        console.log(`   ❌ Should NOT appear in: REPORTING TAB`)
        console.log(`   ✅ Should appear in: RESULTS → IMAGING RESULTS TAB (${order.status})`)
      }

      // Check history
      const history = await prisma.imagingOrderHistory.findMany({
        where: { orderId: order.id },
        orderBy: { createdAt: 'desc' }
      })

      if (history.length > 0) {
        console.log(`\n📜 Status History (${history.length} records):`)
        history.forEach((h, idx) => {
          console.log(`   ${idx + 1}. ${h.previousStatus} → ${h.status}`)
          console.log(`      Date: ${h.createdAt}`)
          console.log(`      Changed By: ${h.changedBy || 'System'}`)
          if (h.reason) {
            console.log(`      Reason: ${h.reason}`)
          }
        })
      }

    } else {
      // Show summary of all orders by status
      console.log(`\n📊 IMAGING ORDERS SUMMARY BY STATUS`)
      console.log('-'.repeat(80))

      const statusCounts = await prisma.imagingOrder.groupBy({
        by: ['status'],
        _count: true
      })

      console.log(`\nStatus Distribution:`)
      statusCounts.forEach(({ status, _count }) => {
        const emoji = status === 'scheduled' ? '📅' :
                     status === 'in_progress' ? '🔄' :
                     status === 'completed' ? '✅' :
                     status === 'draft' ? '📝' :
                     status === 'verified' ? '✔️' :
                     status === 'released' ? '🚀' : '❓'
        console.log(`   ${emoji} ${status.padEnd(15)}: ${_count}`)
      })

      // Show recent orders
      console.log(`\n📋 RECENT ORDERS (Last 10):`)
      console.log('-'.repeat(80))

      const recentOrders = await prisma.imagingOrder.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              mrn: true
            }
          }
        }
      })

      recentOrders.forEach((order, idx) => {
        console.log(`\n${idx + 1}. ${order.orderNumber}`)
        console.log(`   Patient: ${order.patient.firstName} ${order.patient.lastName} (${order.patient.mrn})`)
        console.log(`   Status: ${order.status}`)
        console.log(`   Created: ${order.createdAt}`)
        console.log(`   Report Submitted: ${order.reportedAt || 'Not submitted'}`)
      })

      // Show verification queue
      console.log(`\n\n🔍 VERIFICATION QUEUE (Draft Reports):`)
      console.log('-'.repeat(80))

      const draftOrders = await prisma.imagingOrder.findMany({
        where: { status: 'draft' },
        orderBy: { reportedAt: 'asc' },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              mrn: true
            }
          }
        }
      })

      if (draftOrders.length === 0) {
        console.log(`   ✅ No orders in verification queue`)
      } else {
        console.log(`   📝 ${draftOrders.length} order(s) awaiting verification:\n`)
        draftOrders.forEach((order, idx) => {
          console.log(`   ${idx + 1}. ${order.orderNumber}`)
          console.log(`      Patient: ${order.patient.firstName} ${order.patient.lastName}`)
          console.log(`      Submitted: ${order.reportedAt}`)
          console.log(`      Priority: ${order.priority}`)
        })
      }

      // Show reporting queue
      console.log(`\n\n📄 REPORTING QUEUE (Completed Imaging):`)
      console.log('-'.repeat(80))

      const completedOrders = await prisma.imagingOrder.findMany({
        where: { status: 'completed' },
        orderBy: { imagingCompletedAt: 'asc' },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              mrn: true
            }
          }
        }
      })

      if (completedOrders.length === 0) {
        console.log(`   ✅ No orders in reporting queue`)
      } else {
        console.log(`   📄 ${completedOrders.length} order(s) awaiting report:\n`)
        completedOrders.forEach((order, idx) => {
          console.log(`   ${idx + 1}. ${order.orderNumber}`)
          console.log(`      Patient: ${order.patient.firstName} ${order.patient.lastName}`)
          console.log(`      Completed: ${order.imagingCompletedAt}`)
          console.log(`      Priority: ${order.priority}`)
        })
      }
    }

    console.log('\n' + '='.repeat(80))
    console.log('END OF REPORT')
    console.log('='.repeat(80) + '\n')

  } catch (error) {
    console.error('\n❌ Error running diagnostic:', error)
    console.error(error.stack)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
const orderNumber = process.argv[2]
checkImagingWorkflow(orderNumber)
