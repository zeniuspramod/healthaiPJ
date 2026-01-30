import { getDiagnosticTenantContext } from "@healthai/database";
import { parseStoredTests } from "./unified-appointment-utils";

/**
 * Unified Appointment Check-In Service
 * Handles appointment check-in workflow
 * Following ADR-001: Service Layer Pattern
 */
export class UnifiedAppointmentCheckInService {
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
    const { LabOrderOrchestratorService: LabOrderService } =
      await import("../lab-order/lab-order-orchestrator.service");
    const { ImagingOrderOrchestratorService: ImagingOrderService } =
      await import("../imaging-order/imaging-order-orchestrator.service");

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
      const tests = parseStoredTests(appointment.chiefComplaint);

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
}
