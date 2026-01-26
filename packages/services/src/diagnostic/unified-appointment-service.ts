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
      referringProviderId?: string; // Referring provider ID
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

    // Store tests in chiefComplaint for scheduled appointments (to be used at check-in)
    let chiefComplaint: string | undefined;
    if (
      data.bookingType === "scheduled" &&
      data.tests &&
      data.tests.length > 0
    ) {
      // Fetch test/package/imaging names for storage
      const testIds = data.tests
        .filter((t) => t.testType === "test")
        .map((t) => t.testId);
      const packageIds = data.tests
        .filter((t) => t.testType === "package")
        .map((t) => t.testId);
      const imagingIds = data.tests
        .filter((t) => t.testType === "imaging")
        .map((t) => t.testId);

      const [labTests, testPackages, imagingServices] = await Promise.all([
        testIds.length > 0
          ? db.labTest.findMany({
              where: { id: { in: testIds }, tenantId },
              select: { id: true, name: true },
            })
          : [],
        packageIds.length > 0
          ? db.testPackage.findMany({
              where: { id: { in: packageIds }, tenantId },
              select: { id: true, name: true },
            })
          : [],
        imagingIds.length > 0
          ? db.imagingService.findMany({
              where: { id: { in: imagingIds }, tenantId },
              select: { id: true, name: true },
            })
          : [],
      ]);

      const testNameMap = new Map(labTests.map((t) => [t.id, t.name]));
      const packageNameMap = new Map(testPackages.map((p) => [p.id, p.name]));
      const imagingNameMap = new Map(
        imagingServices.map((s) => [s.id, s.name]),
      );

      // Store tests with names for check-in
      const testsWithNames = data.tests.map((test) => {
        let name = "Unknown";
        let type = test.testType.toUpperCase();

        if (test.testType === "test") {
          name = testNameMap.get(test.testId) || "Unknown Test";
          type = "TEST";
        } else if (test.testType === "package") {
          name = packageNameMap.get(test.testId) || "Unknown Package";
          type = "PACKAGE";
        } else if (test.testType === "imaging") {
          name = imagingNameMap.get(test.testId) || "Unknown Imaging";
          type = "IMAGING";
        }

        return {
          id: test.testId,
          name,
          type,
          price: test.price,
        };
      });

      chiefComplaint = JSON.stringify({ tests: testsWithNames });
    }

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
        chiefComplaint, // Store tests here for scheduled appointments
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

    // Create orders based on booking type
    // - Walk-in: Create orders immediately (patient is already there)
    // - Scheduled: Do NOT create orders (will be created at check-in time)
    // - Home collection: Create orders immediately (for scheduling purposes)
    const shouldCreateOrdersNow =
      data.bookingType === "walk_in" || data.bookingType === "home_collection";

    if (data.tests && data.tests.length > 0 && shouldCreateOrdersNow) {
      // Separate tests, packages, and imaging
      const testItems = data.tests.filter((t) => t.testType === "test");
      const packageItems = data.tests.filter((t) => t.testType === "package");
      const imagingItems = data.tests.filter((t) => t.testType === "imaging");

      // Create lab order if there are lab tests or packages
      const hasLabItems = testItems.length > 0 || packageItems.length > 0;

      if (hasLabItems) {
        const { LabOrderService } = await import("./lab-order-service");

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
        const sourceType =
          data.bookingType === "home_collection"
            ? "home_collection"
            : "walk_in";

        await LabOrderService.createOrder(tenantId, {
          patientId: data.patientId,
          sourceType: sourceType,
          collectionMode:
            data.bookingType === "home_collection"
              ? "home_collection"
              : "walk_in",
          referringProviderId: data.referringProviderId, // Pass referring provider ID
          items: [...testItems, ...packageItems].map((test) => {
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
          checkedInAt: data.bookingType === "walk_in" ? new Date() : undefined,
          queueJoinedAt:
            data.bookingType === "walk_in" ? new Date() : undefined,
        });
      }

      // Create imaging order if there are imaging items
      if (imagingItems.length > 0) {
        const { ImagingOrderService } = await import("./imaging-order-service");

        // Fetch imaging service names from database
        const imagingIds = imagingItems.map((t) => t.testId);

        const imagingServices = await db.imagingService.findMany({
          where: {
            id: { in: imagingIds },
            tenantId,
          },
          select: {
            id: true,
            name: true,
            category: true,
          },
        });

        // Create map for quick lookup
        const imagingServiceMap = new Map(
          imagingServices.map((s) => [
            s.id,
            { name: s.name, category: s.category },
          ]),
        );

        await ImagingOrderService.createOrder(tenantId, {
          patientId: data.patientId,
          referringProviderId: data.referringProviderId, // Pass referring provider ID
          items: imagingItems.map((item) => {
            const service = imagingServiceMap.get(item.testId);
            return {
              serviceId: item.testId,
              serviceName: service?.name || "Unknown Imaging Service",
              category: service?.category || "imaging",
              price: item.price,
            };
          }),
          checkedInAt: data.bookingType === "walk_in" ? new Date() : undefined,
          queueJoinedAt:
            data.bookingType === "walk_in" ? new Date() : undefined,
        });
      }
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

    // Get current appointment with tenant verification
    const currentAppointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
    });

    if (!currentAppointment) {
      throw new Error("Appointment not found");
    }

    // Validate new capacity block
    const newCapacityBlock = await db.capacityBlock.findUnique({
      where: {
        id: newCapacityBlockId,
        tenantId, // Verify tenant ownership
      },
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

    // Update appointment with tenant verification
    const appointment = await db.appointment.update({
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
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

    // Get appointment with tenant verification
    const appointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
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
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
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
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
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
   * @returns Updated appointment with lab order and/or imaging order
   *
   * Business Logic:
   * - Retrieves appointment with patient details
   * - Parses tests from chiefComplaint field
   * - Creates lab order for lab tests/packages (with items or empty)
   * - Creates imaging order for imaging services
   * - Updates appointment status to in_progress
   * - Links appointment to orders
   *
   * Use Case:
   * - Front desk checking in a patient
   * - Walk-in patient registration
   * - Scheduled appointment check-in
   */
  static async checkInAppointment(tenantId: string, appointmentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const { LabOrderService } = await import("./lab-order-service");
    const { ImagingOrderService } = await import("./imaging-order-service");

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

      // 3. Separate lab and imaging tests
      const labTests = tests.filter(
        (t: any) => t.type === "TEST" || t.type === "PACKAGE",
      );
      const imagingTests = tests.filter((t: any) => t.type === "IMAGING");

      // 4. Create lab order with items if lab tests exist
      let labOrderId = appointment.serviceId;

      if (!labOrderId && labTests.length > 0) {
        const labOrder = await LabOrderService.createOrder(tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          collectionDate: new Date(),
          checkedInAt: new Date(),
          items: labTests.map((t: any) => ({
            itemType: t.type === "PACKAGE" ? "package" : "test",
            testId: t.type === "TEST" ? t.id : undefined,
            packageId: t.type === "PACKAGE" ? t.id : undefined,
            name: t.name,
            price: t.price,
          })),
        });
        labOrderId = labOrder.id;
      } else if (
        !labOrderId &&
        labTests.length === 0 &&
        imagingTests.length === 0
      ) {
        // Fallback: Create empty lab order if no tests stored at all
        const labOrder = await LabOrderService.createEmptyOrder(tenantId, {
          patientId: appointment.patientId,
          sourceType: "walk_in",
          collectionMode: "walk_in",
          checkedInAt: new Date(),
        });
        labOrderId = labOrder.id;
      }

      // 5. Create imaging order if imaging tests exist
      let imagingOrderId: string | undefined;

      if (imagingTests.length > 0) {
        // Fetch imaging service details
        const imagingIds = imagingTests.map((t: any) => t.id);
        const imagingServices = await tx.imagingService.findMany({
          where: {
            id: { in: imagingIds },
            tenantId,
          },
          select: {
            id: true,
            name: true,
            category: true,
          },
        });

        const imagingServiceMap = new Map(
          imagingServices.map((s) => [
            s.id,
            { name: s.name, category: s.category },
          ]),
        );

        const imagingOrder = await ImagingOrderService.createOrder(tenantId, {
          patientId: appointment.patientId,
          items: imagingTests.map((t: any) => {
            const service = imagingServiceMap.get(t.id);
            return {
              serviceId: t.id,
              serviceName: service?.name || t.name || "Unknown Imaging Service",
              category: service?.category || "imaging",
              price: t.price,
            };
          }),
          checkedInAt: new Date(),
          queueJoinedAt: new Date(),
        });
        imagingOrderId = imagingOrder.id;
      }

      // 6. Update appointment with check-in and link to orders
      const updatedAppointment = await tx.appointment.update({
        where: { id: appointmentId, tenantId },
        data: {
          status: "in_progress",
          checkedInAt: new Date(),
          serviceId: labOrderId || imagingOrderId, // Link to primary order
          serviceType: labOrderId ? "lab_test" : "imaging",
        },
        include: {
          patient: true,
        },
      });

      // 7. Get lab order with details for event emission (if exists)
      let labOrder = null;
      if (labOrderId) {
        labOrder = await tx.labOrder.findUnique({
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
      }

      // 8. Get imaging order with details for event emission (if exists)
      let imagingOrder = null;
      if (imagingOrderId) {
        imagingOrder = await tx.imagingOrder.findUnique({
          where: { id: imagingOrderId, tenantId },
          include: {
            patient: {
              select: { firstName: true, lastName: true },
            },
            items: true,
          },
        });
      }

      return {
        appointment: updatedAppointment,
        labOrder,
        imagingOrder,
      };
    });
  }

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
   *
   * @example
   * // Get all scheduled appointments for today
   * const appointments = await UnifiedAppointmentService.getAppointments(
   *   tenantId,
   *   { date: new Date(), status: "scheduled" }
   * );
   *
   * @example
   * // Get home collection appointments
   * const homeCollections = await UnifiedAppointmentService.getAppointments(
   *   tenantId,
   *   { bookingType: "home_collection" }
   * );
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

    // Build where clause
    const where: any = {
      tenantId,
    };

    if (filters?.date) {
      // Create start and end of day for the filter date
      // Use the same timezone as the input date
      const year = filters.date.getFullYear();
      const month = filters.date.getMonth();
      const day = filters.date.getDate();

      const startOfDay = new Date(year, month, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month, day + 1, 0, 0, 0, 0); // Start of next day

      where.appointmentDate = {
        gte: startOfDay,
        lt: endOfDay, // Less than start of next day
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
   * @
   * @returns Promise<Appointment | null> - Appointment with patient details or null if not found
   *
   * Business Logic:
   * - Validates tenant ownership
   * - Includes patient details
   * - Returns null if appointment not found or doesn't belong to tenant
   *
   * @example
   * const appointment = await UnifiedAppointmentService.getAppointmentById(
   *   tenantId,
   *   "apt_123"
   * );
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
   * Sync appointment status based on order status
   *
   * Automatically updates appointment status when the associated order status changes.
   * This ensures appointments reflect the current state of their orders.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param appointmentId - Appointment ID to update
   * @param orderStatus - Current status of the order
   * @param orderType - Type of order: "lab" or "imaging"
   *
   * @returns Promise<void>
   *
   * Business Logic:
   * - Skips update if appointment not found
   * - Skips update if appointment is cancelled
   * - Skips update if appointment already has the target status
   * - Marks appointment as "completed" when order status is "released"
   * - Sets completedAt timestamp when marking as completed
   * - Logs all status changes for audit trail
   *
   * Status Mapping:
   * - Order status "released" → Appointment status "completed"
   *
   * Use Cases:
   * - Lab order results released → Mark appointment completed
   * - Imaging order results released → Mark appointment completed
   * - Works for all booking types: scheduled, walk-in, home collection
   *
   * @example
   * // Called by LabOrderService when releasing results
   * await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
   *   tenantId,
   *   appointmentId,
   *   "released",
   *   "lab"
   * );
   */
  static async syncAppointmentStatusFromOrder(
    tenantId: string,
    appointmentId: string,
    orderStatus: string,
    orderType: "lab" | "imaging",
  ): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get current appointment with tenant verification
    const appointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        tenantId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    // Skip if appointment not found or already cancelled
    if (!appointment || appointment.status === "cancelled") {
      return;
    }

    // Determine new appointment status based on order status
    let newAppointmentStatus: string | null = null;

    if (orderStatus === "released") {
      newAppointmentStatus = "completed";
    }
    // Future: Add more status mappings as needed

    // Only update if status should change and is different from current
    if (newAppointmentStatus && appointment.status !== newAppointmentStatus) {
      await db.appointment.update({
        where: {
          id: appointmentId,
          tenantId,
        },
        data: {
          status: newAppointmentStatus,
          completedAt: orderStatus === "released" ? new Date() : undefined,
        },
      });

      console.log(
        `[AppointmentSync] Updated appointment ${appointmentId} status from ${appointment.status} to ${newAppointmentStatus} based on ${orderType} order status: ${orderStatus}`,
      );
    }
  }

  /**
   * Process payment for appointment
   *
   * Delegates payment creation to PaymentService and updates appointment status.
   * Uses transaction to ensure atomicity of payment processing.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param appointmentId - Appointment ID
   * @param paymentData - Payment information
   * @param paymentData.amount - Payment amount
   * @param paymentData.paymentMethod - Payment method (CASH, CARD, UPI, etc.)
   * @param collectedBy - User ID of staff member collecting payment
   *
   * @returns Promise<{ success: boolean; payment: Payment }> - Payment result
   *
   * Business Logic:
   * - Validates appointment exists and belongs to tenant
   * - Validates lab order exists for the appointment
   * - Delegates payment creation to PaymentService (centralized payment handling)
   * - Updates lab order payment status
   * - Updates appointment status to completed
   * - All operations wrapped in transaction for atomicity
   *
   * Validations:
   * - Appointment must exist
   * - Appointment must belong to tenant
   * - Lab order must exist for appointment
   *
   * Side Effects:
   * - Creates payment record via PaymentService
   * - Updates lab order payment status
   * - Updates appointment status
   *
   * @throws Error if appointment not found
   * @throws Error if lab order not found
   *
   * @example
   * const result = await UnifiedAppointmentService.processPayment(
   *   tenantId,
   *   "apt_123",
   *   { amount: 500, paymentMethod: "CASH" },
   *   "user_456"
   * );
   */
  static async processPayment(
    tenantId: string,
    appointmentId: string,
    paymentData: {
      amount: number;
      paymentMethod: "CASH" | "CARD" | "UPI" | "PARTIAL";
    },
    collectedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);
    const { PaymentService } = await import("./payment-service");

    // Use transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // 1. Get the appointment
      const appointment = await tx.appointment.findUnique({
        where: { id: appointmentId, tenantId },
        include: {
          patient: true,
        },
      });

      if (!appointment) {
        throw new Error("Appointment not found");
      }

      // 2. Get the lab order if this is a lab appointment
      let labOrder = null;
      if (appointment.serviceType === "lab" && appointment.serviceId) {
        labOrder = await tx.labOrder.findUnique({
          where: { id: appointment.serviceId, tenantId },
        });
      }

      if (!labOrder) {
        throw new Error("No lab order found for this appointment");
      }

      // 3. Create payment record using PaymentService (centralized payment handling)
      const payment = await PaymentService.createPayment({
        tenantId,
        orderId: labOrder.id,
        appointmentId,
        patientId: appointment.patientId,
        totalAmount: paymentData.amount,
        paidAmount: paymentData.amount,
        paymentMethod: paymentData.paymentMethod,
        collectedBy,
      });

      // 4. Update lab order payment status
      await tx.labOrder.update({
        where: { id: labOrder.id, tenantId },
        data: {
          paymentStatus: payment.paymentStatus,
        },
      });

      // 5. Update appointment status
      await tx.appointment.update({
        where: { id: appointmentId, tenantId },
        data: {
          status: "completed",
        },
      });

      return {
        success: true,
        payment,
      };
    });
  }
}
