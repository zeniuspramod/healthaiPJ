import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityService } from "./capacity-service";
import { HomeCollectionService } from "./home-collection-service";

/**
 * Unified Appointment Service
 * Handles all appointment types: walk-in, scheduled, home collection
 * Supports both staff and patient self-scheduling
 * Following ADR-001: All database access through service layer
 */
export class UnifiedAppointmentService {
  /**
   * Create appointment with flexible requirements
   * Supports staff and patient self-scheduling
   */
  static async createAppointment(
    tenantId: string,
    data: {
      // Required
      patientId: string;
      bookingType: "walk_in" | "scheduled" | "home_collection";
      appointmentDate: Date;
      appointmentTime: string;
      serviceType: string;
      capacityBlockId?: string; // Required for capacity-based scheduling (Optional for Home Collection)

      // Optional
      bookingSource?: "staff" | "patient_portal" | "mobile_app";
      tests?: Array<{ testId: string; testType: string; price: number }>;
      payment?: { amount: number; method: string };
      homeCollectionSlotId?: string;
      collectionAddress?: string;
      collectionPincode?: string;
      collectionLandmark?: string;
      patientNotes?: string;
      patientPhone?: string;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate: Walk-in MUST have payment
    if (data.bookingType === "walk_in" && !data.payment) {
      throw new Error("Walk-in appointments require full payment");
    }

    // Validate: Clinic appointments MUST have capacity block
    if (
      ["scheduled", "walk_in"].includes(data.bookingType) &&
      !data.capacityBlockId
    ) {
      throw new Error("Capacity Block ID is required for clinic appointments");
    }

    // Calculate amounts
    const totalAmount = data.tests
      ? data.tests.reduce((sum, t) => sum + t.price, 0)
      : null;

    const advanceAmount = data.payment?.amount || 0;
    const paidAmount = advanceAmount;
    const balanceAmount = totalAmount ? totalAmount - paidAmount : null;

    // Determine payment status
    let paymentStatus = "PENDING";
    if (paidAmount > 0 && paidAmount < (totalAmount || 0)) {
      paymentStatus = "PARTIAL";
    } else if (paidAmount >= (totalAmount || 0) && totalAmount) {
      paymentStatus = "PAID";
    }

    // Determine payment timing
    let paymentTiming = "on_service";
    if (data.bookingType === "walk_in") {
      paymentTiming = "advance";
    } else if (data.payment && data.payment.amount > 0) {
      paymentTiming = "advance";
    }

    // Calculate capacity weight from tests
    const capacityWeight = data.tests
      ? data.tests.reduce((sum, t) => sum + 1, 0) // Default weight of 1 per test
      : 1;

    // Generate appointment number
    const appointmentNumber = await this.generateAppointmentNumber(
      db,
      tenantId,
    );

    // Create appointment
    const appointment = await db.appointment.create({
      data: {
        tenantId,
        appointmentNumber,
        patientId: data.patientId,
        patientPhone: data.patientPhone,
        bookingType: data.bookingType,
        appointmentDate: data.appointmentDate,
        appointmentTime: data.appointmentTime,
        serviceType: data.serviceType,
        bookingSource: data.bookingSource || "staff",
        testsConfirmed: !!data.tests && data.tests.length > 0,
        paymentRequired: data.bookingType === "walk_in" || !!data.payment,
        patientNotes: data.patientNotes,
        totalAmount,
        advanceAmount,
        paidAmount,
        balanceAmount,
        paymentStatus,
        paymentTiming,
        status: "scheduled",
        capacityBlockId: data.capacityBlockId,
        capacityWeight,
        homeCollectionSlotId: data.homeCollectionSlotId,
        collectionAddress: data.collectionAddress,
        collectionPincode: data.collectionPincode,
        collectionLandmark: data.collectionLandmark,
      },
      include: {
        patient: true,
      },
    });

    // Reserve capacity using CapacityService
    if (data.capacityBlockId) {
      try {
        await CapacityService.reserveCapacity(
          tenantId,
          data.capacityBlockId,
          capacityWeight,
        );
      } catch (error: any) {
        // If capacity reservation fails, delete the appointment
        await db.appointment.delete({ where: { id: appointment.id } });
        throw error;
      }
    }

    // Book home collection slot if provided
    if (data.homeCollectionSlotId) {
      await HomeCollectionService.bookSlot(tenantId, data.homeCollectionSlotId);
    }

    // Create LabOrder with test items if tests are provided
    if (data.tests && data.tests.length > 0) {
      const { LabOrderService } = await import("./lab-order-service");

      // Separate tests and packages
      const testItems = data.tests.filter((t) => t.testType === "test");
      const packageItems = data.tests.filter((t) => t.testType === "package");

      // Fetch test names from database
      const testIds = testItems.map((t) => t.testId);
      const packageIds = packageItems.map((t) => t.testId);

      const labTests =
        testIds.length > 0
          ? await db.labTest.findMany({
              where: {
                id: { in: testIds },
                tenantId,
              },
              select: {
                id: true,
                name: true,
              },
            })
          : [];

      const testPackages =
        packageIds.length > 0
          ? await db.testPackage.findMany({
              where: {
                id: { in: packageIds },
                tenantId,
              },
              select: {
                id: true,
                name: true,
              },
            })
          : [];

      // Create maps for quick lookup
      const testNameMap = new Map(labTests.map((t) => [t.id, t.name]));
      const packageNameMap = new Map(testPackages.map((p) => [p.id, p.name]));

      // Map bookingType to sourceType
      // "scheduled" and "walk_in" both map to "walk_in" sourceType (clinic-based)
      // "home_collection" maps to "home_collection" sourceType
      const sourceType =
        data.bookingType === "home_collection" ? "home_collection" : "walk_in";

      await LabOrderService.createOrder(tenantId, {
        patientId: data.patientId,
        sourceType: sourceType,
        collectionMode:
          data.bookingType === "home_collection"
            ? "home_collection"
            : "walk_in",
        items: data.tests.map((test) => {
          if (test.testType === "package") {
            return {
              itemType: "package" as const,
              packageId: test.testId,
              name: packageNameMap.get(test.testId) || "Unknown Package",
              price: test.price,
            };
          } else {
            return {
              itemType: "test" as const,
              testId: test.testId,
              name: testNameMap.get(test.testId) || "Unknown Test",
              price: test.price,
            };
          }
        }),
        collectionAddress: data.collectionAddress,
        collectionDate: data.appointmentDate,
        collectionTimeSlot: data.appointmentTime,
        // Set checkedInAt for walk-in appointments (already at center)
        checkedInAt: data.bookingType === "walk_in" ? new Date() : undefined,
        // Set queueJoinedAt for walk-in appointments
        queueJoinedAt: data.bookingType === "walk_in" ? new Date() : undefined,
      });
    }

    return appointment;
  }

  /**
   * Get available slots without test information (Voice Agent)
   * Returns all capacity blocks for a service type and date
   * Use when test is not yet known (e.g., voice agent initial query)
   */
  static async getAvailableSlotsGeneric(
    tenantId: string,
    serviceType: "lab" | "imaging" | "consultation",
    date: Date,
    doctorId?: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // For consultations, we might want different logic
    // For now, treat all service types uniformly with capacity blocks

    // Get capacity blocks for the service type
    const capacityBlocks = await CapacityService.getAvailableCapacity(
      tenantId,
      serviceType === "consultation" ? "lab" : serviceType, // Map consultation to lab for now
      date,
    );

    // Transform to simple slot format
    return capacityBlocks
      .filter((block) => block.availableCapacity > 0)
      .map((block) => {
        const [startTime, endTime] = block.hourBlock.split("-");
        return {
          id: block.id,
          time: startTime.trim(),
          hourBlock: block.hourBlock,
          available: true,
          capacityBlockId: block.id,
          remainingCapacity: block.availableCapacity,
          maxCapacity: block.totalCapacity,
        };
      });
  }

  /**
   * Get available slots for a specific test
   * Respects test constraints (fasting, duration, timing)
   */
  static async getAvailableSlotsForTest(
    tenantId: string,
    testId: string,
    testType: string,
    date: Date,
  ) {
    // Import services dynamically to avoid circular dependencies
    const { LabTestService } = await import("./lab-test-service");
    const { ImagingServiceService } = await import("./imaging-service-service");

    // 1. Get test constraints from LabTest or ImagingService model
    const constraint =
      testType === "lab"
        ? await LabTestService.getSchedulingConstraints(tenantId, testId)
        : await ImagingServiceService.getSchedulingConstraints(
            tenantId,
            testId,
          );

    // 2. Get ACTUAL capacity blocks from CapacityService (single query)
    const capacityBlocks = await CapacityService.getAvailableCapacity(
      tenantId,
      testType,
      date,
    );

    // 3. Filter by test constraints (in memory - fast)
    const availableSlots = capacityBlocks.filter((block) => {
      // Morning only check (fasting tests)
      if (constraint?.morningOnly) {
        const hour = parseInt(block.hourBlock.split(":")[0]);
        if (hour >= 12) return false;
      }

      // Capacity check
      if (block.availableCapacity < (constraint?.capacityWeight || 1)) {
        return false;
      }

      return block.isAvailable;
    });

    // 4. Transform to expected format
    return availableSlots.map((block) => ({
      time: block.hourBlock.split("-")[0].trim(),
      hourBlock: block.hourBlock,
      available: true,
      capacityBlockId: block.id,
      testingDuration: constraint?.testingDuration,
      capacityNeeded: constraint?.capacityWeight || 1,
      remainingCapacity: block.availableCapacity,
    }));
  }

  /**
   * Generate appointment number with timestamp to avoid race conditions
   */
  private static async generateAppointmentNumber(
    db: any,
    tenantId: string,
  ): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const timestamp = now.getTime().toString().slice(-6); // Last 6 digits of timestamp

    // Use timestamp-based number to avoid race conditions
    return `APT-${year}${month}${day}-${timestamp}`;
  }

  /**
   * Reschedule appointment with capacity management
   */
  static async rescheduleAppointment(
    tenantId: string,
    appointmentId: string,
    newCapacityBlockId: string,
    newDate: Date,
    newTime: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get current appointment
    const currentAppointment = await db.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!currentAppointment) {
      throw new Error("Appointment not found");
    }

    // Validate new capacity block
    const newCapacityBlock = await db.capacityBlock.findUnique({
      where: { id: newCapacityBlockId },
    });

    if (!newCapacityBlock) {
      throw new Error("New capacity block not found");
    }

    if (
      newCapacityBlock.availableCapacity < currentAppointment.capacityWeight
    ) {
      throw new Error(
        `Insufficient capacity. Required: ${currentAppointment.capacityWeight}, Available: ${newCapacityBlock.availableCapacity}`,
      );
    }

    // Release old capacity using CapacityService
    if (currentAppointment.capacityBlockId) {
      await CapacityService.releaseCapacity(
        tenantId,
        currentAppointment.capacityBlockId,
        currentAppointment.capacityWeight,
        true, // wasScheduled
      );
    }

    // Reserve new capacity using CapacityService
    await CapacityService.reserveCapacity(
      tenantId,
      newCapacityBlockId,
      currentAppointment.capacityWeight,
    );

    // Update appointment
    const appointment = await db.appointment.update({
      where: { id: appointmentId },
      data: {
        capacityBlockId: newCapacityBlockId,
        appointmentDate: newDate,
        appointmentTime: newTime,
        status: "scheduled", // Reset to scheduled after reschedule
      },
      include: {
        patient: true,
      },
    });

    return appointment;
  }

  /**
   * Cancel appointment with capacity release
   */
  static async cancelAppointment(
    tenantId: string,
    appointmentId: string,
    reason: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get appointment
    const appointment = await db.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new Error("Appointment not found");
    }

    // Release capacity using CapacityService
    if (appointment.capacityBlockId) {
      await CapacityService.releaseCapacity(
        tenantId,
        appointment.capacityBlockId,
        appointment.capacityWeight,
        true, // wasScheduled
      );
    }

    // Update appointment status
    const cancelledAppointment = await db.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "cancelled",
        cancelledAt: new Date(),
        cancellationReason: reason,
      },
      include: {
        patient: true,
      },
    });

    return cancelledAppointment;
  }

  /**
   * Confirm appointment (Voice Agent)
   */
  static async confirmAppointment(tenantId: string, appointmentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const appointment = await db.appointment.update({
      where: { id: appointmentId },
      data: { status: "confirmed" },
      include: { patient: true },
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

  /**
   * Check in appointment and create lab order
   *
   * @param tenantId - Tenant identifier
   * @param appointmentId - Appointment ID
   * @returns Updated appointment with lab order
   *
   * Business Logic:
   * - Retrieves appointment with patient details
   * - Parses tests from chiefComplaint field
   * - Creates lab order (with items or empty)
   * - Updates appointment status to in_progress
   * - Links appointment to lab order
   *
   * Use Case:
   * - Front desk checking in a patient
   * - Walk-in patient registration
   */
  static async checkInAppointment(tenantId: string, appointmentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const { LabOrderService } = await import("./lab-order-service");

    // Use transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // 1. Get appointment details
      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId, tenantId },
        include: {
          patient: true,
        },
      });

      if (!appointment) {
        throw new Error("Appointment not found");
      }

      // 2. Parse stored tests from chiefComplaint
      let tests: any[] = [];
      try {
        const parsed = JSON.parse(appointment.chiefComplaint || "{}");
        tests = parsed.tests || [];
      } catch (e) {
        console.warn("Could not parse appointment tests:", e);
      }

      // 3. Create lab order with items if tests exist
      let labOrderId = appointment.serviceId;

      if (!labOrderId && tests.length > 0) {
        const labOrder = await LabOrderService.createOrder(tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          collectionDate: new Date(),
          checkedInAt: new Date(),
          items: tests.map((t: any) => ({
            itemType: t.type === "PACKAGE" ? "package" : "test",
            testId: t.type === "TEST" ? t.id : undefined,
            packageId: t.type === "PACKAGE" ? t.id : undefined,
            name: t.name,
            price: t.price,
          })),
        });
        labOrderId = labOrder.id;
      } else if (!labOrderId) {
        // Fallback: Create empty order if no tests stored
        const labOrder = await LabOrderService.createEmptyOrder(tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          checkedInAt: new Date(),
        });
        labOrderId = labOrder.id;
      }

      // 4. Update appointment with check-in and link to lab order
      const updatedAppointment = await tx.appointment.update({
        where: { id: appointmentId, tenantId },
        data: {
          status: "in_progress",
          checkedInAt: new Date(),
          serviceId: labOrderId,
          serviceType: "lab_test",
        },
        include: {
          patient: true,
        },
      });

      // 5. Get lab order with details for event emission
      const labOrder = await tx.labOrder.findUnique({
        where: { id: labOrderId, tenantId },
        include: {
          patient: {
            select: { firstName: true, lastName: true },
          },
          items: {
            include: {
              test: { select: { name: true } },
            },
          },
        },
      });

      return {
        appointment: updatedAppointment,
        labOrder,
      };
    });
  }

  /**
   * Get appointments with filters
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters (date, status, patientId)
   * @returns List of appointments
   */
  static async getAppointments(
    tenantId: string,
    filters?: {
      date?: Date;
      status?: string | string[];
      patientId?: string;
      bookingType?: string | string[]; // NEW: Filter by booking type
      limit?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
    };

    if (filters?.date) {
      // Create start and end of day in local timezone
      const year = filters.date.getFullYear();
      const month = filters.date.getMonth();
      const day = filters.date.getDate();

      const localStart = new Date(year, month, day, 0, 0, 0, 0);
      const localEnd = new Date(year, month, day, 23, 59, 59, 999);

      where.appointmentDate = {
        gte: localStart,
        lte: localEnd,
      };
    }

    if (filters?.status) {
      if (Array.isArray(filters.status)) {
        where.status = { in: filters.status };
      } else {
        where.status = filters.status;
      }
    }

    if (filters?.patientId) {
      where.patientId = filters.patientId;
    }

    // NEW: Filter by booking type
    if (filters?.bookingType) {
      if (Array.isArray(filters.bookingType)) {
        where.bookingType = { in: filters.bookingType };
      } else {
        where.bookingType = filters.bookingType;
      }
    }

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
            mrn: true,
          },
        },
      },
      orderBy: [{ appointmentDate: "asc" }, { appointmentTime: "asc" }],
      take: filters?.limit,
    });

    return appointments;
  }
}
