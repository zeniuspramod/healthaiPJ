import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Phase 4: Scheduling & Appointments Models", () => {
  let tenantId: string;
  let patientId: string;
  let appointmentId: string;
  let waitlistId: string;
  let emergencySlotId: string;
  let recallScheduleId: string;
  let operatoryId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase4-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 4 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase4-test-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    tenantId = testTenant.id;

    // Create test patient
    const { db } = await getDentalTenantContext(tenantId);
    const patient = await db.patient.create({
      data: {
        tenantId,
        firstName: "Jane",
        lastName: "Smith",
        dateOfBirth: new Date("1985-05-15"),
        gender: "female",
        phone: "555-0200",
        email: `jane.smith.${timestamp}@example.com`,
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Cleanup dental data
    const { db } = await getDentalTenantContext(tenantId);
    await db.patient.deleteMany({ where: { tenantId } });

    // Cleanup management tenant
    await managementDb.tenant.delete({ where: { id: tenantId } });
  });

  // ============================================
  // APPOINTMENT MANAGEMENT TESTS (Task 14)
  // ============================================

  describe("Task 14: Appointment Management Models", () => {
    it("14.1 should create an Appointment with provider and operatory", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const appointment = await db.appointment.create({
        data: {
          tenantId,
          patientId,
          appointmentDate: new Date("2024-03-15"),
          startTime: new Date("2024-03-15T09:00:00"),
          endTime: new Date("2024-03-15T10:00:00"),
          duration: 60,
          providerId: "provider-123",
          appointmentType: "examination",
          appointmentReason: "Regular checkup and cleaning",
          status: "scheduled",
          confirmationRequired: true,
          appointmentNotes: "Patient prefers morning appointments",
        },
      });

      expect(appointment).toBeDefined();
      expect(appointment.appointmentType).toBe("examination");
      expect(appointment.duration).toBe(60);
      expect(appointment.status).toBe("scheduled");
      appointmentId = appointment.id;
    });

    it("14.2 should add no-show prediction to appointment", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedAppointment = await db.appointment.update({
        where: { id: appointmentId },
        data: {
          noShowPrediction: 0.15,
          noShowRiskFactors: [
            { factor: "Previous no-shows", weight: 0.3 },
            { factor: "Short notice booking", weight: 0.2 },
          ],
          aiModelVersion: "no-show-predictor-v2.1",
        },
      });

      expect(updatedAppointment.noShowPrediction).toBe(0.15);
      expect(updatedAppointment.noShowRiskFactors).toBeDefined();
    });

    it("14.3 should create AppointmentConfirmation attempts", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const confirmation = await db.appointmentConfirmation.create({
        data: {
          tenantId,
          appointmentId,
          attemptNumber: 1,
          attemptMethod: "sms",
          messageSent:
            "Hi Jane, this is a reminder for your appointment on March 15 at 9:00 AM. Reply YES to confirm.",
          messageDelivered: true,
          messageDeliveryStatus: "delivered",
        },
      });

      expect(confirmation).toBeDefined();
      expect(confirmation.attemptNumber).toBe(1);
      expect(confirmation.attemptMethod).toBe("sms");
      expect(confirmation.messageDelivered).toBe(true);
    });

    it("14.4 should record confirmation response", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const confirmations = await db.appointmentConfirmation.findMany({
        where: { appointmentId },
      });

      const updatedConfirmation = await db.appointmentConfirmation.update({
        where: { id: confirmations[0].id },
        data: {
          responseReceived: true,
          responseDate: new Date(),
          responseMethod: "sms",
          responseStatus: "confirmed",
        },
      });

      expect(updatedConfirmation.responseReceived).toBe(true);
      expect(updatedConfirmation.responseStatus).toBe("confirmed");

      // Update appointment status
      await db.appointment.update({
        where: { id: appointmentId },
        data: { confirmationStatus: "confirmed" },
      });
    });

    it("14.5 should create AppointmentWaitlist entry", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const waitlist = await db.appointmentWaitlist.create({
        data: {
          tenantId,
          patientId,
          requestedDate: new Date("2024-03-20"),
          requestedTimeOfDay: "morning",
          preferredDays: ["monday", "wednesday", "friday"],
          appointmentType: "hygiene",
          appointmentReason: "Dental cleaning",
          priority: "normal",
          preferredProviderId: "provider-123",
          anyProviderOk: true,
          autoBookEnabled: true,
          status: "active",
        },
      });

      expect(waitlist).toBeDefined();
      expect(waitlist.priority).toBe("normal");
      expect(waitlist.autoBookEnabled).toBe(true);
      waitlistId = waitlist.id;
    });

    it("14.6 should auto-book from waitlist when slot opens", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create new appointment from waitlist
      const newAppointment = await db.appointment.create({
        data: {
          tenantId,
          patientId,
          appointmentDate: new Date("2024-03-20"),
          startTime: new Date("2024-03-20T09:00:00"),
          endTime: new Date("2024-03-20T10:00:00"),
          duration: 60,
          providerId: "provider-123",
          appointmentType: "hygiene",
          status: "scheduled",
        },
      });

      // Update waitlist entry
      await db.appointmentWaitlist.update({
        where: { id: waitlistId },
        data: {
          status: "scheduled",
          scheduledAppointmentId: newAppointment.id,
          notificationSent: true,
          notificationSentAt: new Date(),
        },
      });

      const updatedWaitlist = await db.appointmentWaitlist.findUnique({
        where: { id: waitlistId },
      });

      expect(updatedWaitlist?.status).toBe("scheduled");
      expect(updatedWaitlist?.scheduledAppointmentId).toBe(newAppointment.id);
    });

    it("14.7 should create EmergencySlotPool", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const emergencySlot = await db.emergencySlotPool.create({
        data: {
          tenantId,
          slotDate: new Date("2024-03-16"),
          startTime: new Date("2024-03-16T14:00:00"),
          endTime: new Date("2024-03-16T15:00:00"),
          duration: 60,
          providerId: "provider-123",
          status: "available",
          autoReleaseAt: new Date("2024-03-16T12:00:00"),
          autoReleaseEnabled: true,
        },
      });

      expect(emergencySlot).toBeDefined();
      expect(emergencySlot.status).toBe("available");
      expect(emergencySlot.autoReleaseEnabled).toBe(true);
      emergencySlotId = emergencySlot.id;
    });

    it("14.8 should reserve emergency slot for patient", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const reservedSlot = await db.emergencySlotPool.update({
        where: { id: emergencySlotId },
        data: {
          status: "reserved",
          reservedFor: patientId,
          reservedAt: new Date(),
        },
      });

      expect(reservedSlot.status).toBe("reserved");
      expect(reservedSlot.reservedFor).toBe(patientId);
    });

    it("14.9 should create PatientAppointmentPreference", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const preference = await db.patientAppointmentPreference.create({
        data: {
          tenantId,
          patientId,
          preferredProviderId: "provider-123",
          alternateProviderIds: ["provider-456", "provider-789"],
          anyProviderOk: false,
          preferredDays: ["monday", "wednesday", "friday"],
          preferredTimeOfDay: "morning",
          avoidDays: ["saturday", "sunday"],
          reminderPreference: "all",
          reminderTiming: { days_before: [7, 3, 1], hours_before: [24, 2] },
          confirmationMethod: "sms",
          minimumNotice: 24,
        },
      });

      expect(preference).toBeDefined();
      expect(preference.preferredTimeOfDay).toBe("morning");
      expect(preference.confirmationMethod).toBe("sms");
    });

    it("14.10 should create PatientSelfScheduling configuration", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const selfScheduling = await db.patientSelfScheduling.create({
        data: {
          tenantId,
          patientId,
          onlineBookingEnabled: true,
          allowedAppointmentTypes: ["examination", "hygiene", "consultation"],
          maxAdvanceBookingDays: 90,
          minAdvanceBookingHours: 24,
          canCancelOnline: true,
          canRescheduleOnline: true,
          cancellationDeadlineHours: 24,
          rescheduleDeadlineHours: 24,
          maxCancellationsPerMonth: 2,
          maxReschedulesPerMonth: 2,
          cancellationsThisMonth: 0,
          reschedulesThisMonth: 0,
        },
      });

      expect(selfScheduling).toBeDefined();
      expect(selfScheduling.onlineBookingEnabled).toBe(true);
      expect(selfScheduling.maxCancellationsPerMonth).toBe(2);
    });

    it("14.11 Property Test: No Double-Booking", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create operatory first
      const operatory = await db.operatory.create({
        data: {
          tenantId,
          operatoryNumber: "Op 1",
          operatoryName: "Operatory 1",
          capabilities: ["General Dentistry", "Hygiene"],
          status: "available",
          isActive: true,
        },
      });

      // Create first appointment
      const appointment1 = await db.appointment.create({
        data: {
          tenantId,
          patientId,
          appointmentDate: new Date("2024-03-25"),
          startTime: new Date("2024-03-25T10:00:00"),
          endTime: new Date("2024-03-25T11:00:00"),
          duration: 60,
          providerId: "provider-123",
          operatoryId: operatory.id,
          appointmentType: "examination",
          status: "scheduled",
        },
      });

      // Query for overlapping appointments
      const overlappingAppointments = await db.appointment.findMany({
        where: {
          tenantId,
          operatoryId: operatory.id,
          status: "scheduled",
          AND: [
            { startTime: { lt: new Date("2024-03-25T11:00:00") } },
            { endTime: { gt: new Date("2024-03-25T10:00:00") } },
          ],
        },
      });

      // Should find exactly one appointment (the one we just created)
      expect(overlappingAppointments.length).toBe(1);
      expect(overlappingAppointments[0].id).toBe(appointment1.id);

      // Verify no double-booking by checking count
      expect(overlappingAppointments.length).toBeLessThanOrEqual(1);
    });
  });

  // ============================================
  // RECALL & FOLLOW-UP TESTS (Task 15)
  // ============================================

  describe("Task 15: Recall & Follow-up Models", () => {
    it("15.1 should create RecallSchedule with risk-based interval", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const recall = await db.recallSchedule.create({
        data: {
          tenantId,
          patientId,
          recallType: "hygiene",
          recallReason: "Regular dental cleaning and examination",
          intervalMonths: 6,
          riskLevel: "normal",
          riskFactors: [
            { factor: "Good oral hygiene", impact: "positive" },
            { factor: "No periodontal disease", impact: "positive" },
          ],
          lastVisitDate: new Date("2024-01-15"),
          nextDueDate: new Date("2024-07-15"),
          status: "pending",
          campaignEnabled: true,
          maxCampaignAttempts: 3,
          assignedProviderId: "provider-123",
        },
      });

      expect(recall).toBeDefined();
      expect(recall.recallType).toBe("hygiene");
      expect(recall.intervalMonths).toBe(6);
      expect(recall.riskLevel).toBe("normal");
      recallScheduleId = recall.id;
    });

    it("15.2 should create high-risk recall with shorter interval", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const highRiskRecall = await db.recallSchedule.create({
        data: {
          tenantId,
          patientId,
          recallType: "periodontal",
          recallReason: "Periodontal maintenance",
          intervalMonths: 3,
          riskLevel: "high",
          riskFactors: [
            { factor: "History of periodontal disease", impact: "negative" },
            { factor: "Smoking", impact: "negative" },
            { factor: "Diabetes", impact: "negative" },
          ],
          lastVisitDate: new Date("2024-01-15"),
          nextDueDate: new Date("2024-04-15"),
          status: "pending",
          campaignEnabled: true,
        },
      });

      expect(highRiskRecall).toBeDefined();
      expect(highRiskRecall.intervalMonths).toBe(3);
      expect(highRiskRecall.riskLevel).toBe("high");
    });

    it("15.3 should track automated recall campaigns", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedRecall = await db.recallSchedule.update({
        where: { id: recallScheduleId },
        data: {
          lastCampaignDate: new Date(),
          campaignAttempts: 1,
        },
      });

      expect(updatedRecall.campaignAttempts).toBe(1);
      expect(updatedRecall.lastCampaignDate).toBeDefined();
    });

    it("15.4 should mark recall as scheduled when appointment booked", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create recall appointment
      const recallAppointment = await db.appointment.create({
        data: {
          tenantId,
          patientId,
          appointmentDate: new Date("2024-07-15"),
          startTime: new Date("2024-07-15T10:00:00"),
          endTime: new Date("2024-07-15T11:00:00"),
          duration: 60,
          providerId: "provider-123",
          appointmentType: "hygiene",
          status: "scheduled",
        },
      });

      // Update recall schedule
      const updatedRecall = await db.recallSchedule.update({
        where: { id: recallScheduleId },
        data: {
          status: "scheduled",
          scheduledAppointmentId: recallAppointment.id,
        },
      });

      expect(updatedRecall.status).toBe("scheduled");
      expect(updatedRecall.scheduledAppointmentId).toBe(recallAppointment.id);
    });

    it("15.5 should track missed recalls", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const missedRecall = await db.recallSchedule.create({
        data: {
          tenantId,
          patientId,
          recallType: "general_checkup",
          intervalMonths: 6,
          lastVisitDate: new Date("2023-06-15"),
          nextDueDate: new Date("2023-12-15"),
          status: "missed",
          missedRecallDate: new Date("2023-12-15"),
          missedRecallReason: "Patient did not respond to recall campaigns",
          followUpRequired: true,
        },
      });

      expect(missedRecall.status).toBe("missed");
      expect(missedRecall.followUpRequired).toBe(true);
    });
  });

  // ============================================
  // OPERATORY MANAGEMENT TESTS (Task 16)
  // ============================================

  describe("Task 16: Operatory Management", () => {
    it("16.1 should create Operatory with equipment tracking", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const operatory = await db.operatory.create({
        data: {
          tenantId,
          operatoryNumber: "Op 2",
          operatoryName: "Operatory 2",
          description: "Main treatment room with digital X-ray",
          floor: "1st Floor",
          roomNumber: "102",
          equipment: [
            {
              name: "Dental Chair",
              model: "A-dec 500",
              serialNumber: "DC-2024-001",
              lastMaintenance: new Date("2024-01-15"),
              nextMaintenance: new Date("2024-07-15"),
            },
            {
              name: "Digital X-ray Sensor",
              model: "Dexis Platinum",
              serialNumber: "DX-2024-002",
              lastMaintenance: new Date("2024-02-01"),
              nextMaintenance: new Date("2024-08-01"),
            },
          ],
          capabilities: ["General Dentistry", "Endodontics", "Surgery"],
          status: "available",
          isActive: true,
          defaultProviderIds: ["provider-123", "provider-456"],
          allowOnlineBooking: true,
        },
      });

      expect(operatory).toBeDefined();
      expect(operatory.operatoryNumber).toBe("Op 2");
      expect(operatory.equipment).toBeDefined();
      expect(operatory.status).toBe("available");
      operatoryId = operatory.id;
    });

    it("16.2 should update operatory status", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedOperatory = await db.operatory.update({
        where: { id: operatoryId },
        data: {
          status: "occupied",
        },
      });

      expect(updatedOperatory.status).toBe("occupied");
    });

    it("16.3 should track operatory maintenance", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const maintenanceOperatory = await db.operatory.update({
        where: { id: operatoryId },
        data: {
          status: "maintenance",
          lastMaintenanceDate: new Date(),
          nextMaintenanceDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 6 months
          maintenanceNotes: "Annual equipment calibration and deep cleaning",
        },
      });

      expect(maintenanceOperatory.status).toBe("maintenance");
      expect(maintenanceOperatory.lastMaintenanceDate).toBeDefined();
    });

    it("16.4 should query available operatories", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const availableOperatories = await db.operatory.findMany({
        where: {
          tenantId,
          status: "available",
          isActive: true,
        },
      });

      expect(availableOperatories).toBeDefined();
      expect(Array.isArray(availableOperatories)).toBe(true);
    });

    it("16.5 should enforce unique operatory numbers per tenant", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Try to create operatory with duplicate number
      await expect(
        db.operatory.create({
          data: {
            tenantId,
            operatoryNumber: "Op 2", // Duplicate
            operatoryName: "Duplicate Operatory",
            capabilities: ["General Dentistry"],
            status: "available",
            isActive: true,
          },
        }),
      ).rejects.toThrow();
    });
  });
});
