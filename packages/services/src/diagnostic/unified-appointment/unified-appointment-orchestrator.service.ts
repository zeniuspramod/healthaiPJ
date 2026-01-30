import { UnifiedAppointmentCreationService } from "./unified-appointment-creation.service";
import { UnifiedAppointmentSchedulingService } from "./unified-appointment-scheduling.service";
import { UnifiedAppointmentLifecycleService } from "./unified-appointment-lifecycle.service";
import { UnifiedAppointmentQueryService } from "./unified-appointment-query.service";
import { UnifiedAppointmentCheckInService } from "./unified-appointment-checkin.service";
import { UnifiedAppointmentSyncService } from "./unified-appointment-sync.service";
import { UnifiedAppointmentPaymentService } from "./unified-appointment-payment.service";

/**
 * Unified Appointment Orchestrator Service
 * Maintains original API while delegating to specialized services
 * Following ADR-001: Service Layer Pattern with Facade Pattern
 */
export class UnifiedAppointmentOrchestratorService {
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
      capacityBlockId?: string;

      // Optional
      bookingSource?: "staff" | "patient_portal" | "mobile_app";
      tests?: Array<{ testId: string; testType: string; price: number }>;
      payment?: { amount: number; method: string };
      referringProviderId?: string;
      homeCollectionSlotId?: string;
      collectionAddress?: string;
      collectionPincode?: string;
      collectionLandmark?: string;
      patientNotes?: string;
      patientPhone?: string;
    },
  ) {
    return UnifiedAppointmentCreationService.createAppointment(tenantId, data);
  }

  /**
   * Get available slots without test information (Voice Agent)
   * Returns all capacity blocks for a service type and date
   */
  static async getAvailableSlotsGeneric(
    tenantId: string,
    serviceType: "lab" | "imaging" | "consultation",
    date: Date,
    doctorId?: string,
  ) {
    return UnifiedAppointmentSchedulingService.getAvailableSlotsGeneric(
      tenantId,
      serviceType,
      date,
      doctorId,
    );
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
    return UnifiedAppointmentSchedulingService.getAvailableSlotsForTest(
      tenantId,
      testId,
      testType,
      date,
    );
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
    return UnifiedAppointmentLifecycleService.rescheduleAppointment(
      tenantId,
      appointmentId,
      newCapacityBlockId,
      newDate,
      newTime,
    );
  }

  /**
   * Cancel appointment with capacity release
   */
  static async cancelAppointment(
    tenantId: string,
    appointmentId: string,
    reason: string,
  ) {
    return UnifiedAppointmentLifecycleService.cancelAppointment(
      tenantId,
      appointmentId,
      reason,
    );
  }

  /**
   * Confirm appointment (Voice Agent)
   */
  static async confirmAppointment(tenantId: string, appointmentId: string) {
    return UnifiedAppointmentLifecycleService.confirmAppointment(
      tenantId,
      appointmentId,
    );
  }

  /**
   * Find active appointment by phone number (Voice Agent)
   */
  static async findActiveAppointmentByPhone(tenantId: string, phone: string) {
    return UnifiedAppointmentQueryService.findActiveAppointmentByPhone(
      tenantId,
      phone,
    );
  }

  /**
   * Check in appointment and create lab order
   */
  static async checkInAppointment(tenantId: string, appointmentId: string) {
    return UnifiedAppointmentCheckInService.checkInAppointment(
      tenantId,
      appointmentId,
    );
  }

  /**
   * Get appointments with filters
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
    return UnifiedAppointmentQueryService.getAppointments(tenantId, filters);
  }

  /**
   * Get appointment by ID
   */
  static async getAppointmentById(tenantId: string, appointmentId: string) {
    return UnifiedAppointmentQueryService.getAppointmentById(
      tenantId,
      appointmentId,
    );
  }

  /**
   * Sync appointment status based on order status
   */
  static async syncAppointmentStatusFromOrder(
    tenantId: string,
    appointmentId: string,
    orderStatus: string,
    orderType: "lab" | "imaging",
  ): Promise<void> {
    return UnifiedAppointmentSyncService.syncAppointmentStatusFromOrder(
      tenantId,
      appointmentId,
      orderStatus,
      orderType,
    );
  }

  /**
   * Process payment for appointment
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
    return UnifiedAppointmentPaymentService.processPayment(
      tenantId,
      appointmentId,
      paymentData,
      collectedBy,
    );
  }
}
