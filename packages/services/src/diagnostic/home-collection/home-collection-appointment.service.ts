import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";
import {
  normalizeToStartOfDay,
  normalizeToEndOfDay,
  validateStateTransition,
} from "./home-collection-utils";

type HomeCollectionSlot = DiagnosticTypes.HomeCollectionSlot;

/**
 * Appointment with full details for home collection operations
 */
export interface AppointmentWithDetails {
  id: string;
  appointmentNumber: string;
  appointmentDate: Date;
  appointmentTime: string;
  bookingType: string;
  status: string;

  // Patient details
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };

  // Collection details
  collectionAddress: string | null;
  collectionPincode: string | null;
  collectionLandmark: string | null;

  // Home collection slot details
  homeCollectionSlot: {
    id: string;
    areaCode: string;
    areaName: string;
    timeWindow: string;
    routeId: string | null;
    phlebotomistId: string | null;
    routeStatus: string;
  } | null;

  // Lab order details (if exists)
  labOrder?: {
    id: string;
    orderNumber: string;
    barcodeNumber: string | null;
    status: string;
    phlebotomistId: string | null;
    routeId: string | null;
    items: Array<{
      name: string;
    }>;
  };
}

/**
 * Filters for querying home collection appointments
 */
export interface AppointmentFilters {
  date?: Date;
  dateRange?: { start: Date; end: Date };
  areaCode?: string;
  status?: string;
  phlebotomistId?: string;
  routeId?: string;
  patientSearch?: string;
  page?: number;
  pageSize?: number;
}

/**
 * HomeCollectionAppointmentService
 *
 * Purpose: Manage home collection appointments and their lifecycle
 *
 * Responsibilities:
 * - Query appointments with complex filtering
 * - Assign phlebotomists to appointments
 * - Update collection status with state machine validation
 * - Provide appointment details for notifications
 *
 * Business Rules:
 * - Appointments must follow valid state transitions
 * - Phlebotomist assignment updates slots and lab orders atomically
 * - Status updates trigger related entity updates
 * - Route auto-completion when all appointments terminal
 *
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionAppointmentService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get home collection appointments with filtering support
   *
   * @param tenantId - Tenant identifier
   * @param filters - Query filters (date range, area code, status, phlebotomist, etc.)
   * @returns Array of appointments with full details and total count
   *
   * Business Logic:
   * - Supports single date or date range filtering
   * - Filters by area code, status, phlebotomist, route
   * - Patient search by name or phone (case-insensitive)
   * - Pagination support (default 50 per page)
   * - Joins with patient, slot, and lab order data
   *
   * Validations:
   * - Date filters normalized to start/end of day
   * - Patient search is case-insensitive
   */
  static async getAppointments(
    tenantId: string,
    filters: AppointmentFilters = {},
  ): Promise<{ appointments: AppointmentWithDetails[]; total: number }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
      bookingType: "home_collection",
    };

    // Date filtering
    if (filters.date) {
      // Single date - match appointments on this date
      const startOfDay = normalizeToStartOfDay(filters.date);
      const endOfDay = normalizeToEndOfDay(filters.date);

      where.appointmentDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    } else if (filters.dateRange) {
      // Date range filtering
      const startOfDay = normalizeToStartOfDay(filters.dateRange.start);
      const endOfDay = normalizeToEndOfDay(filters.dateRange.end);

      where.appointmentDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    // Area code filtering
    if (filters.areaCode) {
      where.collectionPincode = filters.areaCode;
    }

    // Status filtering
    if (filters.status) {
      where.status = filters.status;
    }

    // Phlebotomist filtering (via homeCollectionSlot)
    if (filters.phlebotomistId) {
      where.homeCollectionSlot = {
        phlebotomistId: filters.phlebotomistId,
      };
    }

    // Route filtering (via homeCollectionSlot)
    if (filters.routeId) {
      where.homeCollectionSlot = {
        ...where.homeCollectionSlot,
        routeId: filters.routeId,
      };
    }

    // Patient search (by name or phone)
    if (filters.patientSearch) {
      const searchTerm = filters.patientSearch.toLowerCase();
      where.OR = [
        {
          patient: {
            firstName: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        },
        {
          patient: {
            lastName: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        },
        {
          patientPhone: {
            contains: searchTerm,
          },
        },
      ];
    }

    // Pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 50;
    const skip = (page - 1) * pageSize;

    // Get total count
    const total = await db.appointment.count({ where });

    // Query appointments with relations
    const appointments = await db.appointment.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        homeCollectionSlot: {
          select: {
            id: true,
            areaCode: true,
            areaName: true,
            timeWindow: true,
            routeId: true,
            phlebotomistId: true,
            routeStatus: true,
          },
        },
      },
      orderBy: [{ appointmentDate: "asc" }, { appointmentTime: "asc" }],
      skip,
      take: pageSize,
    });

    // Fetch lab orders for these appointments
    const appointmentIds = appointments.map((a) => a.id);
    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        sourceType: "home_collection",
        patientId: {
          in: appointments.map((a) => a.patientId),
        },
      },
      include: {
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    // Create a map of patientId -> labOrder for quick lookup
    const labOrderMap = new Map(
      labOrders.map((order) => [order.patientId, order]),
    );

    // Transform to AppointmentWithDetails
    const result: AppointmentWithDetails[] = appointments.map((apt) => {
      const labOrder = labOrderMap.get(apt.patientId);

      return {
        id: apt.id,
        appointmentNumber: apt.appointmentNumber,
        appointmentDate: apt.appointmentDate,
        appointmentTime: apt.appointmentTime,
        bookingType: apt.bookingType,
        status: apt.status,
        patient: {
          id: apt.patient.id,
          firstName: apt.patient.firstName,
          lastName: apt.patient.lastName,
          phone: apt.patient.phone,
        },
        collectionAddress: apt.collectionAddress,
        collectionPincode: apt.collectionPincode,
        collectionLandmark: apt.collectionLandmark,
        homeCollectionSlot: apt.homeCollectionSlot,
        labOrder: labOrder
          ? {
              id: labOrder.id,
              orderNumber: labOrder.orderNumber,
              barcodeNumber: labOrder.barcodeNumber,
              status: labOrder.status,
              phlebotomistId: labOrder.phlebotomistId,
              routeId: labOrder.routeId,
              items: labOrder.items,
            }
          : undefined,
      };
    });

    return {
      appointments: result,
      total,
    };
  }

  /**
   * Get appointment details for notification purposes
   * Returns first appointment from a list for notification context
   *
   * @param tenantId - Tenant identifier
   * @param appointmentIds - Array of appointment IDs
   * @returns First appointment with patient and slot details, or null if not found
   */
  static async getAppointmentForNotification(
    tenantId: string,
    appointmentIds: string[],
  ): Promise<{
    appointmentDate: Date;
    appointmentTime: string;
    patient: {
      firstName: string;
      lastName: string;
    };
    homeCollectionSlot: {
      timeWindow: string;
      areaName: string;
    } | null;
  } | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const appointment = await db.appointment.findFirst({
      where: {
        id: { in: appointmentIds },
        tenantId,
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        homeCollectionSlot: {
          select: {
            timeWindow: true,
            areaName: true,
          },
        },
      },
    });

    return appointment;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Assign phlebotomist to home collection appointments
   * Updates Appointment.homeCollectionSlot.phlebotomistId, LabOrder.phlebotomistId, and HomeCollectionSlot.phlebotomistId
   * Uses transaction for atomicity
   *
   * @param tenantId - Tenant identifier
   * @param appointmentIds - Array of appointment IDs to assign
   * @param phlebotomistId - ID of the user to assign (any active user, not restricted to phlebotomist role)
   * @returns Number of appointments updated
   * @throws Error if appointments not found or user invalid
   *
   * Business Logic:
   * - Validates user exists and is active
   * - Validates all appointments exist and are home collection type
   * - Updates slots and lab orders atomically in transaction
   * - Any active user can be assigned (not restricted to phlebotomist role)
   *
   * Validations:
   * - appointmentIds must not be empty
   * - phlebotomistId must be provided
   * - User must exist and be active
   * - All appointments must be found
   */
  static async assignPhlebotomist(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string,
  ): Promise<{ updatedCount: number }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!appointmentIds || appointmentIds.length === 0) {
      throw new Error("No appointments provided for assignment");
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

    // Fetch appointments to validate and get slot IDs
    const appointments = await db.appointment.findMany({
      where: {
        id: { in: appointmentIds },
        tenantId,
        bookingType: "home_collection",
      },
      include: {
        homeCollectionSlot: true,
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
      // Update home collection slots
      if (slotIds.length > 0) {
        await tx.homeCollectionSlot.updateMany({
          where: {
            id: { in: slotIds },
            tenantId,
          },
          data: {
            phlebotomistId,
          },
        });
      }

      // Update lab orders
      await tx.labOrder.updateMany({
        where: {
          tenantId,
          patientId: { in: patientIds },
          sourceType: "home_collection",
        },
        data: {
          phlebotomistId,
        },
      });
    });

    return { updatedCount: appointments.length };
  }

  /**
   * Update collection status for a home collection appointment
   * Validates state transitions and updates related entities
   * Uses transaction for atomicity
   *
   * Valid transitions:
   * - scheduled → en_route, cancelled
   * - en_route → collected, cancelled
   * - collected → completed, cancelled
   * - completed → (none - terminal state)
   * - cancelled → (none - terminal state)
   *
   * @param tenantId - Tenant identifier
   * @param appointmentId - ID of the appointment to update
   * @param status - New status to set
   * @param metadata - Additional data (barcodeNumber for collected, cancellationReason for cancelled)
   * @returns Updated appointment with details
   * @throws Error if invalid state transition or validation fails
   *
   * Business Logic:
   * - Validates state machine transitions
   * - Requires barcode for "collected" status
   * - Requires cancellation reason for "cancelled" status
   * - Updates appointment, lab order, and slot atomically
   * - Auto-completes route when all appointments terminal
   *
   * Validations:
   * - appointmentId must be provided
   * - status must be valid
   * - State transition must be allowed
   * - Barcode required for collected status
   * - Cancellation reason required for cancelled status
   */
  static async updateCollectionStatus(
    tenantId: string,
    appointmentId: string,
    status: string,
    metadata?: {
      barcodeNumber?: string;
      collectedAt?: Date;
      cancellationReason?: string;
    },
  ): Promise<AppointmentWithDetails> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!appointmentId) {
      throw new Error("Appointment ID is required");
    }

    if (!status) {
      throw new Error("Status is required");
    }

    // Valid statuses
    const validStatuses = [
      "scheduled",
      "en_route",
      "collected",
      "completed",
      "cancelled",
    ];
    if (!validStatuses.includes(status)) {
      throw new Error(
        `Invalid status: ${status}. Must be one of: ${validStatuses.join(", ")}`,
      );
    }

    // Fetch appointment with current status
    const appointment = await db.appointment.findFirst({
      where: {
        id: appointmentId,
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

    if (!appointment) {
      throw new Error("Home collection appointment not found");
    }

    const currentStatus = appointment.status;

    // Validate state transitions
    const transition = validateStateTransition(currentStatus, status);
    if (!transition.valid) {
      throw new Error(
        `Invalid state transition from ${currentStatus} to ${status}. ` +
          `Allowed transitions: ${transition.allowedStatuses.length > 0 ? transition.allowedStatuses.join(", ") : "none (terminal state)"}`,
      );
    }

    // Validate barcode requirement for "collected" status
    if (status === "collected" && !metadata?.barcodeNumber) {
      throw new Error(
        "Barcode number is required when marking appointment as collected",
      );
    }

    // Validate cancellation reason for "cancelled" status
    if (status === "cancelled" && !metadata?.cancellationReason) {
      throw new Error(
        "Cancellation reason is required when marking appointment as cancelled",
      );
    }

    // Prepare update data
    const appointmentUpdateData: any = {
      status,
    };

    // Prepare lab order update data
    const labOrderUpdateData: any = {};

    // Handle status-specific updates
    if (status === "collected") {
      const collectedAt = metadata?.collectedAt || new Date();
      labOrderUpdateData.barcodeNumber = metadata!.barcodeNumber;
      labOrderUpdateData.sampleCollectedAt = collectedAt;
      labOrderUpdateData.status = "collected";
    } else if (status === "completed") {
      labOrderUpdateData.status = "completed";
    } else if (status === "cancelled") {
      appointmentUpdateData.cancellationReason = metadata!.cancellationReason;
      labOrderUpdateData.status = "cancelled";
    }

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update appointment
      await tx.appointment.update({
        where: { id: appointmentId },
        data: appointmentUpdateData,
      });

      // Update lab order if exists
      if (Object.keys(labOrderUpdateData).length > 0) {
        await tx.labOrder.updateMany({
          where: {
            tenantId,
            patientId: appointment.patientId,
            sourceType: "home_collection",
          },
          data: labOrderUpdateData,
        });
      }

      // Check if route should be auto-completed
      if (
        appointment.homeCollectionSlot?.routeId &&
        (status === "collected" || status === "cancelled")
      ) {
        const routeId = appointment.homeCollectionSlot.routeId;

        // Get all appointments in the route
        const routeAppointments = await tx.appointment.findMany({
          where: {
            tenantId,
            bookingType: "home_collection",
            homeCollectionSlot: {
              routeId,
            },
          },
        });

        // Check if all appointments are in terminal state
        const allTerminal = routeAppointments.every(
          (apt) =>
            apt.status === "collected" ||
            apt.status === "cancelled" ||
            apt.status === "completed",
        );

        if (allTerminal) {
          // Update route status to completed
          await tx.homeCollectionSlot.updateMany({
            where: {
              tenantId,
              routeId,
            },
            data: {
              routeStatus: "completed",
            },
          });
        }
      }
    });

    // Fetch and return updated appointment with full details
    const result = await this.getAppointments(tenantId, {
      routeId: appointment.homeCollectionSlot?.routeId || undefined,
    });

    const updatedAppointment = result.appointments.find(
      (apt) => apt.id === appointmentId,
    );
    if (!updatedAppointment) {
      throw new Error("Failed to retrieve updated appointment");
    }

    return updatedAppointment;
  }

  // ==========================================================================
  // HELPER METHODS
  // ==========================================================================

  /**
   * Get user details for notification purposes
   * Returns user information needed to send notifications
   *
   * @param tenantId - Tenant identifier
   * @param userId - ID of the user
   * @returns User details including phone number, or null if not found
   */
  static async getUserForNotification(
    tenantId: string,
    userId: string,
  ): Promise<{
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  } | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const user = await db.user.findFirst({
      where: {
        id: userId,
        tenantId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
      },
    });

    return user;
  }
}
