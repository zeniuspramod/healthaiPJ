import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import { UnifiedAppointmentService } from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema for GET /api/appointments
 */
const QuerySchema = z.object({
  date: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  bookingType: z.string().optional().nullable(),
  limit: z.string().optional().nullable(),
});

/**
 * Patient data validation schema for POST /api/appointments
 */
const PatientSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  gender: z.enum(["male", "female", "other"]).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  email: z
    .union([z.string().email(), z.literal("")])
    .optional()
    .nullable(),
  addressLine1: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
});

/**
 * Test item validation schema for POST /api/appointments
 */
const TestSchema = z.object({
  id: z.string().min(1, "Test ID is required"),
  type: z.enum(["TEST", "PACKAGE", "IMAGING"]).optional(),
  price: z.number().min(0, "Price must be non-negative"),
});

/**
 * Slot validation schema for POST /api/appointments
 */
const SlotSchema = z.object({
  date: z.string().min(1, "Date is required"),
  startTime: z.string().optional().nullable(),
  timeWindow: z.string().optional().nullable(),
  capacityBlockId: z.string().optional().nullable(),
});

/**
 * Payment validation schema for POST /api/appointments
 */
const PaymentSchema = z.object({
  amount: z.number().min(0, "Payment amount must be non-negative"),
  method: z.string().min(1, "Payment method is required"),
});

/**
 * Request body validation schema for POST /api/appointments
 */
const CreateAppointmentSchema = z.object({
  patient: PatientSchema,
  tests: z.array(TestSchema).min(1, "At least one test is required"),
  slot: SlotSchema,
  payment: PaymentSchema.optional().nullable(),
  bookingType: z.enum(["scheduled", "walk_in", "home_collection"]).optional(),
  collectionAddress: z.string().optional().nullable(),
  collectionPincode: z.string().optional().nullable(),
  collectionLandmark: z.string().optional().nullable(),
  homeCollectionSlotId: z.string().optional().nullable(),
  appointmentType: z.string().optional().nullable(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Parsed filters type for appointment queries
 */
type AppointmentFilters = {
  date?: Date;
  status?: string | string[];
  bookingType?: string;
  limit?: number;
};

/**
 * Response type for POST /api/appointments
 */
type CreateAppointmentResponse = {
  success: boolean;
  appointmentId: string;
  appointmentNumber: string;
  patientId: string;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/appointments
 * List appointments for tenant with optional filtering
 *
 * Description: Retrieves appointments for the authenticated diagnostic center
 * with support for filtering by date, status, booking type, and limiting results.
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff only
 *
 * Query Parameters:
 * - date (optional): Filter by appointment date in format "YYYY-MM-DD"
 * - status (optional): Filter by status. Defaults to ["scheduled", "confirmed"]
 * - bookingType (optional): Filter by booking type ("scheduled", "walk_in", "home_collection")
 * - limit (optional): Maximum number of results to return
 *
 * Response:
 * - 200: Array of appointments with patient details
 * - 401: Unauthorized - User not authenticated or missing tenant ID
 * - 500: Internal server error
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const status = searchParams.get("status");
    const bookingType = searchParams.get("bookingType");
    const limit = searchParams.get("limit");

    // Validate query parameters
    const validation = QuerySchema.safeParse({
      date: dateParam,
      status,
      bookingType,
      limit,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    // Parse filters
    const filters: AppointmentFilters = {};

    if (dateParam) {
      const [year, month, day] = dateParam.split("-").map(Number);
      filters.date = new Date(year, month - 1, day);
    }

    if (status) {
      // Split comma-separated status values into array
      filters.status = status.includes(",")
        ? status.split(",").map((s) => s.trim())
        : status;
    }
    // Note: If no status provided, API will show ALL appointments
    // Frontend can pass specific status to filter

    if (bookingType) {
      filters.bookingType = bookingType;
    }

    if (limit) {
      filters.limit = parseInt(limit, 10);
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const appointments = await UnifiedAppointmentService.getAppointments(
      user.tenantId,
      filters,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(appointments, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in GET /api/appointments:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with rate limiting
 */
export const GET = withRateLimit(getHandler, RateLimitPresets.general);

/**
 * POST /api/appointments
 * Create a new appointment
 *
 * Description: Creates a new appointment for a patient with test selection,
 * slot booking, and optional payment. Supports walk-in, scheduled, and home
 * collection appointment types. Creates patient if not exists.
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff only
 *
 * Request Body:
 * - patient: Patient information (creates new if id not provided)
 * - tests: Array of test items with id and price
 * - slot: Appointment slot with date and time
 * - payment: Optional payment information
 * - bookingType: "scheduled" | "walk_in" | "home_collection" (default: "scheduled")
 * - collectionAddress: Required for home collection
 * - collectionPincode: Required for home collection
 * - collectionLandmark: Optional for home collection
 * - homeCollectionSlotId: Required for home collection
 * - appointmentType: Optional appointment type description
 *
 * Response:
 * - 200: Appointment created successfully with appointment details
 * - 400: Validation error - Invalid request data
 * - 401: Unauthorized - User not authenticated or missing tenant ID
 * - 500: Internal server error - Appointment creation failed
 *
 * Side Effects:
 * - Creates patient if not exists
 * - Creates appointment with capacity reservation
 * - Creates lab order with test items
 * - Emits Socket.IO events for real-time updates
 *
 * PWA: Online-only operation
 * Rate Limit: 10 requests/minute
 */
async function postHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const body = await req.json();

    console.log("[API] POST /api/appointments - Received request:", {
      patientGender: body.patient?.gender,
      patientGenderType: typeof body.patient?.gender,
      patientKeys: body.patient ? Object.keys(body.patient) : [],
      fullPatient: body.patient,
    });

    // Validate request body
    const validation = CreateAppointmentSchema.safeParse(body);
    if (!validation.success) {
      console.error("[API] Validation failed:", {
        errors: validation.error.errors,
        receivedPatient: body.patient,
      });
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const {
      patient,
      tests,
      slot,
      payment,
      bookingType = "scheduled",
      collectionAddress,
      collectionPincode,
      collectionLandmark,
      homeCollectionSlotId,
      appointmentType,
    } = validation.data;

    const tenantId = user.tenantId;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------

    // 3.1: Handle Patient (Create or Get)
    let patientId = patient.id;
    if (!patientId) {
      // Get tenant name for MRN generation via service layer
      const { TenantConfigService } = await import("@healthai/services");
      const tenantConfig = await TenantConfigService.getConfig(tenantId);
      const tenantName = tenantConfig?.tenantName || "Diagnostic Center";

      // Create new patient via DiagnosticPatientService (ADR-001 compliant)
      const { DiagnosticPatientService } = await import("@healthai/services");
      const newPatient = await DiagnosticPatientService.createPatient(
        tenantId,
        tenantName,
        {
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          gender: patient.gender || "other", // Default to "other" if not provided
          dateOfBirth: patient.dateOfBirth,
          email: patient.email ?? undefined,
          addressLine1: patient.addressLine1 ?? patient.address ?? undefined,
          city: patient.city ?? undefined,
          state: patient.state ?? undefined,
          pincode: patient.pincode ?? undefined,
        },
      );
      patientId = newPatient.id;
    }

    // 3.2: Create Appointment via Unified Service
    // This handles capacity checks, home collection logic, and payment calculations
    const appointment = await UnifiedAppointmentService.createAppointment(
      tenantId,
      {
        patientId,
        patientPhone: patient.phone,
        bookingType,
        appointmentDate: new Date(slot.date),
        appointmentTime:
          bookingType === "home_collection"
            ? (slot.timeWindow ?? slot.startTime ?? "")
            : (slot.startTime ?? slot.timeWindow ?? ""),
        serviceType: "lab", // Default to lab for now
        capacityBlockId: slot.capacityBlockId ?? undefined,
        homeCollectionSlotId: homeCollectionSlotId ?? undefined,
        collectionAddress: collectionAddress ?? undefined,
        collectionPincode: collectionPincode ?? undefined,
        collectionLandmark: collectionLandmark ?? undefined,
        tests: tests.map((t) => {
          // Map frontend type to service testType
          let testType: "test" | "package" | "imaging" = "test";
          if (t.type === "PACKAGE") {
            testType = "package";
          } else if (t.type === "IMAGING") {
            testType = "imaging";
          }

          return {
            testId: t.id,
            testType,
            price: t.price,
          };
        }),
        payment: payment ?? undefined,
        bookingSource: "staff",
        patientNotes: appointmentType ? `Type: ${appointmentType}` : undefined,
      },
    );

    // 3.3: Emit Socket.IO events for real-time updates
    const { SocketEvents } = await import("@/lib/socket/socket-events");
    SocketEvents.emitAppointmentCreated(tenantId, appointment);
    SocketEvents.emitPatientCreated(tenantId, {
      patientId,
      mrn: appointment.patient?.mrn || "N/A",
      name: `${patient.firstName} ${patient.lastName}`,
      phone: patient.phone,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    const response: CreateAppointmentResponse = {
      success: true,
      appointmentId: appointment.id,
      appointmentNumber: appointment.appointmentNumber,
      patientId,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/appointments:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("Capacity Block ID is required")) {
        return NextResponse.json(
          { error: "Capacity block is required for clinic appointments" },
          { status: 400 },
        );
      }

      if (error.message.includes("Walk-in appointments require full payment")) {
        return NextResponse.json(
          { error: "Walk-in appointments require full payment" },
          { status: 400 },
        );
      }

      if (error.message.includes("Insufficient capacity")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      // Generic error
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * Export POST handler with rate limiting
 */
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
