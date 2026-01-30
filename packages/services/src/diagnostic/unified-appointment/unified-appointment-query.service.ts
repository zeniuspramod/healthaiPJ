/**
 * Unified Appointment Query Service
 *
 * Responsibility: Appointment retrieval and filtering
 *
 * Business Rules:
 * - Supports filtering by date, status, patient, booking type
 * - Returns appointments with patient details
 * - Verifies tenant ownership on all queries
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { buildAppointmentWhereClause } from "./unified-appointment-utils";

/**
 * UnifiedAppointmentQueryService
 *
 * Handles retrieval and filtering of appointments
 */
export class UnifiedAppointmentQueryService {
  /**
   * Get appointments with filters
   *
   * Retrieves appointments for a diagnostic center with optional filtering.
   * Supports filtering by date, status, patient, booking type, and result limiting.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param filters - Optional filters object
   * @param filters.date - Filter by appointment date (returns all appointments for that day)
   * @param filters.status - Filter by status (single value or array). Defaults to ["scheduled", "confirmed"]
   * @param filters.patientId - Filter by specific patient ID
   * @param filters.bookingType - Filter by booking type: "scheduled", "walk_in", or "home_collection" (single or array)
   * @param filters.limit - Maximum number of results to return
   *
   * @returns Promise<Appointment[]> - Array of appointments with patient details
   */
  static async getAppointments(
    tenantId: string,
    filters?: {
      date?: Date;
      status?: string | string[];
      patientId?: string;
      bookingType?: string | string[];
      limit?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause using utility
    const where = buildAppointmentWhereClause(tenantId, filters);

    const appointments = await db.appointment.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
            gender: true,
            mrn: true,
          },
        },
      },
      orderBy: [{ appointmentDate: "asc" }, { appointmentTime: "asc" }],
      take: filters?.limit,
    });

    return appointments;
  }

  /**
   * Get appointment by ID
   *
   * Retrieves a single appointment with complete details including patient information.
   * Verifies tenant ownership to ensure data isolation.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param appointmentId - Appointment ID
   * @returns Promise<Appointment | null> - Appointment with patient details or null if not found
   */
  static async getAppointmentById(tenantId: string, appointmentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const appointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        tenantId,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
            mrn: true,
            gender: true,
            age: true,
          },
        },
      },
    });

    return appointment;
  }

  /**
   * Find active appointment by phone number (Voice Agent)
   */
  static async findActiveAppointmentByPhone(tenantId: string, phone: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const appointment = await db.appointment.findFirst({
      where: {
        tenantId,
        status: { in: ["scheduled", "confirmed"] },
        patient: {
          phone: phone,
        },
        appointmentDate: {
          gte: new Date(),
        },
      },
      include: {
        patient: true,
      },
      orderBy: {
        appointmentDate: "asc",
      },
    });

    return appointment;
  }
}
