/**
 * Clear test/buggy lab orders from the queue
 * Use this to clean up orders created during testing/debugging
 */

import { getDiagnosticTenantContext } from "@healthai/database";

async function clearTestQueue() {
  const tenantId = process.env.TENANT_ID;

  if (!tenantId) {
    console.error("Error: TENANT_ID environment variable is required");
    console.log("Usage: TENANT_ID=your-tenant-id npm run clear-queue");
    process.exit(1);
  }

  try {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    console.log("🔍 Finding lab orders from today...");

    // Find all lab orders from today
    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: true,
      },
    });

    console.log(`\nFound ${orders.length} lab orders from today:\n`);

    orders.forEach((order, index) => {
      console.log(
        `${index + 1}. ${order.orderNumber} - ${order.patient.firstName} ${order.patient.lastName}`,
      );
      console.log(`   Status: ${order.status}`);
      console.log(`   Token: ${order.queueToken || "None"}`);
      console.log(`   Items: ${order.items.length}`);
      console.log(`   Created: ${order.createdAt.toLocaleString()}`);
      console.log("");
    });

    // Ask for confirmation
    console.log("⚠️  WARNING: This will DELETE all lab orders shown above!");
    console.log("This action cannot be undone.");
    console.log("\nTo proceed, run:");
    console.log(`TENANT_ID=${tenantId} CONFIRM=yes npm run clear-queue\n`);

    if (process.env.CONFIRM === "yes") {
      console.log("🗑️  Deleting lab orders...");

      // Delete in correct order (foreign key constraints)
      for (const order of orders) {
        // Delete lab order items
        await db.labOrderItem.deleteMany({
          where: { labOrderId: order.id },
        });

        // Delete samples
        await db.sample.deleteMany({
          where: { labOrderId: order.id },
        });

        // Delete results
        await db.labResult.deleteMany({
          where: { labOrderId: order.id },
        });

        // Delete the order
        await db.labOrder.delete({
          where: { id: order.id },
        });

        console.log(`✅ Deleted: ${order.orderNumber}`);
      }

      console.log(`\n✅ Successfully deleted ${orders.length} lab orders`);
    }
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

clearTestQueue();
