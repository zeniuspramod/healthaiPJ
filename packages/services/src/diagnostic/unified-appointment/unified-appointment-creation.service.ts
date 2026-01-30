import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityService } from "../capacity/capacity-orchestrator.service";
import { HomeCollectionOrchestratorService as HomeCollectionService } from "../home-collection/home-collection-orchestrator.service";
import {
  generateAppointmentNumber,
  calculatePaymentAmounts,
} from "./unified-appointment-utils";

/**
 * Unified Appointment Creation Service
 * Handles appointment creation and validation
 * Following ADR-001: Service Layer Pattern
 */
export class UnifiedAppointmentCreationService {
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

    // Calculate payment amounts
    const {
      totalAmount,
      advanceAmount,
      paidAmount,
      balanceAmount,
      paymentStatus,
      paymentTiming,
    } = calculatePaymentAmounts(data.tests, data.payment, data.bookingType);

    // Calculate capacity weight from tests
    const capacityWeight = data.tests
      ? data.tests.reduce((sum, t) => sum + 1, 0) // Default weight of 1 per test
      : 1;

    // Generate appointment number
    const appointmentNumber = await generateAppointmentNumber(db, tenantId);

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
        const { LabOrderOrchestratorService: LabOrderService } =
          await import("../lab-order/lab-order-orchestrator.service");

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
        const { ImagingOrderOrchestratorService: ImagingOrderService } =
          await import("../imaging-order/imaging-order-orchestrator.service");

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
}
