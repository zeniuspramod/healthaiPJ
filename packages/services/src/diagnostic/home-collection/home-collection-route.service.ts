import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";
import {
  parseTimeWindow,
  calculateRouteTime,
  generateRouteId,
} from "./home-collection-utils";
import {
  HomeCollectionAppointmentService,
  AppointmentWithDetails,
} from "./home-collection-appointment.service";

/**
 * HomeCollectionRouteService
 *
 * Purpose: Manage home collection route creation and optimization
 *
 * Responsibilities:
 * - Create routes from appointments
 * - Validate route consistency (area code, time window)
 * - Calculate estimated route times
 * - Update slots and lab orders with route information
 *
 * Business Rules:
 * - All appointments in a route must share area code and time window
 * - Route creation updates slots and lab orders atomically
 * - Estimated times calculated based on appointment count
 * - Route status set to "planned" on creation
 *
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionRouteService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a route from home collection appointments
   * Validates appointments share area code and time window
   * Generates unique routeId and updates all appointments
   * Calculates estimated start/end times
   * Updates HomeCollectionSlot.routeStatus to "planned"
   * Uses transaction for atomicity
   *
   * @param tenantId - Tenant identifier
   * @param appointmentIds - Array of appointment IDs to include in route
   * @param phlebotomistId - ID of the user assigned to the route (any active user, not restricted to phlebotomist role)
   * @returns Route details with routeId and updated appointments
   * @throws Error if appointments don't share area code/time window or validation fails
   *
   * Business Logic:
   * - Validates user exists and is active
   * - Validates all appointments exist and have slots
   * - Validates area code and time window consistency
   * - Generates unique route ID
   * - Calculates estimated start/end times (30 min per collection + 15 min travel)
   * - Updates slots with route info, status, and times
   * - Updates lab orders with route ID
   * - Returns updated appointments with full details
   *
   * Validations:
   * - appointmentIds must not be empty
   * - phlebotomistId must be provided
   * - User must exist and be active
   * - All appointments must be found
   * - All appointments must have home collection slots
   * - All appointments must share same area code
   * - All appointments must share same time window
   */
  static async createRoute(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string,
  ): Promise<{ routeId: string; appointments: AppointmentWithDetails[] }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!appointmentIds || appointmentIds.length === 0) {
      throw new Error("No appointments provided for route creation");
    }

    if (!phlebotomistId) {
      throw new Error("User ID is required");
    }

    // Verify user exists and is active (any role can collect samples)
    const user = await db.user.findFirst({
      where: {
        id: phlebotomistId,
        tenantId,
        isActive: true,
      },
    });

    if (!user) {
      throw new Error("User not found or inactive");
    }

    // Fetch appointments with slot details
    const appointments = await db.appointment.findMany({
      where: {
        id: { in: appointmentIds },
        tenantId,
        bookingType: "home_collection",
      },
      include: {
        homeCollectionSlot: true,
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    if (appointments.length === 0) {
      throw new Error("No valid home collection appointments found");
    }

    if (appointments.length !== appointmentIds.length) {
      throw new Error(
        `Only ${appointments.length} of ${appointmentIds.length} appointments found`,
      );
    }

    // Validate all appointments have home collection slots
    const appointmentsWithoutSlots = appointments.filter(
      (apt) => !apt.homeCollectionSlot,
    );
    if (appointmentsWithoutSlots.length > 0) {
      throw new Error("All appointments must have home collection slots");
    }

    // Validate all appointments share the same area code and time window
    const firstSlot = appointments[0].homeCollectionSlot!;
    const areaCode = firstSlot.areaCode;
    const timeWindow = firstSlot.timeWindow;

    const mismatchedAppointments = appointments.filter((apt) => {
      const slot = apt.homeCollectionSlot!;
      return slot.areaCode !== areaCode || slot.timeWindow !== timeWindow;
    });

    if (mismatchedAppointments.length > 0) {
      throw new Error(
        `All appointments must share the same area code (${areaCode}) and time window (${timeWindow})`,
      );
    }

    // Generate unique routeId
    const routeId = generateRouteId();

    // Calculate estimated start and end times
    // Assume 30 minutes per collection + 15 minutes travel time between locations
    const totalMinutes = calculateRouteTime(appointments.length);

    // Parse time window to get start time (e.g., "09:00-11:00" -> "09:00")
    const { startHours, startMinutes } = parseTimeWindow(timeWindow);

    const estimatedStartTime = new Date(appointments[0].appointmentDate);
    estimatedStartTime.setHours(startHours, startMinutes, 0, 0);

    const estimatedEndTime = new Date(estimatedStartTime);
    estimatedEndTime.setMinutes(estimatedEndTime.getMinutes() + totalMinutes);

    // Get unique slot IDs
    const slotIds = Array.from(
      new Set(
        appointments
          .map((apt) => apt.homeCollectionSlotId)
          .filter((id): id is string => id !== null),
      ),
    );

    // Get patient IDs for lab order updates
    const patientIds = appointments.map((apt) => apt.patientId);

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update home collection slots with routeId, status, and estimated times
      if (slotIds.length > 0) {
        await tx.homeCollectionSlot.updateMany({
          where: {
            id: { in: slotIds },
            tenantId,
          },
          data: {
            routeId,
            routeStatus: "planned",
            estimatedStartTime,
            estimatedEndTime,
          },
        });
      }

      // Update lab orders with routeId
      await tx.labOrder.updateMany({
        where: {
          tenantId,
          patientId: { in: patientIds },
          sourceType: "home_collection",
        },
        data: {
          routeId,
        },
      });
    });

    // Fetch updated appointments with full details
    const result = await HomeCollectionAppointmentService.getAppointments(
      tenantId,
      {
        routeId,
      },
    );

    return {
      routeId,
      appointments: result.appointments,
    };
  }
}
