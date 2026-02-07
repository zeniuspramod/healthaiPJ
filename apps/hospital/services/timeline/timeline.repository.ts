/**
 * Clinical Timeline Repository
 * Location: apps/hospital/services/timeline/timeline.repository.ts
 *
 * Data access layer for aggregating clinical timeline events from
 * multiple Prisma models (Appointment, MedicalRecord, Prescription,
 * Diagnosis, PatientDocument). CRUD only — no business logic.
 * Tenant isolation enforced on all queries.
 *
 * @module TimelineRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type { TimelineEvent } from "./timeline.contract";

// =============================================================================
// TYPES
// =============================================================================

/** Query filters passed from the service layer */
export interface TimelineFilters {
  tenantId: string;
  patientId: string;
  type?: string;
  keyword?: string;
  fromDate?: Date;
  toDate?: Date;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Timeline Repository — Aggregates events from multiple clinical models
 *
 * Queries Appointments, MedicalRecords, Prescriptions, Diagnoses,
 * and PatientDocuments, then normalizes them into TimelineEvent objects.
 *
 * @class TimelineRepository
 */
export class TimelineRepository {
  /**
   * Fetches all timeline events for a patient matching the given filters
   *
   * Queries each source model in parallel, maps results to TimelineEvent,
   * and returns the combined unsorted array. Sorting and pagination
   * are handled by the service layer.
   *
   * @param filters - Query filters including tenant, patient, type, keyword, dates
   * @returns Array of timeline events (unsorted)
   *
   * @example
   * ```typescript
   * const events = await TimelineRepository.fetchEvents({
   *   tenantId: 't1', patientId: 'p1', type: 'opd',
   * })
   * ```
   */
  static async fetchEvents(filters: TimelineFilters): Promise<TimelineEvent[]> {
    const fetchers = this.selectFetchers(filters.type);
    const results = await Promise.all(fetchers.map((fn) => fn(filters)));

    return results.flat();
  }

  // ---------------------------------------------------------------------------
  // PRIVATE — FETCHER SELECTION
  // ---------------------------------------------------------------------------

  /**
   * Selects which fetcher functions to run based on the event type filter
   *
   * @param type - Optional event type filter
   * @returns Array of fetcher functions to execute
   */
  private static selectFetchers(
    type?: string,
  ): Array<(f: TimelineFilters) => Promise<TimelineEvent[]>> {
    if (!type) {
      return [
        this.fetchAppointments,
        this.fetchDiagnoses,
        this.fetchPrescriptions,
      ];
    }

    const appointmentTypes = [
      "opd",
      "emergency",
      "teleconsult",
      "home_visit",
      "ipd",
    ];
    if (appointmentTypes.includes(type)) return [this.fetchAppointments];
    if (type === "diagnosis") return [this.fetchDiagnoses];
    if (type === "prescription") return [this.fetchPrescriptions];

    return [
      this.fetchAppointments,
      this.fetchDiagnoses,
      this.fetchPrescriptions,
    ];
  }

  // ---------------------------------------------------------------------------
  // PRIVATE — APPOINTMENT EVENTS
  // ---------------------------------------------------------------------------

  /**
   * Fetches appointment-based timeline events
   *
   * @param filters - Query filters
   * @returns Appointment events mapped to TimelineEvent
   */
  private static async fetchAppointments(
    filters: TimelineFilters,
  ): Promise<TimelineEvent[]> {
    const { db } = await getHospitalTenantContext(filters.tenantId);
    const where = buildAppointmentWhere(filters);

    const appointments = await db.appointment.findMany({
      where,
      orderBy: { appointmentDate: "desc" },
      take: 200,
    });

    return appointments.map(mapAppointmentToEvent);
  }

  // ---------------------------------------------------------------------------
  // PRIVATE — DIAGNOSIS EVENTS
  // ---------------------------------------------------------------------------

  /**
   * Fetches diagnosis-based timeline events
   *
   * @param filters - Query filters
   * @returns Diagnosis events mapped to TimelineEvent
   */
  private static async fetchDiagnoses(
    filters: TimelineFilters,
  ): Promise<TimelineEvent[]> {
    const { db } = await getHospitalTenantContext(filters.tenantId);
    const where = buildDiagnosisWhere(filters);

    const diagnoses = await db.diagnosis.findMany({
      where,
      orderBy: { diagnosedAt: "desc" },
      take: 200,
    });

    return diagnoses.map(mapDiagnosisToEvent);
  }

  // ---------------------------------------------------------------------------
  // PRIVATE — PRESCRIPTION EVENTS
  // ---------------------------------------------------------------------------

  /**
   * Fetches prescription-based timeline events
   *
   * @param filters - Query filters
   * @returns Prescription events mapped to TimelineEvent
   */
  private static async fetchPrescriptions(
    filters: TimelineFilters,
  ): Promise<TimelineEvent[]> {
    const { db } = await getHospitalTenantContext(filters.tenantId);
    const where = buildPrescriptionWhere(filters);

    const prescriptions = await db.prescription.findMany({
      where,
      orderBy: { prescriptionDate: "desc" },
      take: 200,
    });

    return prescriptions.map(mapPrescriptionToEvent);
  }
}

// =============================================================================
// WHERE CLAUSE BUILDERS
// =============================================================================

/**
 * Builds Prisma where clause for appointment queries
 *
 * @param filters - Query filters
 * @returns Prisma-compatible where object
 */
function buildAppointmentWhere(
  filters: TimelineFilters,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    tenantId: filters.tenantId,
    patientId: filters.patientId,
  };

  if (filters.fromDate || filters.toDate) {
    where.appointmentDate = {
      ...(filters.fromDate ? { gte: filters.fromDate } : {}),
      ...(filters.toDate ? { lte: filters.toDate } : {}),
    };
  }

  if (filters.keyword) {
    where.OR = [
      { reasonForVisit: { contains: filters.keyword, mode: "insensitive" } },
      { notes: { contains: filters.keyword, mode: "insensitive" } },
    ];
  }

  return where;
}

/**
 * Builds Prisma where clause for diagnosis queries
 *
 * @param filters - Query filters
 * @returns Prisma-compatible where object
 */
function buildDiagnosisWhere(
  filters: TimelineFilters,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    tenantId: filters.tenantId,
    patientId: filters.patientId,
  };

  if (filters.fromDate || filters.toDate) {
    where.diagnosedAt = {
      ...(filters.fromDate ? { gte: filters.fromDate } : {}),
      ...(filters.toDate ? { lte: filters.toDate } : {}),
    };
  }

  if (filters.keyword) {
    where.OR = [
      { diagnosisName: { contains: filters.keyword, mode: "insensitive" } },
      {
        diagnosisDescription: {
          contains: filters.keyword,
          mode: "insensitive",
        },
      },
    ];
  }

  return where;
}

/**
 * Builds Prisma where clause for prescription queries
 *
 * @param filters - Query filters
 * @returns Prisma-compatible where object
 */
function buildPrescriptionWhere(
  filters: TimelineFilters,
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    tenantId: filters.tenantId,
    patientId: filters.patientId,
  };

  if (filters.fromDate || filters.toDate) {
    where.prescriptionDate = {
      ...(filters.fromDate ? { gte: filters.fromDate } : {}),
      ...(filters.toDate ? { lte: filters.toDate } : {}),
    };
  }

  if (filters.keyword) {
    where.OR = [
      { medicationName: { contains: filters.keyword, mode: "insensitive" } },
      { instructions: { contains: filters.keyword, mode: "insensitive" } },
    ];
  }

  return where;
}

// =============================================================================
// EVENT MAPPERS
// =============================================================================

/** Maps a raw Appointment record to a TimelineEvent */
function mapAppointmentToEvent(record: Record<string, unknown>): TimelineEvent {
  const consultationType = String(
    record.consultationType ?? "opd",
  ).toLowerCase();
  const typeMap: Record<string, string> = {
    routine_checkup: "opd",
    follow_up: "opd",
    emergency: "emergency",
    teleconsultation: "teleconsult",
  };

  return {
    id: String(record.id),
    eventType: typeMap[consultationType] ?? "opd",
    eventDate: record.appointmentDate as Date,
    title: `${capitalize(typeMap[consultationType] ?? "OPD")} Appointment`,
    description: record.reasonForVisit as string | null,
    providerId: record.providerId as string | null,
    providerName: record.providerName as string | null,
    departmentId: record.departmentId as string | null,
    status: record.status as string | null,
    metadata: { tokenNumber: record.tokenNumber, consultationType },
  };
}

/** Maps a raw Diagnosis record to a TimelineEvent */
function mapDiagnosisToEvent(record: Record<string, unknown>): TimelineEvent {
  return {
    id: String(record.id),
    eventType: "diagnosis",
    eventDate: record.diagnosedAt as Date,
    title: `Diagnosis: ${String(record.diagnosisName)}`,
    description: record.diagnosisDescription as string | null,
    providerId: record.diagnosedBy as string | null,
    providerName: null,
    departmentId: null,
    status: record.status as string | null,
    metadata: {
      icdCode: record.icd10Code,
      diagnosisType: record.diagnosisType,
    },
  };
}

/** Maps a raw Prescription record to a TimelineEvent */
function mapPrescriptionToEvent(
  record: Record<string, unknown>,
): TimelineEvent {
  return {
    id: String(record.id),
    eventType: "prescription",
    eventDate: record.prescriptionDate as Date,
    title: `Prescription: ${String(record.medicationName)}`,
    description: `${String(record.dosage)} - ${String(record.frequency)} for ${String(record.duration)}`,
    providerId: record.providerId as string | null,
    providerName: record.providerName as string | null,
    departmentId: null,
    status: record.status as string | null,
    metadata: { dosageForm: record.dosageForm, route: record.route },
  };
}

// =============================================================================
// UTILITY
// =============================================================================

/**
 * Capitalizes the first letter of a string
 *
 * @param str - String to capitalize
 * @returns Capitalized string
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
