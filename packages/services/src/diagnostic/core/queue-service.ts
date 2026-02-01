/**
 * Queue Management Service
 * Handles real-time patient queue for diagnostic centers
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Queue item representing a patient in the queue
 */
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

/**
 * Queue statistics
 */
export interface QueueStats {
  total: number;
  waiting: number;
  sampling: number;
  processing: number;
  urgent: number;
}

/**
 * Queue filters for future extensibility
 */
export interface QueueFilters {
  status?: "waiting" | "sampling" | "processing" | "billing" | "completed";
  priority?: "normal" | "urgent";
  type?: "walk-in" | "scheduled" | "home-collection";
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * QueueService
 *
 * Purpose: Manage real-time patient queue for diagnostic centers
 *
 * Responsibilities:
 * - Generate unique queue tokens for patients
 * - Add patients to the queue
 * - Track queue status and updates
 * - Retrieve active queue items
 * - Calculate queue statistics
 *
 * Business Rules:
 * - Queue tokens are unique per day per tenant
 * - Tokens follow format: A001, A002, etc.
 * - Only orders with status pending/collected/processing are in active queue
 * - Queue is ordered by creation time (FIFO)
 */
export class QueueService {
  // ==========================================================================
  // QUEUE TOKEN GENERATION
  // ==========================================================================

  /**
   * Generate lab queue token (persistent) with race condition protection
   * Uses database transaction with row locking to prevent duplicate tokens
   *
   * @param tenantId - Tenant identifier
   * @returns Generated queue token (e.g., "A001")
   *
   * Business Logic:
   * - Tokens are sequential per day
   * - Format: A + 3-digit number (A001, A002, etc.)
   * - Uses row locking to prevent race conditions
   *
   * Validations:
   * - Ensures unique token per day per tenant
   */
  static async generateLabToken(tenantId: string): Promise<string> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Use transaction with row locking to prevent race conditions
    return await db.$transaction(async (tx) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Use FOR UPDATE to lock the last order row
      // This prevents concurrent requests from getting the same max number
      const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
        SELECT "queueToken"
        FROM "lab_orders"
        WHERE "tenantId" = ${tenantId}
          AND "createdAt" >= ${today}
          AND "createdAt" < ${tomorrow}
          AND "queueToken" IS NOT NULL
        ORDER BY "queueToken" DESC
        LIMIT 1
        FOR UPDATE
      `;

      let nextNumber = 1;
      if (lastOrder.length > 0 && lastOrder[0].queueToken) {
        const match = lastOrder[0].queueToken.match(/A(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      return `A${nextNumber.toString().padStart(3, "0")}`;
    });
  }

  // ==========================================================================
  // QUEUE MANAGEMENT
  // ==========================================================================

  /**
   * Add patient to queue
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @param orderId - Lab order ID
   * @param type - Queue entry type
   * @param paymentStatus - Payment status
   * @returns Queue item
   *
   * Business Logic:
   * - Generates token if not already assigned
   * - Stores token in database
   * - Creates queue item with patient and order details
   *
   * Validations:
   * - Patient must exist
   * - Order must exist
   * - Prevents duplicate token assignment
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

    // Check if order already has a token (avoid duplicate token assignment)
    let token = order.queueToken;

    if (!token) {
      // Generate persistent token only if not already assigned
      token = await this.generateLabToken(tenantId);

      // Store token in database using update (not updateMany to avoid race conditions)
      await db.labOrder.update({
        where: { id: orderId },
        data: {
          queueToken: token,
          status: "pending",
        },
      });
    }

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

    return queueItem;
  }

  /**
   * Update queue item status
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param status - New queue status
   * @returns Updated order info
   *
   * Business Logic:
   * - Maps queue status to order status
   * - Updates order in database
   * - TODO: Broadcast update via WebSocket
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

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get active queue
   *
   * @param tenantId - Tenant identifier
   * @returns Array of active queue items
   *
   * Business Logic:
   * - Returns orders with status: pending, collected, processing
   * - Excludes completed and cancelled orders
   * - Orders by creation time (FIFO)
   * - Includes patient and test details
   *
   * Data Transformation:
   * - Maps order status to queue status
   * - Extracts test names from order items
   * - Formats patient name
   * - Determines priority from order priority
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

    return orders.map((order) => ({
      token: order.queueToken || "N/A",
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

  // ==========================================================================
  // HELPER METHODS
  // ==========================================================================

  /**
   * Map order status to queue status
   *
   * @param orderStatus - Order status from database
   * @returns Queue status
   *
   * Purpose: Convert database order status to queue display status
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

  // ==========================================================================
  // STATISTICS
  // ==========================================================================

  /**
   * Get queue statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Queue statistics
   *
   * Business Logic:
   * - Calculates counts by status
   * - Calculates urgent priority count
   * - Based on active queue items
   */
  static async getQueueStats(tenantId: string): Promise<QueueStats> {
    const queue = await this.getActiveQueue(tenantId);

    return {
      total: queue.length,
      waiting: queue.filter((item) => item.status === "waiting").length,
      sampling: queue.filter((item) => item.status === "sampling").length,
      processing: queue.filter((item) => item.status === "processing").length,
      urgent: queue.filter((item) => item.priority === "urgent").length,
    };
  }

  // ==========================================================================
  // SAMPLE COLLECTION
  // ==========================================================================

  /**
   * Collect sample for a queue entry
   *
   * @param tenantId - Tenant identifier
   * @param queueId - Lab order ID (queue entry)
   * @param sampleDetails - Optional sample collection details
   * @returns Success response
   *
   * Business Logic:
   * - Updates lab order status to "collected"
   * - Records sample collection timestamp
   * - Maintains tenant isolation
   *
   * Validations:
   * - Queue ID must be provided
   * - Order must exist and belong to tenant
   *
   * Side Effects:
   * - Updates lab order status
   * - Sets sampleCollectedAt timestamp
   */
  static async collectSample(
    tenantId: string,
    queueId: string,
    sampleDetails?: any,
  ): Promise<{ success: boolean; message: string }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate queueId
    if (!queueId) {
      throw new Error("Queue ID is required");
    }

    // Update lab order status to collected
    await db.labOrder.update({
      where: {
        id: queueId,
        tenantId: tenantId,
      },
      data: {
        status: "collected",
        sampleCollectedAt: new Date(),
      },
    });

    return {
      success: true,
      message: "Sample collected successfully",
    };
  }

  // ==========================================================================
  // IMAGING QUEUE
  // ==========================================================================

  /**
   * Get active imaging queue
   *
   * @param tenantId - Tenant identifier
   * @returns Array of imaging queue items
   *
   * Business Logic:
   * - Returns imaging orders with status: scheduled, in_progress
   * - Excludes completed and cancelled orders
   * - Orders by priority (urgent first) then creation time (FIFO)
   * - Includes patient, items, and referring provider details
   * - Transforms data to queue display format
   *
   * Data Transformation:
   * - Maps order data to queue item format
   * - Extracts patient name from patient object
   * - Uses queueToken or orderNumber as token
   * - Extracts services from items or serviceName
   *
   * Validations:
   * - Tenant context required
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getImagingQueue(tenantId: string): Promise<
    Array<{
      id: string;
      token: string;
      patientName: string;
      timestamp: Date;
      status: string;
      services: Array<any>;
    }>
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get active imaging orders (scheduled and in_progress)
    const rawQueue = await db.imagingOrder.findMany({
      where: {
        tenantId,
        status: {
          in: ["scheduled", "in_progress"],
        },
      },
      include: {
        items: true,
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
            gender: true,
            phone: true,
          },
        },
        referringProvider: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: [
        { priority: "desc" }, // urgent first
        { createdAt: "asc" }, // then FIFO
      ],
    });

    // Transform to queue display format
    const queue = rawQueue.map((order: any) => ({
      id: order.id,
      token: order.queueToken || order.orderNumber,
      patientName: order.patient
        ? `${order.patient.firstName} ${order.patient.lastName}`
        : "Unknown",
      timestamp: order.createdAt,
      status: order.status,
      services:
        order.items || (order.serviceName ? [{ name: order.serviceName }] : []),
    }));

    return queue;
  }

  // ==========================================================================
  // PATIENT REGISTRATION
  // ==========================================================================

  /**
   * Register patient (walk-in or appointment check-in)
   *
   * @param tenantId - Tenant identifier
   * @param data - Registration data
   * @returns Registration result with order IDs and queue tokens
   *
   * Business Logic:
   * - Handles two scenarios: appointment check-in and walk-in registration
   * - For appointment check-in: retrieves appointment, creates orders, updates status
   * - For walk-in: creates patient if new, creates appointments and orders
   * - Separates tests into lab and imaging categories
   * - Creates payment records if payment provided
   * - Orchestrates multiple services: Patient, Appointment, LabOrder, ImagingOrder, Payment, Capacity
   *
   * Validations:
   * - At least one test is required
   * - Appointment must exist if appointmentId provided
   * - Patient data must be valid
   *
   * Side Effects:
   * - Creates patient if new
   * - Creates appointments for walk-ins
   * - Creates lab and/or imaging orders
   * - Updates appointment status for check-ins
   * - Creates payment records
   */
  static async registerPatient(
    tenantId: string,
    data: {
      patient: {
        id?: string;
        firstName: string;
        lastName: string;
        phone: string;
        gender: "male" | "female" | "other";
        dateOfBirth?: string | null;
        age?: string | number;
        email?: string | null;
        address?: string | null;
        addressLine1?: string;
        city?: string;
        state?: string;
        pincode?: string;
        aadharNumber?: string;
        abhaId?: string;
        whatsappConsent?: boolean;
        uhid?: string;
      };
      tests: Array<{
        id: string;
        type: "TEST" | "PACKAGE" | "IMAGING";
        name: string;
        price: number;
        category?: string;
      }>;
      payment?: {
        method: "CASH" | "UPI" | "CARD";
        amount: number;
        cashReceived?: number;
        changeGiven?: number;
        transactionId?: string;
        notes?: string;
      };
      referringProviderId?: string;
      appointmentId?: string;
      userId: string;
    },
  ): Promise<{
    success: boolean;
    patientId: string;
    queueToken: string | null;
    labOrderId?: string;
    imagingOrderId?: string;
    labAppointmentNumber?: string;
    imagingAppointmentNumber?: string;
    receiptNumber?: string;
    appointmentId?: string;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Import services dynamically to avoid circular dependencies
    const {
      UnifiedAppointmentService,
      ImagingOrderService,
      PaymentService,
      DiagnosticPatientService,
      CapacityService,
      LabOrderService,
    } = await import("../../index");

    const {
      patient,
      tests,
      payment,
      referringProviderId,
      appointmentId,
      userId,
    } = data;

    // ========================================================================
    // SCENARIO 1: SCHEDULED APPOINTMENT CHECK-IN
    // ========================================================================
    if (appointmentId) {
      // Get the appointment to retrieve stored tests
      const appointment = await UnifiedAppointmentService.getAppointmentById(
        tenantId,
        appointmentId,
      );

      if (!appointment) {
        throw new Error("Appointment not found");
      }

      // Parse stored tests from chiefComplaint
      let storedTests: any[] = [];
      try {
        const parsed = JSON.parse(appointment.chiefComplaint || "{}");
        storedTests = parsed.tests || [];
      } catch (e) {
        console.warn("Could not parse appointment tests:", e);
      }

      // Use provided tests if available, otherwise use stored tests
      const testsToUse = tests.length > 0 ? tests : storedTests;

      // Separate lab and imaging tests
      const labTests = testsToUse.filter(
        (t: any) => t.type === "TEST" || t.type === "PACKAGE",
      );
      const imagingTests = testsToUse.filter((t: any) => t.type === "IMAGING");

      const timestamp = new Date();
      let labOrder: any = null;
      let imagingOrder: any = null;

      // Create lab order if lab tests exist
      if (labTests.length > 0) {
        labOrder = await LabOrderService.createOrder(tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          collectionDate: timestamp,
          checkedInAt: timestamp,
          referringProviderId: referringProviderId,
          items: labTests.map((t: any) => ({
            itemType: t.type === "PACKAGE" ? "package" : "test",
            testId: t.type === "TEST" ? t.id : undefined,
            packageId: t.type === "PACKAGE" ? t.id : undefined,
            name: t.name,
            price: t.price,
          })),
        });
      }

      // Create imaging order if imaging tests exist
      if (imagingTests.length > 0) {
        imagingOrder = await ImagingOrderService.createOrder(tenantId, {
          patientId: appointment.patientId,
          referringProviderId: referringProviderId,
          items: imagingTests.map((t: any) => ({
            serviceId: t.id,
            serviceName: t.name,
            category: t.category || "imaging",
            price: t.price,
          })),
          checkedInAt: timestamp,
          queueJoinedAt: timestamp,
        });
      }

      // Update appointment status to in_progress using transaction
      await db.$transaction(async (tx) => {
        await tx.appointment.update({
          where: { id: appointmentId, tenantId },
          data: {
            status: "in_progress",
            checkedInAt: timestamp,
            serviceId: labOrder?.id || imagingOrder?.id,
            serviceType: labOrder ? "lab_test" : "imaging",
          },
        });
      });

      // Create payment if provided
      if (payment && payment.amount > 0) {
        const orderId = labOrder?.id || imagingOrder?.id;
        if (orderId) {
          await PaymentService.createPayment({
            tenantId,
            orderId,
            appointmentId,
            patientId: appointment.patientId,
            totalAmount: payment.amount,
            paidAmount: payment.amount,
            paymentMethod: payment.method,
            collectedBy: userId,
            upiTransactionId:
              payment.method === "UPI" ? payment.transactionId : undefined,
            cardLast4:
              payment.method === "CARD"
                ? payment.transactionId?.slice(-4)
                : undefined,
            cashReceived:
              payment.method === "CASH" ? payment.cashReceived : undefined,
            changeGiven:
              payment.method === "CASH" ? payment.changeGiven : undefined,
          });
        }
      }

      return {
        success: true,
        patientId: appointment.patientId,
        queueToken: labOrder?.queueToken || imagingOrder?.queueToken,
        labOrderId: labOrder?.id,
        imagingOrderId: imagingOrder?.id,
        appointmentId: appointment.id,
      };
    }

    // ========================================================================
    // SCENARIO 2: WALK-IN REGISTRATION
    // ========================================================================

    // Get tenant name for patient creation (if needed)
    const tenantName = "DIAG"; // Default - TODO: Get from TenantConfigService

    // Create patient if new (id is empty or missing)
    let patientId = patient.id;
    if (!patientId || patientId === "") {
      const newPatient = await DiagnosticPatientService.createPatient(
        tenantId,
        tenantName,
        {
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          email: patient.email || undefined,
          gender: patient.gender,
          dateOfBirth: patient.dateOfBirth || undefined,
          age:
            typeof patient.age === "string"
              ? parseInt(patient.age)
              : patient.age,
          addressLine1: patient.addressLine1 || patient.address || undefined,
          city: patient.city || undefined,
          state: patient.state || undefined,
          pincode: patient.pincode || undefined,
          aadharNumber: patient.aadharNumber || undefined,
          abhaId: patient.abhaId || undefined,
          whatsappConsent: patient.whatsappConsent || false,
        },
      );

      patientId = newPatient.id;
    }

    // Separate lab and imaging items
    const labItems = tests.filter(
      (t) => t.type === "TEST" || t.type === "PACKAGE",
    );
    const imagingItems = tests.filter((t) => t.type === "IMAGING");

    const timestamp = new Date();
    const currentHour = timestamp.getHours();
    const hourBlock = `${currentHour.toString().padStart(2, "0")}:00-${(currentHour + 1).toString().padStart(2, "0")}:00`;

    const result: {
      success: boolean;
      patientId: string;
      queueToken: string | null;
      labOrderId?: string;
      imagingOrderId?: string;
      labAppointmentNumber?: string;
      imagingAppointmentNumber?: string;
      receiptNumber?: string;
    } = {
      success: true,
      patientId: patientId!,
      queueToken: null,
    };

    // Track created orders for payment
    const createdOrders: Array<{
      type: "lab" | "imaging";
      orderId: string;
      appointmentId?: string;
      amount: number;
    }> = [];

    // Track lab order for return value
    let labOrder: any = null;

    // Process Lab Orders
    if (labItems.length > 0) {
      // Use CapacityService to find available capacity block
      const labCapacityBlockId =
        await CapacityService.findAvailableCapacityBlock(
          tenantId,
          "lab",
          timestamp,
          hourBlock,
        );

      const labAppointment = await UnifiedAppointmentService.createAppointment(
        tenantId,
        {
          patientId: patientId,
          bookingType: "walk_in",
          appointmentDate: timestamp,
          appointmentTime: hourBlock.split("-")[0],
          serviceType: "lab",
          capacityBlockId: labCapacityBlockId,
          bookingSource: "staff",
          tests: labItems.map((t) => ({
            testId: t.id,
            testType: t.type === "PACKAGE" ? "package" : "test",
            price: t.price,
          })),
          referringProviderId: referringProviderId,
          payment: payment
            ? { amount: payment.amount, method: payment.method }
            : { amount: 0, method: "cash" },
        },
      );

      // Use LabOrderService to get the created lab order
      labOrder = await LabOrderService.getMostRecentOrderForPatient(
        tenantId,
        patientId,
        5, // Within last 5 seconds
      );

      if (labOrder) {
        result.labOrderId = labOrder.id;
        result.labAppointmentNumber = labAppointment.appointmentNumber;
        result.queueToken = labOrder.queueToken;
        result.patientId = labOrder.patientId;

        createdOrders.push({
          type: "lab",
          orderId: labOrder.id,
          appointmentId: labAppointment.id,
          amount: labOrder.netAmount || 0,
        });
      }
    }

    // Process Imaging Orders
    if (imagingItems.length > 0) {
      // Use CapacityService to find available capacity block
      const imagingCapacityBlockId =
        await CapacityService.findAvailableCapacityBlock(
          tenantId,
          "imaging",
          timestamp,
          hourBlock,
        );

      // Determine specific service type for appointment
      const isXray = imagingItems.some((t) =>
        t.name.toLowerCase().includes("x-ray"),
      );
      const appointmentServiceType = isXray
        ? "imaging_xray"
        : "imaging_sonography";

      // Create appointment WITHOUT tests (imaging orders are created separately)
      const imagingAppointment =
        await UnifiedAppointmentService.createAppointment(tenantId, {
          patientId: patientId,
          bookingType: "walk_in",
          appointmentDate: timestamp,
          appointmentTime: hourBlock.split("-")[0],
          serviceType: appointmentServiceType,
          capacityBlockId: imagingCapacityBlockId,
          bookingSource: "staff",
          payment: payment
            ? { amount: payment.amount, method: payment.method }
            : { amount: 0, method: "cash" },
        });

      const imagingOrder = await ImagingOrderService.createOrder(tenantId, {
        patientId: patientId,
        referringProviderId: referringProviderId,
        items: imagingItems.map((t) => ({
          serviceId: t.id,
          serviceName: t.name,
          category: t.category || "general",
          price: t.price,
        })),
        checkedInAt: timestamp,
        queueJoinedAt: timestamp,
      });

      if (!result.queueToken) {
        result.queueToken = imagingOrder.queueToken;
      }
      result.imagingOrderId = imagingOrder.id;
      result.imagingAppointmentNumber = imagingAppointment.appointmentNumber;

      const totalAmount = imagingItems.reduce(
        (sum, item) => sum + item.price,
        0,
      );
      createdOrders.push({
        type: "imaging",
        orderId: imagingOrder.id,
        appointmentId: imagingAppointment.id,
        amount: totalAmount,
      });
    }

    // Create Payment Record
    if (payment && payment.amount > 0 && createdOrders.length > 0) {
      const totalAmount = createdOrders.reduce(
        (sum, order) => sum + order.amount,
        0,
      );
      const primaryOrder = createdOrders[0];

      const paymentRecord = await PaymentService.createPayment({
        tenantId,
        orderId: primaryOrder.orderId,
        appointmentId: primaryOrder.appointmentId,
        patientId: result.patientId,
        totalAmount,
        paidAmount: payment.amount,
        paymentMethod: payment.method,
        collectedBy: userId,
        items:
          createdOrders.length > 1
            ? createdOrders.map((order) => ({
                type: order.type,
                orderId: order.orderId,
                orderNumber: order.orderId,
                amount: order.amount,
              }))
            : undefined,
        upiTransactionId:
          payment.method === "UPI" ? payment.transactionId : undefined,
        cardLast4:
          payment.method === "CARD"
            ? payment.transactionId?.slice(-4)
            : undefined,
        cashReceived:
          payment.method === "CASH" ? payment.cashReceived : undefined,
        changeGiven:
          payment.method === "CASH" ? payment.changeGiven : undefined,
      });

      result.receiptNumber = paymentRecord.receiptNumber;
    }

    return result;
  }
}
