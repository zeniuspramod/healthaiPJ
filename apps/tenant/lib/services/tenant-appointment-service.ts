/**
 * Tenant Appointment Service
 *
 * Purpose: Manage appointments with tenant isolation (Tenant Portal Specific)
 *
 * Responsibilities:
 * - CRUD operations for appointments
 * - Appointment search and filtering
 * - Conflict detection and scheduling
 * - Duration calculation for lab tests/packages
 * - Notification handling (email, WhatsApp)
 * - Telehealth session management
 *
 * Business Rules:
 * - All operations must be tenant-isolated
 * - Appointments must not conflict with existing appointments
 * - Duration is calculated based on lab test/package if applicable
 * - Notifications sent on create, update, cancel
 * - Telehealth sessions created for telehealth appointments
 *
 * NOTE: This is the tenant portal-specific service. For shared services, see packages/services/src/
 */

import { getTenantContext } from "@healthai/database"
import { checkAppointmentConflict } from "@/lib/services/appointment-conflict-service"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input types for appointment service methods
 * Based on Prisma Appointment schema
 */
export interface CreateAppointmentInput {
  // Patient & Doctor
  patientId: string
  doctorId: string

  // Appointment Details
  appointmentDate: Date | string
  duration?: number // Optional - calculated from lab test/package if not provided
  type: string
  status?: string
  reason?: string
  notes?: string

  // Lab Test/Package (optional)
  labTestId?: string
  labPackageId?: string

  // Metadata
  metadata?: any
}

export interface UpdateAppointmentInput {
  // Patient & Doctor
  patientId?: string
  doctorId?: string

  // Appointment Details
  appointmentDate?: Date | string
  duration?: number
  type?: string
  status?: string
  reason?: string
  notes?: string

  // Lab Test/Package
  labTestId?: string
  labPackageId?: string

  // Metadata
  metadata?: any
}

export interface AppointmentFilters {
  status?: string
  type?: string
  startDate?: string
  endDate?: string
  patientId?: string
  doctorId?: string
  page?: number
  limit?: number
}

export interface AppointmentListResult {
  appointments: any[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TenantAppointmentService
 *
 * Handles all appointment-related operations with tenant isolation (Tenant Portal Specific)
 */
export class TenantAppointmentService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new appointment with conflict detection
   *
   * @param tenantId - Tenant identifier
   * @param data - Appointment data
   * @returns Created appointment
   *
   * Business Logic:
   * - Calculates duration from lab test/package if applicable
   * - Checks for appointment conflicts
   * - Sends confirmation notifications (email, WhatsApp)
   * - Creates telehealth session if type is telehealth
   *
   * Validations:
   * - Patient and doctor must exist and belong to tenant
   * - No conflicting appointments for the doctor
   * - Required fields must be present
   */
  static async create(tenantId: string, data: CreateAppointmentInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // 1. Calculate dynamic duration if lab test or package is selected
    let duration = data.duration || 30

    if (data.labTestId) {
      const labTest = await db.labTest.findUnique({
        where: { id: data.labTestId },
        select: { durationMinutes: true },
      })
      if (labTest) duration = labTest.durationMinutes
    } else if (data.labPackageId) {
      const labPackage = await db.labPackage.findUnique({
        where: { id: data.labPackageId },
        select: { durationMinutes: true, tests: { select: { durationMinutes: true } } },
      })
      if (labPackage) {
        // Use package duration override if set, otherwise sum of tests
        if (labPackage.durationMinutes) {
          duration = labPackage.durationMinutes
        } else if (labPackage.tests && labPackage.tests.length > 0) {
          duration = labPackage.tests.reduce((sum: number, t: any) => sum + (t.durationMinutes || 0), 0)
        }
      }
    }

    // 2. Check for appointment conflicts
    const conflictCheck = await checkAppointmentConflict({
      tenantId,
      doctorId: data.doctorId,
      appointmentDate: new Date(data.appointmentDate),
      duration: duration,
    })

    if (conflictCheck.hasConflict) {
      throw new Error(conflictCheck.message || "Doctor is not available at this time")
    }

    // 3. Create appointment
    const appointment = await db.appointment.create({
      data: {
        ...data,
        tenantId,
        appointmentDate: new Date(data.appointmentDate),
        duration: duration,
        status: data.status || "scheduled",
        reasonForVisit: data.reason || "", // Required field
        metadata:
          data.labTestId || data.labPackageId
            ? {
                labTestId: data.labTestId,
                labPackageId: data.labPackageId,
              }
            : data.metadata,
      },
      include: {
        patient: true,
        doctor: true,
      },
    })

    console.log("✅ Appointment created:", appointment.id, "Type:", appointment.type)

    // 4. Send appointment confirmation email (async, don't block)
    this.sendConfirmationEmail(appointment.id, tenantId).catch((error) => {
      console.error("❌ Error sending appointment confirmation:", error.message)
    })

    // 5. Send WhatsApp confirmation (async, don't block)
    this.sendWhatsAppConfirmation(tenantId, appointment).catch((error) => {
      console.error("❌ Error sending WhatsApp confirmation:", error)
    })

    // 6. If telehealth appointment, create session and send invitation
    if (data.type === "telehealth") {
      this.setupTelehealthSession(appointment.id, tenantId).catch((error) => {
        console.error("❌ Error setting up telehealth session:", error)
      })
    }

    return appointment
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find appointment by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Appointment ID
   * @returns Appointment or null
   */
  static async findById(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const appointment = await db.appointment.findFirst({
      where: { id, tenantId },
      include: {
        patient: true,
        doctor: true,
      },
    })

    return appointment
  }

  /**
   * Find multiple appointments with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @param userRole - User role for filtering (optional)
   * @param userId - User ID for doctor filtering (optional)
   * @returns Paginated appointment list
   */
  static async findMany(
    tenantId: string,
    filters: AppointmentFilters = {},
    userRole?: string,
    userId?: string
  ): Promise<AppointmentListResult> {
    const { db } = await getTenantContext(tenantId)

    const { status, type, startDate, endDate, patientId, page = 1, limit = 20 } = filters

    let { doctorId } = filters

    // IMPORTANT: If user is a doctor, automatically filter to show only their appointments
    if (userRole === "doctor" && !doctorId && userId) {
      doctorId = userId
    }

    // Build where clause
    const where: any = { tenantId }

    if (status) where.status = status
    if (type) where.type = type
    if (patientId) where.patientId = patientId
    if (doctorId) where.doctorId = doctorId

    if (startDate || endDate) {
      where.appointmentDate = {}
      if (startDate) where.appointmentDate.gte = new Date(startDate)
      if (endDate) where.appointmentDate.lte = new Date(endDate)
    }

    // Execute queries in parallel
    const [total, appointments] = await Promise.all([
      db.appointment.count({ where }),
      db.appointment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { appointmentDate: "desc" },
        include: {
          patient: true,
          doctor: true,
        },
      }),
    ])

    return {
      appointments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update appointment with conflict detection
   *
   * @param tenantId - Tenant identifier
   * @param id - Appointment ID
   * @param data - Update data
   * @returns Updated appointment
   */
  static async update(tenantId: string, id: string, data: UpdateAppointmentInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // 1. Get the existing appointment first
    const existingAppointment = await this.findById(tenantId, id)
    if (!existingAppointment) {
      throw new Error("Appointment not found")
    }

    // 2. Check for conflicts if date or duration is being changed
    if (data.appointmentDate || data.duration) {
      const newDate = data.appointmentDate ? new Date(data.appointmentDate) : existingAppointment.appointmentDate
      const newDuration = data.duration ?? existingAppointment.duration

      const conflictCheck = await checkAppointmentConflict({
        tenantId,
        doctorId: existingAppointment.doctorId,
        appointmentDate: newDate,
        duration: newDuration,
        excludeAppointmentId: id, // Exclude current appointment from conflict check
      })

      if (conflictCheck.hasConflict) {
        throw new Error(conflictCheck.message || "Doctor is not available at this time")
      }
    }

    // 3. Update appointment
    await db.appointment.updateMany({
      where: { id, tenantId },
      data: {
        ...data,
        ...(data.appointmentDate && {
          appointmentDate: new Date(data.appointmentDate),
        }),
      },
    })

    const updatedAppointment = await db.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: true,
      },
    })

    // 4. Send notification for appointment update
    this.sendUpdateNotification(id, tenantId, existingAppointment, data).catch((error) => {
      console.error("Failed to send appointment notification:", error)
    })

    // 5. Send WhatsApp notifications (async, don't block)
    if (updatedAppointment) {
      this.sendWhatsAppUpdateNotification(tenantId, updatedAppointment, data).catch((error) => {
        console.error("Failed to send WhatsApp notification:", error)
      })
    }

    return updatedAppointment
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete (cancel) appointment
   *
   * @param tenantId - Tenant identifier
   * @param id - Appointment ID
   * @returns Deleted appointment
   */
  static async delete(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify appointment exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Appointment not found")
    }

    // Delete appointment
    const deleted = await db.appointment.deleteMany({
      where: { id, tenantId },
    })

    if (deleted.count === 0) {
      throw new Error("Appointment not found")
    }

    return { message: "Appointment deleted successfully" }
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Send appointment confirmation email
   *
   * @param appointmentId - Appointment ID
   * @param tenantId - Tenant identifier
   */
  private static async sendConfirmationEmail(appointmentId: string, tenantId: string): Promise<void> {
    try {
      console.log("📧 Sending appointment confirmation email...")
      const { AppointmentNotificationService } = await import("@healthai/services")
      await AppointmentNotificationService.sendAppointmentConfirmationEmail(appointmentId, tenantId)
      console.log("✅ Appointment confirmation email sent")
    } catch (error: any) {
      console.error("❌ Error sending appointment confirmation:", error.message)
      throw error
    }
  }

  /**
   * Send WhatsApp confirmation
   *
   * @param tenantId - Tenant identifier
   * @param appointment - Appointment data
   */
  private static async sendWhatsAppConfirmation(tenantId: string, appointment: any): Promise<void> {
    try {
      const { PatientCommsService } = await import("@healthai/services")
      const appointmentData = {
        appointmentDate: appointment.appointmentDate,
        type: appointment.type,
        doctorName: appointment.doctor?.firstName
          ? `${appointment.doctor.firstName} ${appointment.doctor.lastName}`
          : undefined,
      }
      await PatientCommsService.sendAppointmentConfirmation(tenantId, appointment.patient, appointmentData)
    } catch (error) {
      console.error("Failed to send WhatsApp confirmation", error)
      throw error
    }
  }

  /**
   * Setup telehealth session
   *
   * @param appointmentId - Appointment ID
   * @param tenantId - Tenant identifier
   */
  private static async setupTelehealthSession(appointmentId: string, tenantId: string): Promise<void> {
    console.log("📹 Creating telehealth session for appointment:", appointmentId)
    try {
      const { createTelehealthSession, sendTelehealthInvitation } = await import("@healthai/services")

      // Create telehealth session with Daily.co
      console.log("📹 Step 1: Creating Daily.co room...")
      const telehealthSession = await createTelehealthSession(appointmentId, tenantId)
      console.log("✅ Daily.co room created:", telehealthSession.roomUrl)

      // Send email invitation to patient
      console.log("📧 Step 2: Sending telehealth invitation email...")
      const emailResult = await sendTelehealthInvitation(appointmentId, tenantId)
      console.log("✅ Telehealth invitation email sent:", emailResult)
    } catch (error: any) {
      console.error("❌ Error setting up telehealth session:", error)
      console.error("❌ Error details:", {
        message: error.message,
        stack: error.stack,
        cause: error.cause,
      })
      throw error
    }
  }

  /**
   * Send update notification
   *
   * @param appointmentId - Appointment ID
   * @param tenantId - Tenant identifier
   * @param existingAppointment - Existing appointment data
   * @param updateData - Update data
   */
  private static async sendUpdateNotification(
    appointmentId: string,
    tenantId: string,
    existingAppointment: any,
    updateData: UpdateAppointmentInput
  ): Promise<void> {
    try {
      const { AppointmentNotificationService } = await import("@healthai/services")

      // Determine notification type
      if (updateData.status === "confirmed" && existingAppointment.status !== "confirmed") {
        await AppointmentNotificationService.sendAppointmentConfirmationEmail(appointmentId, tenantId)
      } else if (updateData.status === "cancelled") {
        await AppointmentNotificationService.sendAppointmentCancellationEmail(appointmentId, tenantId)
      } else {
        // Assume update if date/time changed or just general update
        if (updateData.appointmentDate) {
          await AppointmentNotificationService.sendAppointmentUpdateEmail(appointmentId, tenantId)
        }
      }
    } catch (error) {
      console.error("Failed to send appointment notification:", error)
      throw error
    }
  }

  /**
   * Send WhatsApp update notification
   *
   * @param tenantId - Tenant identifier
   * @param appointment - Updated appointment data
   * @param updateData - Update data
   */
  private static async sendWhatsAppUpdateNotification(
    tenantId: string,
    appointment: any,
    updateData: UpdateAppointmentInput
  ): Promise<void> {
    try {
      const { PatientCommsService } = await import("@healthai/services")
      const appointmentData = {
        appointmentDate: appointment.appointmentDate,
        type: appointment.type,
        doctorName: appointment.doctor?.firstName
          ? `${appointment.doctor.firstName} ${appointment.doctor.lastName}`
          : undefined,
      }

      if (updateData.status === "cancelled") {
        await PatientCommsService.sendAppointmentCancellation(tenantId, appointment.patient, appointmentData)
      } else if (updateData.appointmentDate) {
        // Date/time changed - send confirmation for new time
        await PatientCommsService.sendAppointmentConfirmation(tenantId, appointment.patient, appointmentData)
      }
    } catch (error) {
      console.error("Failed to send WhatsApp notification", error)
      throw error
    }
  }

  /**
   * Get appointment statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Appointment statistics
   */
  static async getStatistics(tenantId: string): Promise<{
    total: number
    byStatus: Record<string, number>
    byType: Record<string, number>
  }> {
    const { db } = await getTenantContext(tenantId)

    const [total, byStatus, byType] = await Promise.all([
      db.appointment.count({ where: { tenantId } }),
      db.appointment.groupBy({
        by: ["status"],
        where: { tenantId },
        _count: true,
      }),
      db.appointment.groupBy({
        by: ["type"],
        where: { tenantId },
        _count: true,
      }),
    ])

    return {
      total,
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status || "unknown", s._count])),
      byType: Object.fromEntries(byType.map((t) => [t.type || "unknown", t._count])),
    }
  }

  /**
   * Get appointments by patient
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @param limit - Maximum results
   * @returns Array of appointments
   */
  static async findByPatient(tenantId: string, patientId: string, limit: number = 10): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const appointments = await db.appointment.findMany({
      where: {
        tenantId,
        patientId,
      },
      take: limit,
      orderBy: { appointmentDate: "desc" },
      include: {
        doctor: true,
      },
    })

    return appointments
  }

  /**
   * Get appointments by doctor
   *
   * @param tenantId - Tenant identifier
   * @param doctorId - Doctor ID
   * @param limit - Maximum results
   * @returns Array of appointments
   */
  static async findByDoctor(tenantId: string, doctorId: string, limit: number = 10): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const appointments = await db.appointment.findMany({
      where: {
        tenantId,
        doctorId,
      },
      take: limit,
      orderBy: { appointmentDate: "desc" },
      include: {
        patient: true,
      },
    })

    return appointments
  }
}
