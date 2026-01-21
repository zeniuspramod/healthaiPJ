import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * POST /api/home-collection/routes
 * Create a route from home collection appointments
 *
 * Request Body:
 * {
 *   appointmentIds: string[] - Array of appointment IDs to include in route
 *   phlebotomistId: string - ID of the phlebotomist to assign to the route
 * }
 *
 * Response:
 * {
 *   routeId: string - Unique identifier for the created route
 *   appointments: Array<{
 *     id: string
 *     sequenceNumber: number
 *     patientName: string
 *     address: string
 *     estimatedArrival: string
 *     navigationUrl: string
 *   }>
 * }
 *
 * Rate Limit: 30 requests/minute (sensitive operation)
 */
async function postHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Parse request body
    const body = await req.json();
    const { appointmentIds, phlebotomistId } = body;

    // Validate request body
    if (
      !appointmentIds ||
      !Array.isArray(appointmentIds) ||
      appointmentIds.length === 0
    ) {
      return NextResponse.json(
        { error: "appointmentIds is required and must be a non-empty array" },
        { status: 400 },
      );
    }

    if (!phlebotomistId || typeof phlebotomistId !== "string") {
      return NextResponse.json(
        { error: "phlebotomistId is required and must be a string" },
        { status: 400 },
      );
    }

    // Call HomeCollectionService to create route
    const result = await HomeCollectionService.createRoute(
      user.tenantId,
      appointmentIds,
      phlebotomistId,
    );

    // Fetch full slot details including estimated times
    const { db } = await getDiagnosticTenantContext(user.tenantId);
    const slotIds = Array.from(
      new Set(
        result.appointments
          .map((apt) => apt.homeCollectionSlot?.id)
          .filter((id): id is string => id !== null && id !== undefined),
      ),
    );

    const slotsWithTimes = await db.homeCollectionSlot.findMany({
      where: {
        id: { in: slotIds },
        tenantId: user.tenantId,
      },
      select: {
        id: true,
        estimatedStartTime: true,
        estimatedEndTime: true,
      },
    });

    const slotTimesMap = new Map(slotsWithTimes.map((slot) => [slot.id, slot]));

    // Transform appointments to include navigation URLs and sequence numbers
    const appointmentsWithNavigation = result.appointments.map(
      (appointment, index) => {
        // Build full address string
        const addressParts = [appointment.collectionAddress];
        if (appointment.collectionLandmark) {
          addressParts.push(appointment.collectionLandmark);
        }
        if (appointment.collectionPincode) {
          addressParts.push(appointment.collectionPincode);
        }
        const fullAddress = addressParts.join(", ");

        // Generate Google Maps navigation URL
        const navigationUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`;

        // Calculate estimated arrival time
        // Assume 30 minutes per collection + 15 minutes travel time
        const minutesPerCollection = 30;
        const travelTimeMinutes = 15;
        const totalMinutesFromStart =
          index * minutesPerCollection + index * travelTimeMinutes;

        // Get estimated start time from the slot
        let estimatedArrival = "";

        if (appointment.homeCollectionSlot?.id) {
          const slotWithTimes = slotTimesMap.get(
            appointment.homeCollectionSlot.id,
          );
          if (slotWithTimes?.estimatedStartTime) {
            const arrivalTime = new Date(slotWithTimes.estimatedStartTime);
            arrivalTime.setMinutes(
              arrivalTime.getMinutes() + totalMinutesFromStart,
            );
            estimatedArrival = arrivalTime.toISOString();
          }
        }

        // Build patient name
        const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`;

        return {
          id: appointment.id,
          sequenceNumber: index + 1,
          patientName,
          address: fullAddress,
          estimatedArrival,
          navigationUrl,
        };
      },
    );

    // Return success response
    return NextResponse.json(
      {
        routeId: result.routeId,
        appointments: appointmentsWithNavigation,
      },
      {
        status: 200,
      },
    );
  } catch (error: any) {
    console.error("Error creating route:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
