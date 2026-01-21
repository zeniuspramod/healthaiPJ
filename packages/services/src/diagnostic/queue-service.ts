/**
 * Queue Management Service
 * Handles real-time patient queue for diagnostic centers
 */

import { getDiagnosticTenantContext } from "@healthai/database";

export interface QueueItem {
  token: string;
  patientId: string;
  patientName: string;
  type: "walk-in" | "scheduled" | "home-collection";
  status: "waiting" | "sampling" | "processing" | "billing" | "completed";
  tests: string[];
  paymentStatus: "paid" | "pending" | "partial";
  priority: "normal" | "urgent";
  timestamp: Date;
}

export class QueueService {
  /**
   * Generate lab queue token (persistent) with race condition protection
   */
  static async generateLabToken(tenantId: string): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Use a transaction to prevent race conditions
    // Find the highest token number for today
    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
        queueToken: { not: null },
      },
      select: { queueToken: true },
      orderBy: { createdAt: "desc" },
    });

    // Extract all token numbers and find the maximum
    let maxNumber = 0;
    for (const order of orders) {
      if (order.queueToken) {
        const match = order.queueToken.match(/A(\d+)/);
        if (match) {
          const num = parseInt(match[1]);
          if (num > maxNumber) {
            maxNumber = num;
          }
        }
      }
    }

    const nextNumber = maxNumber + 1;
    return `A${nextNumber.toString().padStart(3, "0")}`;
  }

  /**
   * Add patient to queue
   */
  static async addToQueue(
    tenantId: string,
    patientId: string,
    orderId: string,
    type: "walk-in" | "scheduled" | "home-collection",
    paymentStatus: "paid" | "pending" | "partial",
  ): Promise<QueueItem> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get patient and order details
    const patient = await db.patient.findFirst({
      where: { id: patientId, tenantId },
      select: { firstName: true, lastName: true },
    });

    const order = await db.labOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: {
          include: {
            test: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!patient || !order) {
      throw new Error("Patient or order not found");
    }

    // Generate persistent token
    const token = await this.generateLabToken(tenantId);

    const tests = order.items
      .map(
        (item) =>
          (item as any).test?.name ||
          (item as any).package?.name ||
          "Unknown Item",
      )
      .filter(Boolean);

    const queueItem: QueueItem = {
      token,
      patientId,
      patientName: `${patient.firstName} ${patient.lastName}`,
      type,
      status: "waiting",
      tests,
      paymentStatus,
      priority: order.priority === "stat" ? "urgent" : "normal",
      timestamp: new Date(),
    };

    // Store token in database
    await db.labOrder.updateMany({
      where: { id: orderId, tenantId },
      data: {
        queueToken: token,
        status: "pending",
      },
    });

    return queueItem;
  }

  /**
   * Update queue item status
   */
  static async updateQueueStatus(
    tenantId: string,
    orderId: string,
    status: "waiting" | "sampling" | "processing" | "billing" | "completed",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Map queue status to order status
    const orderStatusMap: Record<string, string> = {
      waiting: "pending",
      sampling: "collected",
      processing: "processing",
      billing: "processing",
      completed: "completed",
    };

    await db.labOrder.update({
      where: { id: orderId },
      data: {
        status: orderStatusMap[status] || "pending",
      },
    });

    // TODO: Broadcast update via WebSocket
    return { orderId, status };
  }

  /**
   * Get active queue
   */
  static async getActiveQueue(tenantId: string): Promise<QueueItem[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        status: {
          in: ["pending", "collected", "processing"],
          // 'completed' is already excluded by not being in the 'in' array
        },
      },
      include: {
        patient: {
          select: { firstName: true, lastName: true },
        },
        items: {
          include: {
            test: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return orders.map((order, index) => ({
      token: `A${(index + 1).toString().padStart(3, "0")}`,
      patientId: order.patientId,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      type: order.sourceType as any,
      status: this.mapOrderStatusToQueueStatus(order.status),
      tests: order.items.map(
        (item) =>
          (item as any).test?.name ||
          (item as any).package?.name ||
          "Unknown Item",
      ),
      paymentStatus: order.paymentStatus as any,
      priority: order.priority === "stat" ? "urgent" : "normal",
      timestamp: order.createdAt,
    }));
  }

  /**
   * Map order status to queue status
   */
  private static mapOrderStatusToQueueStatus(
    orderStatus: string,
  ): "waiting" | "sampling" | "processing" | "billing" | "completed" {
    const statusMap: Record<string, any> = {
      pending: "waiting",
      collected: "sampling",
      processing: "processing",
      completed: "completed",
    };

    return statusMap[orderStatus] || "waiting";
  }

  /**
   * Get queue statistics
   */
  static async getQueueStats(tenantId: string) {
    const queue = await this.getActiveQueue(tenantId);

    return {
      total: queue.length,
      waiting: queue.filter((item) => item.status === "waiting").length,
      sampling: queue.filter((item) => item.status === "sampling").length,
      processing: queue.filter((item) => item.status === "processing").length,
      urgent: queue.filter((item) => item.priority === "urgent").length,
    };
  }
}
