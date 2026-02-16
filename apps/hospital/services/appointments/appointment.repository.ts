/**
 * Appointment Repository
 * Location: apps/hospital/services/appointments/appointment.repository.ts
 *
 * Data access layer for the Appointment domain.
 * Wraps Appointment + QueueToken Prisma models for check-in workflows.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module AppointmentRepository
 */

import { getHospitalTenantContext, HospitalClient } from "@healthai/database";
import type { AppointmentResponse } from "./appointment.contract";
import { databaseError } from "./appointment.errors";
import {
  toPrismaConsultationType,
  formatTokenNumber,
  getTokenPrefix,
  getStartOfDay,
  toAppointmentResponse,
} from "./appointment.helpers";
import type { AppointmentWithTokenRecord } from "./appointment.helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Data shape for creating an appointment with a queue token */
export interface CreateAppointmentWithTokenData {
  patientId: string;
  consultationType: string;
  departmentId?: string;
  providerId?: string;
  reasonForVisit?: string;
  symptoms?: string;
  priority: string;
}

/** Prisma transaction client type (subset of HospitalClient used inside $transaction) */
type TransactionClient = Omit<
  InstanceType<typeof HospitalClient>,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

// =============================================================================
// CONSTANTS
// =============================================================================

/** Fields to include when querying appointments with their queue token */
const QUEUE_TOKEN_INCLUDE = {
  queueToken: true,
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Resolves patient display name from the Patient table within a transaction
 *
 * Queries the Patient table to get firstName and lastName, then combines them
 * into a single display name. Returns null if patient not found.
 *
 * @param tx - Prisma transaction client
 * @param tenantId - Tenant identifier for isolation
 * @param patientId - Patient ID to resolve name for
 * @returns Patient display name (firstName + lastName) or null if not found
 */
async function resolvePatientNameInTx(
  tx: TransactionClient,
  tenantId: string,
  patientId: string,
): Promise<string | null> {
  const patient = await tx.patient.findFirst({
    where: { id: patientId, tenantId },
    select: { firstName: true, lastName: true },
  });

  if (!patient) return null;

  return [patient.firstName, patient.lastName].filter(Boolean).join(" ");
}

/**
 * Resolves provider display name from the StaffMember table within a transaction
 *
 * Queries the StaffMember table to get firstName and lastName, then combines them
 * into a single display name. Returns null if provider not found or providerId is null.
 *
 * @param tx - Prisma transaction client
 * @param tenantId - Tenant identifier for isolation
 * @param providerId - Provider ID to resolve name for (nullable)
 * @returns Provider display name (firstName + lastName) or null if not found
 */
async function resolveProviderNameInTx(
  tx: TransactionClient,
  tenantId: string,
  providerId: string | null,
): Promise<string | null> {
  if (!providerId) return null;

  const provider = await tx.staffMember.findFirst({
    where: { id: providerId, tenantId },
    select: { firstName: true, lastName: true },
  });

  if (!provider) return null;

  return [provider.firstName, provider.lastName].filter(Boolean).join(" ");
}

/** Default appointment duration in milliseconds (30 minutes) */
const DEFAULT_DURATION_MS = 30 * 60 * 1000;

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Appointment Repository — Data access layer for appointment operations
 *
 * Wraps the Appointment and QueueToken Prisma models. Creates both records
 * together in a transaction during check-in. Tenant isolation enforced
 * on all queries via tenantId filtering.
 *
 * @class AppointmentRepository
 */
export class AppointmentRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Creates an Appointment and QueueToken together in a transaction
   *
   * Generates a unique token number for the day based on queue type,
   * then creates both records atomically.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Appointment creation data including consultation type and priority
   * @returns Created appointment with token information
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const appt = await AppointmentRepository.createWithToken('t1', {
   *   patientId: 'p1',
   *   consultationType: 'opd',
   *   priority: 'normal',
   * })
   * ```
   */
  static async createWithToken(
    tenantId: string,
    data: CreateAppointmentWithTokenData,
  ): Promise<AppointmentResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const now = new Date();
      const queueDate = getStartOfDay(now);
      const queueType = data.consultationType;
      const tokenPrefix = getTokenPrefix(queueType);

      const result = await db.$transaction(async (tx) => {
        // Resolve patient and provider names BEFORE creating the token
        const patientName = await resolvePatientNameInTx(
          tx,
          tenantId,
          data.patientId,
        );
        const providerName = await resolveProviderNameInTx(
          tx,
          tenantId,
          data.providerId ?? null,
        );

        const nextSequence = await AppointmentRepository.getNextSequenceInTx(
          tx,
          tenantId,
          queueDate,
          queueType,
        );

        const tokenNumber = formatTokenNumber(tokenPrefix, nextSequence);
        const displayToken = tokenNumber;

        const queueToken = await tx.queueToken.create({
          data: buildQueueTokenData(
            tenantId,
            data,
            queueDate,
            tokenNumber,
            displayToken,
            tokenPrefix,
            nextSequence,
            now,
            patientName,
            providerName,
          ) as Parameters<typeof tx.queueToken.create>[0]["data"],
        });

        return tx.appointment.create({
          data: buildAppointmentData(
            tenantId,
            data,
            now,
            queueToken.id,
            tokenNumber,
          ) as Parameters<typeof tx.appointment.create>[0]["data"],
          include: QUEUE_TOKEN_INCLUDE,
        });
      });

      return toAppointmentResponse(
        result as unknown as AppointmentWithTokenRecord,
      );
    } catch (error) {
      if (error instanceof Error && error.name === "AppointmentError")
        throw error;
      throw databaseError("createWithToken");
    }
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Finds an appointment by ID with tenant isolation, including QueueToken
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to look up
   * @returns Appointment response or null if not found
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const appt = await AppointmentRepository.findById('t1', 'appt-123')
   * ```
   */
  static async findById(
    tenantId: string,
    appointmentId: string,
  ): Promise<AppointmentResponse | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const record = await db.appointment.findFirst({
        where: { id: appointmentId, tenantId },
        include: QUEUE_TOKEN_INCLUDE,
      });

      if (!record) return null;
      return toAppointmentResponse(
        record as unknown as AppointmentWithTokenRecord,
      );
    } catch (error) {
      throw databaseError("findById");
    }
  }

  /**
   * Finds all appointments for a patient, ordered by date descending
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose appointments to retrieve
   * @returns Array of appointment responses (newest first)
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const appts = await AppointmentRepository.findByPatientId('t1', 'p1')
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
  ): Promise<AppointmentResponse[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const records = await db.appointment.findMany({
        where: { tenantId, patientId },
        include: QUEUE_TOKEN_INCLUDE,
        orderBy: { appointmentDate: "desc" },
      });

      return records.map((r) =>
        toAppointmentResponse(r as unknown as AppointmentWithTokenRecord),
      );
    } catch (error) {
      throw databaseError("findByPatientId");
    }
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  /**
   * Updates the status of an appointment with tenant isolation
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to update
   * @param status - New appointment status
   * @returns Updated appointment response
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const appt = await AppointmentRepository.updateStatus('t1', 'appt-123', 'CHECKED_IN')
   * ```
   */
  static async updateStatus(
    tenantId: string,
    appointmentId: string,
    status: string,
  ): Promise<AppointmentResponse> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      const updateData = buildStatusUpdateData(status);

      await db.appointment.updateMany({
        where: { id: appointmentId, tenantId },
        data: updateData,
      });

      const updated = await db.appointment.findFirst({
        where: { id: appointmentId, tenantId },
        include: QUEUE_TOKEN_INCLUDE,
      });

      return toAppointmentResponse(
        updated as unknown as AppointmentWithTokenRecord,
      );
    } catch (error) {
      throw databaseError("updateStatus");
    }
  }

  // ---------------------------------------------------------------------------
  // TOKEN SEQUENCE
  // ---------------------------------------------------------------------------

  /**
   * Gets the next token sequence number for a given day and queue type
   *
   * Counts existing tokens for the day/type combination and returns the next number.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param queueDate - Date for which to get the next sequence
   * @param queueType - Queue type (e.g., 'opd', 'emergency')
   * @returns Next sequence number (1-based)
   * @throws {AppointmentError} If database operation fails
   *
   * @example
   * ```typescript
   * const next = await AppointmentRepository.getNextTokenSequence('t1', new Date(), 'opd')
   * // 1 (first token of the day) or 5 (fifth token)
   * ```
   */
  static async getNextTokenSequence(
    tenantId: string,
    queueDate: Date,
    queueType: string,
  ): Promise<number> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return AppointmentRepository.getNextSequenceInTx(
        db as unknown as TransactionClient,
        tenantId,
        queueDate,
        queueType,
      );
    } catch (error) {
      throw databaseError("getNextTokenSequence");
    }
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Gets the next token sequence within a transaction or db context
   *
   * @param tx - Prisma transaction client or db client
   * @param tenantId - Tenant identifier
   * @param queueDate - Date for the queue
   * @param queueType - Queue type
   * @returns Next sequence number (1-based)
   */
  private static async getNextSequenceInTx(
    tx: TransactionClient,
    tenantId: string,
    queueDate: Date,
    queueType: string,
  ): Promise<number> {
    const startOfDay = getStartOfDay(queueDate);
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const count = await tx.queueToken.count({
      where: {
        tenantId,
        queueType,
        queueDate: { gte: startOfDay, lte: endOfDay },
      },
    });

    return count + 1;
  }
}

// =============================================================================
// DATA BUILDERS (private helpers to keep methods under 30 lines)
// =============================================================================

/**
 * Builds the QueueToken creation data object with resolved patient and provider names
 *
 * CRITICAL: This function now includes patientName and providerName fields that are
 * resolved from the Patient and StaffMember tables. These names are cached in the
 * QueueToken for quick display without requiring joins on every queue query.
 *
 * @param tenantId - Tenant identifier
 * @param data - Appointment creation data
 * @param queueDate - Queue date (start of day)
 * @param tokenNumber - Formatted token number
 * @param displayToken - Display token string
 * @param tokenPrefix - Token prefix
 * @param sequence - Token sequence number
 * @param now - Current timestamp
 * @param patientName - Resolved patient display name (firstName + lastName)
 * @param providerName - Resolved provider display name (firstName + lastName)
 * @returns QueueToken creation data for Prisma
 */
function buildQueueTokenData(
  tenantId: string,
  data: CreateAppointmentWithTokenData,
  queueDate: Date,
  tokenNumber: string,
  displayToken: string,
  tokenPrefix: string,
  sequence: number,
  now: Date,
  patientName: string | null,
  providerName: string | null,
): Record<string, unknown> {
  return {
    tenantId,
    tokenNumber,
    tokenPrefix,
    tokenSequence: sequence,
    displayToken,
    patientId: data.patientId,
    patientName,
    providerId: data.providerId ?? null,
    providerName,
    departmentId: data.departmentId ?? null,
    queueDate,
    issueTime: now,
    queueType: data.consultationType,
    status: "waiting",
    priority: data.priority,
    isEmergency: data.priority === "emergency",
  };
}

/**
 * Builds the Appointment creation data object
 *
 * @param tenantId - Tenant identifier
 * @param data - Appointment creation data
 * @param now - Current timestamp
 * @param queueTokenId - ID of the created QueueToken
 * @param tokenNumber - Formatted token number
 * @returns Appointment creation data for Prisma
 */
function buildAppointmentData(
  tenantId: string,
  data: CreateAppointmentWithTokenData,
  now: Date,
  queueTokenId: string,
  tokenNumber: string,
): Record<string, unknown> {
  return {
    tenantId,
    patientId: data.patientId,
    providerId: data.providerId ?? "unassigned",
    departmentId: data.departmentId ?? null,
    consultationType: toPrismaConsultationType(data.consultationType),
    appointmentDate: now,
    startTime: now,
    endTime: new Date(now.getTime() + 30 * 60 * 1000),
    status: "CHECKED_IN",
    checkedInAt: now,
    queueTokenId,
    tokenNumber,
    tokenIssueTime: now,
    reasonForVisit: data.reasonForVisit ?? null,
    symptoms: data.symptoms ?? null,
    priority: data.priority,
    isEmergency: data.priority === "emergency",
    bookingSource: "reception",
  };
}

/**
 * Builds the status update data with timestamp fields
 *
 * @param status - New appointment status
 * @returns Update data object with appropriate timestamp fields
 */
function buildStatusUpdateData(status: string): Record<string, unknown> {
  const now = new Date();
  const updateData: Record<string, unknown> = { status };

  if (status === "CHECKED_IN") {
    updateData.checkedInAt = now;
  }
  if (status === "IN_PROGRESS") {
    updateData.consultationStartTime = now;
  }
  if (status === "COMPLETED") {
    updateData.consultationEndTime = now;
    updateData.checkedOutAt = now;
  }
  if (status === "CANCELLED") {
    updateData.cancelledAt = now;
  }
  if (status === "NO_SHOW") {
    updateData.noShowMarkedAt = now;
  }

  return updateData;
}
