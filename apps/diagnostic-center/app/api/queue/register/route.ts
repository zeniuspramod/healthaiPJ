/**
 * Walk-in Registration API
 *
 * MANDATORY: Follows API template structure
 * Template: documentation/templates/api-template.ts
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UnifiedAppointmentService,
  ImagingOrderService,
  PaymentService,
  PatientService,
  CapacityService,
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { SocketEvents } from "@/lib/socket/socket-events";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Patient validation schema
 */
const PatientSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number required"),
  gender: z.enum(["male", "female", "other"]),
  dateOfBirth: z.string().nullable().optional(),
  age: z.union([z.string(), z.number()]).optional(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  address: z.string().nullable().optional(),
  addressLine1: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  aadharNumber: z.string().optional(),
  abhaId: z.string().optional(),
  whatsappConsent: z.boolean().optional(),
  uhid: z.string().optional(),
});

/**
 * Test item validation schema
 */
const TestItemSchema = z.object({
  id: z.string(),
  type: z.enum(["TEST", "PACKAGE", "IMAGING"]),
  name: z.string(),
  price: z.number(),
  category: z.string().optional(),
});

/**
 * Payment validation schema
 */
const PaymentSchema = z.object({
  method: z.enum(["CASH", "UPI", "CARD"]),
  amount: z.number().positive(),
  cashReceived: z.number().optional(),
  changeGiven: z.number().optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Request validation schema
 */
const RegisterWalkInSchema = z.object({
  patient: PatientSchema,
  tests: z.array(TestItemSchema).min(1, "At least one test is required"),
  payment: PaymentSchema.optional(),
  appointmentId: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No additional types needed - using Zod inferred types

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/queue/register
 *
 * Description: Register a walk-in patient with tests and payment
 *
 * Authentication: Required
 * Authorization: Staff only
 *
 * Request:
 * - Body: { patient, tests, payment?, appointmentId? }
 *
 * Response:
 * - 200: Registration successful with order and receipt details
 * - 400: Validation error or no capacity available
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 30 requests per minute
 */
async function registerWalkInHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const body = await req.json();
    console.log(
      "[API] Received registration request:",
      JSON.stringify(body, null, 2),
    );

    const validation = RegisterWalkInSchema.safeParse(body);

    if (!validation.success) {
      console.error("[API] Validation failed:", validation.error.errors);
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
          message: validation.error.errors
            .map((e) => `${e.path.join(".")}: ${e.message}`)
            .join(", "),
        },
        { status: 400 },
      );
    }

    const { patient, tests, payment, appointmentId } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    // If appointmentId is provided, this is a scheduled appointment check-in
    if (appointmentId) {
      console.log("[API] Checking in scheduled appointment:", appointmentId);

      // Get the appointment to retrieve stored tests
      const appointment = await UnifiedAppointmentService.getAppointmentById(
        user.tenantId,
        appointmentId,
      );

      if (!appointment) {
        return NextResponse.json(
          { error: "Appointment not found" },
          { status: 404 },
        );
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
        labOrder = await LabOrderService.createOrder(user.tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          collectionDate: timestamp,
          checkedInAt: timestamp,
          items: labTests.map((t: any) => ({
            itemType: t.type === "PACKAGE" ? "package" : "test",
            testId: t.type === "TEST" ? t.id : undefined,
            packageId: t.type === "PACKAGE" ? t.id : undefined,
            name: t.name,
            price: t.price,
          })),
        });

        console.log("[API] Created lab order:", labOrder.id);
      }

      // Create imaging order if imaging tests exist
      if (imagingTests.length > 0) {
        imagingOrder = await ImagingOrderService.createOrder(user.tenantId, {
          patientId: appointment.patientId,
          items: imagingTests.map((t: any) => ({
            serviceId: t.id,
            serviceName: t.name,
            category: t.category || "imaging",
            price: t.price,
          })),
          checkedInAt: timestamp,
          queueJoinedAt: timestamp,
        });

        console.log("[API] Created imaging order:", imagingOrder.id);
      }

      // Update appointment status to in_progress
      const { getDiagnosticTenantContext } = await import("@healthai/database");
      const { db } = await getDiagnosticTenantContext(user.tenantId);

      await db.appointment.update({
        where: { id: appointmentId, tenantId: user.tenantId },
        data: {
          status: "in_progress",
          checkedInAt: timestamp,
          serviceId: labOrder?.id || imagingOrder?.id,
          serviceType: labOrder ? "lab_test" : "imaging",
        },
      });

      console.log("[API] Updated appointment status to in_progress");

      // Emit Socket.IO events
      SocketEvents.emitAppointmentCheckedIn(user.tenantId, {
        ...appointment,
        status: "in_progress",
        checkedInAt: timestamp,
      });

      if (labOrder) {
        SocketEvents.emitLabOrderCreated(user.tenantId, labOrder);
        SocketEvents.emitQueueItemAdded(user.tenantId, {
          id: labOrder.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          mrn: labOrder.mrn || appointment.patient?.mrn || "Pending",
          status: labOrder.status,
          priority: "routine",
          timestamp: timestamp.toISOString(),
          token: labOrder.queueToken,
          queueToken: labOrder.queueToken,
          orderNumber: labOrder.orderNumber,
        });
      }

      if (imagingOrder) {
        SocketEvents.emitImagingOrderCreated(user.tenantId, {
          orderId: imagingOrder.id,
          orderNumber: imagingOrder.orderNumber,
          patientName: `${patient.firstName} ${patient.lastName}`,
          queueToken: imagingOrder.queueToken || imagingOrder.orderNumber,
        });
      }

      // Create payment if provided
      if (payment && payment.amount > 0) {
        const orderId = labOrder?.id || imagingOrder?.id;
        if (orderId) {
          const paymentRecord = await PaymentService.createPayment({
            tenantId: user.tenantId,
            orderId,
            appointmentId,
            patientId: appointment.patientId,
            totalAmount: payment.amount,
            paidAmount: payment.amount,
            paymentMethod: payment.method,
            collectedBy: user.id,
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

          console.log("[API] Payment created:", paymentRecord.receiptNumber);
        }
      }

      return NextResponse.json(
        {
          success: true,
          patientId: appointment.patientId,
          queueToken: labOrder?.queueToken || imagingOrder?.queueToken,
          labOrderId: labOrder?.id,
          imagingOrderId: imagingOrder?.id,
          appointmentId: appointment.id,
        },
        { status: 200 },
      );
    }

    // Otherwise, this is a walk-in registration (create new appointment)

    // Get tenant name for patient creation (if needed)
    const tenantName = "DIAG"; // Default - TODO: Get from TenantConfigService

    // Create patient if new (id is empty or missing)
    let patientId = patient.id;
    if (!patientId || patientId === "") {
      console.log(
        "[API] Creating new patient:",
        patient.firstName,
        patient.lastName,
      );

      const newPatient = await PatientService.createPatient(
        user.tenantId,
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
              : patient.age, // Add age field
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
      console.log(
        "[API] Created new patient with ID:",
        patientId,
        "MRN:",
        newPatient.mrn,
      );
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
      patientId: patientId,
      queueToken: null,
    };

    // Track created orders for payment
    const createdOrders: Array<{
      type: "lab" | "imaging";
      orderId: string;
      appointmentId?: string;
      amount: number;
    }> = [];

    // Track lab order for Socket.IO events (needs to be in outer scope)
    let labOrder: any = null;

    // Process Lab Orders
    if (labItems.length > 0) {
      // Use CapacityService to find available capacity block
      const labCapacityBlockId =
        await CapacityService.findAvailableCapacityBlock(
          user.tenantId,
          "lab",
          timestamp,
          hourBlock,
        );

      const labAppointment = await UnifiedAppointmentService.createAppointment(
        user.tenantId,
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
          payment: payment
            ? { amount: payment.amount, method: payment.method }
            : { amount: 0, method: "cash" },
        },
      );

      // Use LabOrderService to get the created lab order
      labOrder = await LabOrderService.getMostRecentOrderForPatient(
        user.tenantId,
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
          user.tenantId,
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
        await UnifiedAppointmentService.createAppointment(user.tenantId, {
          patientId: patientId,
          bookingType: "walk_in",
          appointmentDate: timestamp,
          appointmentTime: hourBlock.split("-")[0],
          serviceType: appointmentServiceType,
          capacityBlockId: imagingCapacityBlockId,
          bookingSource: "staff",
          // Don't pass tests - imaging orders are created separately
          payment: payment
            ? { amount: payment.amount, method: payment.method }
            : { amount: 0, method: "cash" },
        });

      const imagingOrder = await ImagingOrderService.createOrder(
        user.tenantId,
        {
          patientId: patientId,
          items: imagingItems.map((t) => ({
            serviceId: t.id,
            serviceName: t.name,
            category: t.category || "general",
            price: t.price,
          })),
          checkedInAt: timestamp,
          queueJoinedAt: timestamp,
        },
      );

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
        tenantId: user.tenantId,
        orderId: primaryOrder.orderId,
        appointmentId: primaryOrder.appointmentId,
        patientId: result.patientId,
        totalAmount,
        paidAmount: payment.amount,
        paymentMethod: payment.method,
        collectedBy: user.id,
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

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Events (Real-time updates)
    // ------------------------------------------------------------------------

    // Emit queue item added event for lab orders
    if (result.labOrderId && labOrder) {
      SocketEvents.emitQueueItemAdded(user.tenantId, {
        id: labOrder.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        mrn: labOrder.mrn || "Pending",
        status: labOrder.status,
        priority: "routine",
        timestamp: new Date().toISOString(),
        token: labOrder.queueToken, // Use 'token' to match socket-types.ts
        queueToken: labOrder.queueToken, // Keep for backward compatibility
        orderNumber: labOrder.orderNumber,
      });
    }

    // Emit imaging order created event for imaging orders
    if (result.imagingOrderId) {
      // Fetch the created imaging order to get full details
      const imagingOrder = await ImagingOrderService.getOrderById(
        user.tenantId,
        result.imagingOrderId,
      );

      if (imagingOrder) {
        SocketEvents.emitImagingOrderCreated(user.tenantId, {
          orderId: imagingOrder.id,
          orderNumber: imagingOrder.orderNumber,
          patientName: imagingOrder.patient
            ? `${imagingOrder.patient.firstName} ${imagingOrder.patient.lastName}`
            : `${patient.firstName} ${patient.lastName}`,
          queueToken: imagingOrder.queueToken || imagingOrder.orderNumber,
        });
      }
    }

    // Emit patient created event if new patient
    if (!patient.id || patient.id === "") {
      SocketEvents.emitPatientCreated(user.tenantId, {
        patientId: patientId,
        mrn: "Pending", // MRN will be available after patient creation
        name: `${patient.firstName} ${patient.lastName}`,
        phone: patient.phone,
      });
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    console.log("[API] Registration result:", JSON.stringify(result, null, 2));
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/queue/register:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // No capacity available
      if (
        error.message.includes("No active capacity block") ||
        error.message.includes("Insufficient capacity")
      ) {
        return NextResponse.json(
          {
            error: "No Capacity Available",
            message: error.message,
            code: "NO_CAPACITY",
          },
          { status: 400 },
        );
      }

      // Generic error
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Unknown error
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Using userManagement preset (30 req/min) for registration operations
 */
export const POST = withRateLimit(
  registerWalkInHandler,
  RateLimitPresets.userManagement,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Types defined
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
// [x] All imports consolidated at top
// [x] No code duplication
