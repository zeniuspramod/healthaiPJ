/**
 * Clinical Timeline Service
 * Location: apps/hospital/services/timeline/timeline.service.ts
 *
 * Business logic for the clinical timeline. Aggregates events from
 * multiple sources, applies sorting, filtering, keyword search,
 * and pagination. Integrates audit logging for DISHA compliance.
 *
 * @module TimelineService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import { AuditLogger, AuditResource } from "@/lib/security";
import { TimelineRepository } from "./timeline.repository";
import type { TimelineFilters } from "./timeline.repository";
import type {
  TimelineQueryParams,
  TimelineResponse,
  TimelineEvent,
} from "./timeline.contract";

// =============================================================================
// ERRORS (inline — lightweight domain, no separate errors file needed)
// =============================================================================

/** Patient not found error for timeline context */
class TimelineError extends Error {
  public readonly code = "HOSP_TIMELINE_NF_PATIENT_NOT_FOUND";
  public readonly statusCode = 404;

  constructor(patientId: string) {
    super("Patient not found");
    this.name = "TimelineError";
  }

  /** Converts to standard API error response */
  toResponse(): { success: false; error: Record<string, unknown> } {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

/**
 * Type guard for TimelineError
 *
 * @param error - Unknown error to check
 * @returns True if the error is a TimelineError
 */
export function isTimelineError(error: unknown): error is TimelineError {
  return error instanceof TimelineError;
}

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Timeline Service — Aggregates and paginates clinical timeline events
 *
 * Fetches events from multiple models, sorts chronologically,
 * applies keyword filtering, and returns paginated results.
 *
 * @class TimelineService
 */
export class TimelineService {
  /**
   * Retrieves a paginated clinical timeline for a patient
   *
   * Aggregates events from Appointments, Diagnoses, and Prescriptions,
   * sorts them chronologically (newest first), applies keyword filtering,
   * and returns a paginated response.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose timeline to retrieve
   * @param params - Query parameters (type, keyword, dates, pagination)
   * @returns Paginated timeline response
   * @throws {TimelineError} If patient not found
   *
   * @example
   * ```typescript
   * const timeline = await TimelineService.getTimeline('t1', 'p1', {
   *   type: 'opd', page: 1, pageSize: 20,
   * })
   * ```
   */
  static async getTimeline(
    tenantId: string,
    patientId: string,
    params: TimelineQueryParams,
  ): Promise<TimelineResponse> {
    await this.ensurePatientExists(tenantId, patientId);

    const filters = this.buildFilters(tenantId, patientId, params);
    const allEvents = await TimelineRepository.fetchEvents(filters);
    const sorted = this.sortChronologically(allEvents);
    const paginated = this.paginate(sorted, params.page, params.pageSize);

    await this.logTimelineAccess(tenantId, patientId);

    return paginated;
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Ensures the patient exists within the tenant
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to verify
   * @throws {TimelineError} If patient not found
   */
  private static async ensurePatientExists(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw new TimelineError(patientId);
  }

  /**
   * Builds timeline filters from query parameters
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient identifier
   * @param params - Query parameters
   * @returns Structured filters for the repository
   */
  private static buildFilters(
    tenantId: string,
    patientId: string,
    params: TimelineQueryParams,
  ): TimelineFilters {
    return {
      tenantId,
      patientId,
      type: params.type,
      keyword: params.keyword,
      fromDate: params.fromDate,
      toDate: params.toDate,
    };
  }

  /**
   * Sorts events chronologically, newest first
   *
   * @param events - Unsorted timeline events
   * @returns Events sorted by eventDate descending
   */
  private static sortChronologically(events: TimelineEvent[]): TimelineEvent[] {
    return events.sort((a, b) => b.eventDate.getTime() - a.eventDate.getTime());
  }

  /**
   * Paginates sorted events and builds the response envelope
   *
   * @param events - All sorted events
   * @param page - Current page number
   * @param pageSize - Items per page
   * @returns Paginated timeline response
   */
  private static paginate(
    events: TimelineEvent[],
    page: number,
    pageSize: number,
  ): TimelineResponse {
    const total = events.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const data = events.slice(start, start + pageSize);

    return {
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  /**
   * Logs timeline access for audit compliance
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient whose timeline was accessed
   */
  private static async logTimelineAccess(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      fieldsAccessed: ["clinical_timeline"],
      description: "Clinical timeline viewed",
    });
  }
}
