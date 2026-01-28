import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";

type HomeCollectionSlot = DiagnosticTypes.HomeCollectionSlot;

/**
 * Home collection slot availability information
 */
export interface HomeCollectionAvailability {
  id: string;
  areaCode: string;
  areaName: string;
  timeWindow: string;
  maxCollections: number;
  bookedCount: number;
  availableSlots: number;
  isAvailable: boolean;
}

/**
 * Input for creating home collection slots
 */
export interface HomeCollectionSlotCreateInput {
  areaCode: string;
  areaName: string;
  date: Date;
  timeWindow: string;
  maxCollections: number;
}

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
 * Filters for metrics calculation
 */
export interface MetricsFilters {
  dateRange: { start: Date; end: Date };
  areaCode?: string;
  phlebotomistId?: string;
}

/**
 * Collection efficiency metrics
 */
export interface CollectionMetrics {
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    completed: number;
    cancelled: number;
  };
  areaBreakdown: Array<{
    areaCode: string;
    areaName: string;
    totalCollections: number;
    completedCollections: number;
  }>;
}

/**
 * Service for managing home collection scheduling
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionService {
  /**
   * Get home collection appointments with filtering support
   * @param tenantId - Tenant identifier
   * @param filters - Query filters (date range, area code, status, phlebotomist, etc.)
   * @returns Array of appointments with full details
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
      const startOfDay = new Date(filters.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.date);
      endOfDay.setHours(23, 59, 59, 999);

      where.appointmentDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    } else if (filters.dateRange) {
      // Date range filtering
      const startOfDay = new Date(filters.dateRange.start);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.dateRange.end);
      endOfDay.setHours(23, 59, 59, 999);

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
   * Get available home collection slots for an area
   * @param tenantId - Tenant identifier
   * @param pincode - Pincode/area code
   * @param date - Date to check availability for
   * @returns Array of available slots
   */
  static async getAvailableSlots(
    tenantId: string,
    pincode: string,
    date: Date,
  ): Promise<HomeCollectionAvailability[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Normalize date to start of day for comparison
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const slots = await db.homeCollectionSlot.findMany({
      where: {
        tenantId,
        areaCode: pincode,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        isActive: true,
      },
      orderBy: {
        timeWindow: "asc",
      },
    });

    return slots.map((slot) => ({
      id: slot.id,
      areaCode: slot.areaCode,
      areaName: slot.areaName,
      timeWindow: slot.timeWindow,
      maxCollections: slot.maxCollections,
      bookedCount: slot.bookedCount,
      availableSlots: slot.maxCollections - slot.bookedCount,
      isAvailable: slot.bookedCount < slot.maxCollections,
    }));
  }

  /**
   * Check if home collection is available for a pincode
   * @param tenantId - Tenant identifier
   * @param pincode - Pincode to check
   * @param date - Date to check
   * @returns True if available, false otherwise
   */
  static async checkAvailability(
    tenantId: string,
    pincode: string,
    date: Date,
  ): Promise<boolean> {
    const slots = await this.getAvailableSlots(tenantId, pincode, date);
    return slots.some((slot) => slot.isAvailable);
  }

  /**
   * Book a home collection slot
   * @param tenantId - Tenant identifier
   * @param slotId - ID of the slot to book
   * @returns Updated slot
   * @throws Error if slot not found or fully booked
   */
  static async bookSlot(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const slot = await db.homeCollectionSlot.findUnique({
      where: { id: slotId },
    });

    if (!slot) {
      throw new Error("Home collection slot not found");
    }

    if (slot.bookedCount >= slot.maxCollections) {
      throw new Error("Home collection slot is fully booked");
    }

    return db.homeCollectionSlot.update({
      where: { id: slotId },
      data: {
        bookedCount: { increment: 1 },
      },
    });
  }

  /**
   * Release a home collection slot (when appointment cancelled)
   * @param tenantId - Tenant identifier
   * @param slotId - ID of the slot to release
   * @returns Updated slot
   */
  static async releaseSlot(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.homeCollectionSlot.update({
      where: { id: slotId },
      data: {
        bookedCount: { decrement: 1 },
      },
    });
  }

  /**
   * Create home collection slots for a date range
   * @param tenantId - Tenant identifier
   * @param input - Array of slot configurations
   * @returns Created slots
   */
  static async createSlots(
    tenantId: string,
    input: HomeCollectionSlotCreateInput[],
  ): Promise<HomeCollectionSlot[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate no duplicates
    for (const slot of input) {
      const existing = await db.homeCollectionSlot.findUnique({
        where: {
          tenantId_areaCode_date_timeWindow: {
            tenantId,
            areaCode: slot.areaCode,
            date: slot.date,
            timeWindow: slot.timeWindow,
          },
        },
      });

      if (existing) {
        throw new Error(
          `Home collection slot already exists for ${slot.areaCode} on ${slot.date.toISOString()} at ${slot.timeWindow}`,
        );
      }
    }

    // Create all slots
    await db.homeCollectionSlot.createMany({
      data: input.map((slot) => ({
        tenantId,
        areaCode: slot.areaCode,
        areaName: slot.areaName,
        date: slot.date,
        timeWindow: slot.timeWindow,
        maxCollections: slot.maxCollections,
      })),
    });

    // Return created slots
    return db.homeCollectionSlot.findMany({
      where: {
        tenantId,
        date: input[0].date,
        areaCode: input[0].areaCode,
      },
      orderBy: {
        timeWindow: "asc",
      },
    });
  }

  /**
   * Get home collection slot by ID
   * @param tenantId - Tenant identifier
   * @param slotId - ID of the slot
   * @returns Slot or null if not found
   */
  static async findById(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.homeCollectionSlot.findFirst({
      where: {
        id: slotId,
        tenantId,
      },
    });
  }

  /**
   * Find home collection slots with enhanced filtering
   *
   * @param tenantId - Tenant identifier
   * @param filters - Query filters (date, area codes, area IDs, time windows, status, capacity threshold)
   * @returns Array of home collection slots
   *
   * Business Logic:
   * - Status calculation: available (0-30%), partial (31-99%), full (100%)
   * - Capacity threshold format: "operator:value" (e.g., "gte:50", "lt:80")
   * - Multiple filters are combined with AND logic
   *
   * Validations:
   * - Date must be valid ISO date string
   * - Capacity threshold operator must be one of: lt, lte, gt, gte
   * - Capacity threshold value must be 0-100
   */
  static async findSlots(
    tenantId: string,
    filters: {
      date?: string;
      areaCode?: string;
      areaIds?: string[];
      timeWindows?: string[];
      status?: "available" | "partial" | "full";
      capacityThreshold?: {
        operator: "lt" | "lte" | "gt" | "gte";
        value: number;
      };
    },
  ): Promise<HomeCollectionSlot[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const where: any = { tenantId };

    // Date filtering
    if (filters.date) {
      // Parse date to start/end of day range
      const queryDate = new Date(filters.date);
      // Ensure valid date
      if (!isNaN(queryDate.getTime())) {
        const startOfDay = new Date(queryDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(queryDate.setHours(23, 59, 59, 999));
        where.date = {
          gte: startOfDay,
          lte: endOfDay,
        };
      }
    }

    // Area code filtering (pincode)
    if (filters.areaCode) {
      where.areaCode = filters.areaCode;
    }

    // Area IDs filtering (multiple area codes)
    if (filters.areaIds && filters.areaIds.length > 0) {
      where.areaCode = {
        in: filters.areaIds,
      };
    }

    // Time window filtering
    if (filters.timeWindows && filters.timeWindows.length > 0) {
      where.timeWindow = {
        in: filters.timeWindows,
      };
    }

    // Fetch all slots matching basic filters
    const slots = await db.homeCollectionSlot.findMany({
      where,
      orderBy: [{ date: "asc" }, { timeWindow: "asc" }],
    });

    // Apply client-side filtering for status and capacity threshold
    // (These require calculated fields that aren't in the database)
    let filteredSlots = slots;

    // Status filtering (based on booking percentage)
    if (filters.status) {
      filteredSlots = filteredSlots.filter((slot) => {
        const bookingPercentage =
          slot.maxCollections > 0
            ? (slot.bookedCount / slot.maxCollections) * 100
            : 0;

        switch (filters.status) {
          case "available":
            return bookingPercentage >= 0 && bookingPercentage <= 30;
          case "partial":
            return bookingPercentage > 30 && bookingPercentage < 100;
          case "full":
            return bookingPercentage === 100;
          default:
            return true;
        }
      });
    }

    // Capacity threshold filtering
    if (filters.capacityThreshold) {
      const { operator, value } = filters.capacityThreshold;
      filteredSlots = filteredSlots.filter((slot) => {
        const bookingPercentage =
          slot.maxCollections > 0
            ? (slot.bookedCount / slot.maxCollections) * 100
            : 0;

        switch (operator) {
          case "lt":
            return bookingPercentage < value;
          case "lte":
            return bookingPercentage <= value;
          case "gt":
            return bookingPercentage > value;
          case "gte":
            return bookingPercentage >= value;
          default:
            return true;
        }
      });
    }

    return filteredSlots;
  }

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
    const routeId = `ROUTE-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    // Calculate estimated start and end times
    // Assume 30 minutes per collection + 15 minutes travel time between locations
    const minutesPerCollection = 30;
    const travelTimeMinutes = 15;
    const totalMinutes =
      appointments.length * minutesPerCollection +
      (appointments.length - 1) * travelTimeMinutes;

    // Parse time window to get start time (e.g., "09:00-11:00" -> "09:00")
    const [startTimeStr] = timeWindow.split("-");
    const [hours, minutes] = startTimeStr.trim().split(":").map(Number);

    const estimatedStartTime = new Date(appointments[0].appointmentDate);
    estimatedStartTime.setHours(hours, minutes, 0, 0);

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
    const result = await this.getAppointments(tenantId, {
      routeId,
    });

    return {
      routeId,
      appointments: result.appointments,
    };
  }

  /**
   * Update collection status for a home collection appointment
   * Validates state transitions and updates related entities
   * Uses transaction for atomicity
   *
   * Valid transitions:
   * - scheduled → en_route
   * - en_route → collected
   * - collected → completed
   * - any state → cancelled
   *
   * @param tenantId - Tenant identifier
   * @param appointmentId - ID of the appointment to update
   * @param status - New status to set
   * @param metadata - Additional data (barcodeNumber for collected, cancellationReason for cancelled)
   * @returns Updated appointment with details
   * @throws Error if invalid state transition or validation fails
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
    const validTransitions: Record<string, string[]> = {
      scheduled: ["en_route", "cancelled"],
      en_route: ["collected", "cancelled"],
      collected: ["completed", "cancelled"],
      completed: [], // Terminal state
      cancelled: [], // Terminal state
    };

    const allowedNextStatuses = validTransitions[currentStatus] || [];
    if (!allowedNextStatuses.includes(status)) {
      throw new Error(
        `Invalid state transition from ${currentStatus} to ${status}. ` +
          `Allowed transitions: ${allowedNextStatuses.length > 0 ? allowedNextStatuses.join(", ") : "none (terminal state)"}`,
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

  /**
   * Submit collected samples to the lab
   * Updates LabOrder.status to "collected" and records submission timestamp
   * Generates submission receipt with barcodes
   * Uses transaction for atomicity
   *
   * Note: The current schema doesn't have submittedAt and submissionId fields.
   * This implementation uses queueJoinedAt as a proxy for submission timestamp
   * and returns a generated submissionId for the receipt.
   *
   * @param tenantId - Tenant identifier
   * @param labOrderIds - Array of lab order IDs to submit
   * @returns Submission details including submission ID, count, and sample list
   * @throws Error if no lab orders provided or validation fails
   */
  static async submitSamples(
    tenantId: string,
    labOrderIds: string[],
  ): Promise<{
    submissionId: string;
    count: number;
    samples: Array<{
      orderNumber: string;
      barcodeNumber: string;
      patientName: string;
      tests: string[];
    }>;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!labOrderIds || labOrderIds.length === 0) {
      throw new Error("No lab orders provided for submission");
    }

    // Fetch lab orders with patient and test details
    const labOrders = await db.labOrder.findMany({
      where: {
        id: { in: labOrderIds },
        tenantId,
        sourceType: "home_collection",
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    if (labOrders.length === 0) {
      throw new Error("No valid home collection lab orders found");
    }

    if (labOrders.length !== labOrderIds.length) {
      throw new Error(
        `Only ${labOrders.length} of ${labOrderIds.length} lab orders found`,
      );
    }

    // Validate all lab orders have barcodes (must be collected first)
    const ordersWithoutBarcodes = labOrders.filter(
      (order) => !order.barcodeNumber,
    );
    if (ordersWithoutBarcodes.length > 0) {
      throw new Error(
        `Cannot submit samples without barcodes. ${ordersWithoutBarcodes.length} order(s) missing barcodes. ` +
          `Samples must be marked as collected before submission.`,
      );
    }

    // Generate unique submission ID for the receipt
    const submissionId = `SUB-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const submissionTimestamp = new Date();

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update lab orders to "collected" status
      // Use queueJoinedAt to record submission timestamp (proxy field)
      await tx.labOrder.updateMany({
        where: {
          id: { in: labOrderIds },
          tenantId,
        },
        data: {
          status: "collected",
          queueJoinedAt: submissionTimestamp,
        },
      });
    });

    // Prepare submission receipt
    const samples = labOrders.map((order) => ({
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber!,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      tests: order.items.map((item) => item.name),
    }));

    return {
      submissionId,
      count: labOrders.length,
      samples,
    };
  }

  /**
   * Receive a sample at the lab
   * Validates barcode exists and is submitted
   * Prevents duplicate reception (idempotence)
   * Updates SampleTracking (receivedAt, receivedBy, status)
   * Updates LabOrder.status to "processing" and LabOrder.sampleReceivedAt
   * Uses transaction for atomicity
   *
   * @param tenantId - Tenant identifier
   * @param barcodeNumber - Barcode number of the sample to receive
   * @param receivedBy - User ID of the lab staff receiving the sample
   * @returns Sample tracking details
   * @throws Error if barcode not found, not submitted, or already received
   */
  static async receiveSample(
    tenantId: string,
    barcodeNumber: string,
    receivedBy: string,
  ): Promise<{
    id: string;
    barcodeNumber: string;
    orderNumber: string;
    patientName: string;
    tests: string[];
    receivedAt: Date;
    status: string;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (!barcodeNumber) {
      throw new Error("Barcode number is required");
    }

    if (!receivedBy) {
      throw new Error("Received by user ID is required");
    }

    // Find the lab order by barcode
    const labOrder = await db.labOrder.findFirst({
      where: {
        tenantId,
        barcodeNumber,
        sourceType: "home_collection",
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!labOrder) {
      throw new Error(`Sample with barcode ${barcodeNumber} not found`);
    }

    // Validate sample has been submitted (status should be "collected")
    if (labOrder.status !== "collected") {
      throw new Error(
        `Sample with barcode ${barcodeNumber} has not been submitted yet. ` +
          `Current status: ${labOrder.status}. Samples must be submitted before reception.`,
      );
    }

    // Check if sample has already been received (idempotence)
    if (labOrder.sampleReceivedAt) {
      throw new Error(
        `Sample with barcode ${barcodeNumber} has already been received at ${labOrder.sampleReceivedAt.toISOString()}`,
      );
    }

    const receivedAt = new Date();

    // Use transaction to ensure atomicity
    await db.$transaction(async (tx) => {
      // Update lab order status to "processing" and record reception timestamp
      await tx.labOrder.update({
        where: {
          id: labOrder.id,
        },
        data: {
          status: "processing",
          sampleReceivedAt: receivedAt,
        },
      });

      // Check if SampleTracking record exists for this barcode
      const existingSampleTracking = await tx.sampleTracking.findUnique({
        where: {
          barcodeNumber,
        },
      });

      if (existingSampleTracking) {
        // Update existing SampleTracking record
        await tx.sampleTracking.update({
          where: {
            barcodeNumber,
          },
          data: {
            receivedAt,
            receivedBy,
            status: "received",
          },
        });
      } else {
        // Create new SampleTracking record
        await tx.sampleTracking.create({
          data: {
            tenantId,
            orderId: labOrder.id,
            barcodeNumber,
            sampleType: "blood", // Default for home collection
            collectedAt: labOrder.sampleCollectedAt,
            collectedBy: labOrder.phlebotomistId,
            receivedAt,
            receivedBy,
            status: "received",
          },
        });
      }
    });

    // Return sample details
    return {
      id: labOrder.id,
      barcodeNumber: labOrder.barcodeNumber!,
      orderNumber: labOrder.orderNumber,
      patientName: `${labOrder.patient.firstName} ${labOrder.patient.lastName}`,
      tests: labOrder.items.map((item) => item.name),
      receivedAt,
      status: "received",
    };
  }

  /**
   * Get collection efficiency metrics
   * Calculates total, completed, cancelled collections
   * Calculates cancellation rate, average collections per route, average time per collection
   * Groups by status, phlebotomist, and area
   * Applies date range and filter criteria
   *
   * @param tenantId - Tenant identifier
   * @param filters - Metrics filters (date range required, area code and phlebotomist optional)
   * @returns Collection metrics with breakdowns
   * @throws Error if date range not provided
   */
  static async getMetrics(
    tenantId: string,
    filters: MetricsFilters,
  ): Promise<CollectionMetrics> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate inputs
    if (
      !filters.dateRange ||
      !filters.dateRange.start ||
      !filters.dateRange.end
    ) {
      throw new Error("Date range is required for metrics calculation");
    }

    // Normalize date range to start/end of day
    const startOfDay = new Date(filters.dateRange.start);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(filters.dateRange.end);
    endOfDay.setHours(23, 59, 59, 999);

    // Build where clause for appointments
    const where: any = {
      tenantId,
      bookingType: "home_collection",
      appointmentDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    // Apply area code filter
    if (filters.areaCode) {
      where.collectionPincode = filters.areaCode;
    }

    // Apply phlebotomist filter (via homeCollectionSlot)
    if (filters.phlebotomistId) {
      where.homeCollectionSlot = {
        phlebotomistId: filters.phlebotomistId,
      };
    }

    // Fetch all appointments in the date range with filters
    const appointments = await db.appointment.findMany({
      where,
      include: {
        homeCollectionSlot: {
          select: {
            id: true,
            areaCode: true,
            areaName: true,
            routeId: true,
            phlebotomistId: true,
          },
        },
      },
    });

    // Fetch lab orders for these appointments to get timing data
    const patientIds = appointments.map((apt) => apt.patientId);
    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        patientId: { in: patientIds },
        sourceType: "home_collection",
      },
      select: {
        id: true,
        patientId: true,
        phlebotomistId: true,
        sampleCollectedAt: true,
        sampleReceivedAt: true,
        status: true,
      },
    });

    // Create a map of patientId -> labOrder for quick lookup
    const labOrderMap = new Map(
      labOrders.map((order) => [order.patientId, order]),
    );

    // Calculate total collections
    const totalCollections = appointments.length;

    // Calculate status breakdown
    const statusBreakdown = {
      scheduled: 0,
      en_route: 0,
      collected: 0,
      completed: 0,
      cancelled: 0,
    };

    appointments.forEach((apt) => {
      const status = apt.status as keyof typeof statusBreakdown;
      if (status in statusBreakdown) {
        statusBreakdown[status]++;
      }
    });

    // Calculate completed and cancelled collections
    const completedCollections =
      statusBreakdown.collected + statusBreakdown.completed;
    const cancelledCollections = statusBreakdown.cancelled;

    // Calculate cancellation rate
    const cancellationRate =
      totalCollections > 0
        ? (cancelledCollections / totalCollections) * 100
        : 0;

    // Calculate average collections per route
    const uniqueRoutes = new Set(
      appointments
        .map((apt) => apt.homeCollectionSlot?.routeId)
        .filter(
          (routeId): routeId is string =>
            routeId !== null && routeId !== undefined,
        ),
    );
    const routeCount = uniqueRoutes.size;
    const averageCollectionsPerRoute =
      routeCount > 0 ? totalCollections / routeCount : 0;

    // Calculate average time per collection
    // Time = sampleReceivedAt - sampleCollectedAt (in minutes)
    let totalCollectionTime = 0;
    let collectionsWithTime = 0;

    labOrders.forEach((order) => {
      if (order.sampleCollectedAt && order.sampleReceivedAt) {
        const collectedTime = new Date(order.sampleCollectedAt).getTime();
        const receivedTime = new Date(order.sampleReceivedAt).getTime();
        const timeDiff = receivedTime - collectedTime;
        if (timeDiff > 0) {
          totalCollectionTime += timeDiff;
          collectionsWithTime++;
        }
      }
    });

    const averageTimePerCollection =
      collectionsWithTime > 0
        ? totalCollectionTime / collectionsWithTime / (1000 * 60) // Convert to minutes
        : 0;

    // Calculate phlebotomist performance
    const phlebotomistMap = new Map<
      string,
      {
        collectionsCompleted: number;
        totalTime: number;
        collectionsWithTime: number;
      }
    >();

    appointments.forEach((apt) => {
      const phlebotomistId = apt.homeCollectionSlot?.phlebotomistId;
      if (
        phlebotomistId &&
        (apt.status === "collected" || apt.status === "completed")
      ) {
        if (!phlebotomistMap.has(phlebotomistId)) {
          phlebotomistMap.set(phlebotomistId, {
            collectionsCompleted: 0,
            totalTime: 0,
            collectionsWithTime: 0,
          });
        }
        const stats = phlebotomistMap.get(phlebotomistId)!;
        stats.collectionsCompleted++;

        // Add timing data if available
        const labOrder = labOrderMap.get(apt.patientId);
        if (labOrder?.sampleCollectedAt && labOrder?.sampleReceivedAt) {
          const collectedTime = new Date(labOrder.sampleCollectedAt).getTime();
          const receivedTime = new Date(labOrder.sampleReceivedAt).getTime();
          const timeDiff = receivedTime - collectedTime;
          if (timeDiff > 0) {
            stats.totalTime += timeDiff;
            stats.collectionsWithTime++;
          }
        }
      }
    });

    // Fetch phlebotomist names
    const phlebotomistIds = Array.from(phlebotomistMap.keys());
    const phlebotomists = await db.user.findMany({
      where: {
        id: { in: phlebotomistIds },
        tenantId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    });

    const phlebotomistNameMap = new Map(
      phlebotomists.map((p) => [p.id, `${p.firstName} ${p.lastName}`]),
    );

    const phlebotomistPerformance = Array.from(phlebotomistMap.entries()).map(
      ([phlebotomistId, stats]) => ({
        phlebotomistId,
        name: phlebotomistNameMap.get(phlebotomistId) || "Unknown",
        collectionsCompleted: stats.collectionsCompleted,
        averageTime:
          stats.collectionsWithTime > 0
            ? stats.totalTime / stats.collectionsWithTime / (1000 * 60) // Convert to minutes
            : 0,
      }),
    );

    // Calculate area breakdown
    const areaMap = new Map<
      string,
      {
        areaName: string;
        totalCollections: number;
        completedCollections: number;
      }
    >();

    appointments.forEach((apt) => {
      const areaCode = apt.homeCollectionSlot?.areaCode;
      const areaName = apt.homeCollectionSlot?.areaName;
      if (areaCode && areaName) {
        if (!areaMap.has(areaCode)) {
          areaMap.set(areaCode, {
            areaName,
            totalCollections: 0,
            completedCollections: 0,
          });
        }
        const stats = areaMap.get(areaCode)!;
        stats.totalCollections++;
        if (apt.status === "collected" || apt.status === "completed") {
          stats.completedCollections++;
        }
      }
    });

    const areaBreakdown = Array.from(areaMap.entries()).map(
      ([areaCode, stats]) => ({
        areaCode,
        areaName: stats.areaName,
        totalCollections: stats.totalCollections,
        completedCollections: stats.completedCollections,
      }),
    );

    return {
      totalCollections,
      completedCollections,
      cancelledCollections,
      cancellationRate: Math.round(cancellationRate * 100) / 100, // Round to 2 decimal places
      averageCollectionsPerRoute:
        Math.round(averageCollectionsPerRoute * 100) / 100,
      averageTimePerCollection:
        Math.round(averageTimePerCollection * 100) / 100,
      phlebotomistPerformance,
      statusBreakdown,
      areaBreakdown,
    };
  }

  /**
   * Get pending samples for a phlebotomist
   * Returns samples that have been collected but not yet submitted to the lab
   *
   * @param tenantId - Tenant identifier
   * @param phlebotomistId - ID of the phlebotomist
   * @returns Array of pending samples
   */
  static async getPendingSamples(
    tenantId: string,
    phlebotomistId: string,
  ): Promise<
    Array<{
      id: string;
      orderNumber: string;
      barcodeNumber: string | null;
      patientName: string;
      collectedAt: Date | null;
      tests: string[];
    }>
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        sourceType: "home_collection",
        phlebotomistId,
        status: "collected",
        sampleCollectedAt: { not: null },
        queueJoinedAt: null, // Not yet submitted (using queueJoinedAt as proxy for submittedAt)
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        sampleCollectedAt: "desc",
      },
    });

    return labOrders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      collectedAt: order.sampleCollectedAt,
      tests: order.items.map((item) => item.name),
    }));
  }

  /**
   * Get submitted samples that haven't been received yet
   * Returns samples that have been submitted to the lab but not yet received
   *
   * @param tenantId - Tenant identifier
   * @returns Array of submitted samples
   */
  static async getSubmittedSamples(tenantId: string): Promise<
    Array<{
      id: string;
      orderNumber: string;
      barcodeNumber: string | null;
      patientName: string;
      submittedAt: Date | null;
      tests: string[];
    }>
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        sourceType: "home_collection",
        status: "collected",
        queueJoinedAt: { not: null }, // Submitted (using queueJoinedAt as proxy for submittedAt)
        sampleReceivedAt: null, // Not yet received
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        queueJoinedAt: "desc",
      },
    });

    return labOrders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      barcodeNumber: order.barcodeNumber,
      patientName: `${order.patient.firstName} ${order.patient.lastName}`,
      submittedAt: order.queueJoinedAt,
      tests: order.items.map((item) => item.name),
    }));
  }

  /**
   * Bulk generate home collection slots for multiple areas and time windows
   * Fetches serviceable area details and creates slots for each area/time combination
   *
   * @param tenantId - Tenant identifier
   * @param data - Bulk generation data (areaIds, date, timeWindows, maxCollections)
   * @returns Created count, skipped count, and error details
   *
   * Business Logic:
   * - Fetches active serviceable areas for provided IDs
   * - Creates slots for each area and time window combination
   * - Handles duplicate slot errors gracefully (skips existing)
   * - Reports missing/inactive areas as errors
   *
   * Validations:
   * - Areas must exist and be active
   * - Duplicate slots are skipped (not treated as errors)
   */
  static async bulkGenerateSlots(
    tenantId: string,
    data: {
      areaIds: string[];
      date: string;
      timeWindows: string[];
      maxCollections: number;
    },
  ): Promise<{
    created: number;
    skipped: number;
    errors: Array<{ areaId: string; error: string }>;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch serviceable areas
    const areas = await db.serviceableArea.findMany({
      where: {
        id: { in: data.areaIds },
        tenantId,
        isActive: true,
      },
    });

    // Track results
    const response = {
      created: 0,
      skipped: 0,
      errors: [] as Array<{ areaId: string; error: string }>,
    };

    // Validate all areas were found
    const foundAreaIds = new Set(areas.map((a) => a.id));
    const missingAreaIds = data.areaIds.filter((id) => !foundAreaIds.has(id));

    if (missingAreaIds.length > 0) {
      missingAreaIds.forEach((areaId) => {
        response.errors.push({
          areaId,
          error: "Area not found or inactive",
        });
      });
    }

    // Create slots for each area and time window combination
    const slotDate = new Date(data.date);

    for (const area of areas) {
      for (const timeWindow of data.timeWindows) {
        try {
          // Use existing createSlots method
          await this.createSlots(tenantId, [
            {
              areaCode: area.pincode,
              areaName: area.areaName,
              date: slotDate,
              timeWindow,
              maxCollections: data.maxCollections,
            },
          ]);

          response.created++;
        } catch (error) {
          // Handle duplicate slot errors gracefully (skip existing, don't fail)
          if (
            error instanceof Error &&
            error.message.includes("already exists")
          ) {
            response.skipped++;
          } else {
            response.errors.push({
              areaId: area.id,
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }
      }
    }

    return response;
  }

  /**
   * Bulk update home collection slots
   * Updates maxCollections and/or isActive for multiple slots
   * Uses transaction for atomicity
   * 
   * @param tenantId - Tenant identifier
   * @param slotIds - Array of slot IDs to update
   * @param updates - Update data (maxCollections and/or isActive)
   * @returns Updated count and error details
   * 
   * Business Logic:
   * - Validates maxCollections >= bookedCount for each slot
   * - Uses database transaction for atomicity
   * - Skips invalid slots and reports errors
   * 
   * Validations:
   * - Slot must exist and belong to tenant
  /**
   * Find a single home collection slot by ID
   * 
   * @param tenantId - Tenant ID
   * @param slotId - Slot ID
   * @returns Slot or null if not found
   */
  static async findSlotById(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const slot = await db.homeCollectionSlot.findFirst({
      where: {
        id: slotId,
        tenantId,
      },
    });

    return slot;
  }

  /**
   * Update a single home collection slot
   *
   * @param tenantId - Tenant ID
   * @param slotId - Slot ID
   * @param updates - Fields to update
   * @returns Updated slot
   */
  static async updateSlot(
    tenantId: string,
    slotId: string,
    updates: {
      maxCollections?: number;
      isActive?: boolean;
    },
  ): Promise<HomeCollectionSlot> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const updatedSlot = await db.homeCollectionSlot.update({
      where: {
        id: slotId,
        tenantId,
      },
      data: updates,
    });

    return updatedSlot;
  }
}
