/**
 * OPD Active Consultations API Route
 * Location: apps/hospital/app/api/v1/opd/consultations/route.ts
 *
 * GET — Fetch active consultations (appointments with status IN_CONSULTATION)
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/consultations
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 3.1
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { getHospitalTenantContext } from "@healthai/database";
import { isOpdConsultationError } from "@/services/opd/consultation";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  successResponse,
  errorResponse,
  verifyAuth,
  handleApiError,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for active consultations API errors */
const LOG_PREFIX = "OPD Consultations API";

/**
 * Appointment status indicating an active consultation
 *
 * CRITICAL: This constant MUST match the Prisma AppointmentStatus enum value.
 * The correct value is "IN_PROGRESS" (not "IN_CONSULTATION").
 * This aligns with the queue token status "in_consultation" → Appointment status "IN_PROGRESS"
 * mapping established in the Queue→Appointment sync fix (Bug #2).
 */
const IN_PROGRESS_STATUS = "IN_PROGRESS";

// =============================================================================
// GET — Active Consultations List
// =============================================================================

/**
 * GET /api/v1/opd/consultations
 *
 * Returns appointments currently in consultation status (IN_PROGRESS) for the tenant.
 * Includes resolved patient and provider names for display without additional queries.
 * Supports optional filtering by providerId, departmentId, and date.
 *
 * @route GET /api/v1/opd/consultations
 * @access Requires authentication and appointment:read permission
 * @returns {Array} Active consultation appointments with patient/provider names
 *
 * @example
 * GET /api/v1/opd/consultations?providerId=doc1&date=2025-01-15
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const filters = parseQueryFilters(request);
    const consultations = await fetchActiveConsultations(
      auth.session.tenantId,
      filters,
    );

    return successResponse(consultations);
  } catch (error) {
    return handleApiError(error, isOpdConsultationError, LOG_PREFIX);
  }
}

export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for consultation read operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.READ)(
    session as Parameters<ReturnType<typeof requirePermission>>[0],
    request,
  );
  if (!authz.authorized) {
    return errorResponse(authz.error.code, authz.error.message, 403, {
      requiredPermission: authz.error.requiredPermission,
    });
  }
  return undefined;
}

/** Parsed query filter shape for active consultations */
interface ConsultationFilters {
  providerId?: string;
  departmentId?: string;
  date?: string;
}

/**
 * Parses query string parameters into consultation filters
 *
 * @param request - Incoming Next.js request
 * @returns Parsed filter object
 */
function parseQueryFilters(request: NextRequest): ConsultationFilters {
  const params = request.nextUrl.searchParams;
  const filters: ConsultationFilters = {};

  const providerId = params.get("providerId");
  if (providerId) filters.providerId = providerId;

  const departmentId = params.get("departmentId");
  if (departmentId) filters.departmentId = departmentId;

  const date = params.get("date");
  if (date) filters.date = date;

  return filters;
}

/**
 * Fetches appointments with IN_PROGRESS status from the database
 *
 * CRITICAL: Uses IN_PROGRESS_STATUS constant which aligns with the Prisma
 * AppointmentStatus enum. This query now includes patient and provider names
 * resolved via joins to avoid "Unknown Patient" display issues.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param filters - Optional filters for providerId, departmentId, date
 * @returns Array of active consultation appointment records with resolved names
 */
async function fetchActiveConsultations(
  tenantId: string,
  filters: ConsultationFilters,
) {
  const { db } = await getHospitalTenantContext(tenantId);

  const where: Record<string, unknown> = {
    tenantId,
    status: IN_PROGRESS_STATUS,
  };

  if (filters.providerId) where.providerId = filters.providerId;
  if (filters.departmentId) where.departmentId = filters.departmentId;
  if (filters.date) {
    const dateObj = new Date(filters.date);
    where.appointmentDate = dateObj;
  }

  const appointments = await db.appointment.findMany({
    where,
    select: {
      id: true,
      patientId: true,
      providerId: true,
      departmentId: true,
      appointmentDate: true,
      startTime: true,
      status: true,
      consultationType: true,
      vitalsRecorded: true,
    },
    orderBy: { startTime: "asc" },
  });

  // Resolve patient and provider names for each appointment
  const enriched = await Promise.all(
    appointments.map(async (appt) => {
      const patient = await db.patient.findFirst({
        where: { id: appt.patientId, tenantId },
        select: { firstName: true, lastName: true },
      });

      const provider = appt.providerId
        ? await db.staffMember.findFirst({
            where: { id: appt.providerId, tenantId },
            select: { firstName: true, lastName: true },
          })
        : null;

      return {
        ...appt,
        patientName: patient
          ? [patient.firstName, patient.lastName].filter(Boolean).join(" ")
          : null,
        providerName: provider
          ? [provider.firstName, provider.lastName].filter(Boolean).join(" ")
          : null,
      };
    }),
  );

  return enriched;
}
