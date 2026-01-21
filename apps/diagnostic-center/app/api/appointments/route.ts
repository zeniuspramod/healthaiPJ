import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import { UnifiedAppointmentService } from "@healthai/services";

/**
 * GET /api/appointments
 * List appointments for tenant
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const status = searchParams.get("status");
    const bookingType = searchParams.get("bookingType"); // NEW: Get booking type filter
    const limit = searchParams.get("limit");

    // Parse filters
    const filters: any = {};

    if (dateParam) {
      const [year, month, day] = dateParam.split("-").map(Number);
      filters.date = new Date(year, month - 1, day);
    }

    if (status) {
      filters.status = status;
    } else {
      // By default, show scheduled and confirmed appointments
      filters.status = ["scheduled", "confirmed"];
    }

    // NEW: Filter by booking type
    if (bookingType) {
      filters.bookingType = bookingType;
    }

    if (limit) {
      filters.limit = parseInt(limit, 10);
    }

    // Use UnifiedAppointmentService
    const appointments = await UnifiedAppointmentService.getAppointments(
      user.tenantId,
      filters,
    );

    return NextResponse.json(appointments, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Error fetching appointments:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);

/**
 * POST /api/appointments
 * Create a new appointment
 *
 * PWA: Online-only operation
 * Rate Limit: 10 requests/minute
 */
async function postHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await req.json();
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
    } = body;
    const tenantId = user.tenantId;
    const { db } = await getDiagnosticTenantContext(tenantId);

    // 1. Handle Patient (Create or Get)
    let patientId = patient.id;
    if (!patientId) {
      // Get tenant name for MRN generation
      const tenantConfig = await db.tenantConfig.findUnique({
        where: { tenantId },
        select: { tenantName: true },
      });
      const tenantName = tenantConfig?.tenantName || "Diagnostic Center";

      // Create new patient via PatientService (ADR-001 compliant)
      const { PatientService } = await import("@healthai/services");
      const newPatient = await PatientService.createPatient(
        tenantId,
        tenantName,
        {
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          gender: patient.gender,
          dateOfBirth: patient.dateOfBirth,
          email: patient.email,
          addressLine1: patient.addressLine1 || patient.address,
          city: patient.city,
          state: patient.state,
          pincode: patient.pincode,
        },
      );
      patientId = newPatient.id;
    }

    // 2. Create Appointment via Unified Service
    // This handles capacity checks, home collection logic, and payment calculations
    const appointment = await UnifiedAppointmentService.createAppointment(
      tenantId,
      {
        patientId,
        patientPhone: patient.phone,
        bookingType,
        appointmentDate: new Date(slot.date), // UnifiedService handles UTC conversion if needed, but best to pass Date object
        appointmentTime:
          bookingType === "home_collection" ? slot.timeWindow : slot.startTime, // Handle different slot structures
        serviceType: "lab", // Default to lab for now
        capacityBlockId: slot.capacityBlockId, // Optional now
        homeCollectionSlotId: homeCollectionSlotId,
        collectionAddress: collectionAddress,
        collectionPincode: collectionPincode,
        collectionLandmark: collectionLandmark,
        tests: tests.map((t: any) => ({
          testId: t.id,
          testType: "lab",
          price: t.price,
        })),
        payment: payment,
        bookingSource: "staff",
        patientNotes: appointmentType ? `Type: ${appointmentType}` : undefined,
      },
    );

    // 3. Emit Socket.IO events (Keep existing logic)
    const { SocketEvents } = await import("@/lib/socket/socket-events");
    SocketEvents.emitAppointmentCreated(tenantId, appointment);
    SocketEvents.emitPatientCreated(tenantId, {
      patientId,
      mrn: appointment.patient?.mrn || "N/A", // appointment might not include patient relation unless we fetch it or service returns it
      name: `${patient.firstName} ${patient.lastName}`,
      phone: patient.phone,
    });

    return NextResponse.json(
      {
        success: true,
        appointmentId: appointment.id,
        appointmentNumber: appointment.appointmentNumber,
        patientId,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error: any) {
    console.error("Error creating appointment:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
