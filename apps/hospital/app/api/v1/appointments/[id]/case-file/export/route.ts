/**
 * Case File PDF Export API Route
 * Location: apps/hospital/app/api/v1/appointments/[id]/case-file/export/route.ts
 *
 * POST - Export case file as PDF (stub — returns placeholder)
 *
 * Security: RBAC (consultation:read), rate limiting (reports preset),
 * audit logging (DISHA)
 *
 * @route POST /api/v1/appointments/:id/case-file/export
 * @access Requires authentication and consultation:read permission
 *
 * Requirements: 21.4
 */

import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { AppointmentService } from "@/services/appointments/appointment.service";
import { isAppointmentError } from "@/services/appointments";
import { requirePermission, Resource, Action } from "@/lib/security";
import {
  errorResponse,
  verifyAuth,
  handleApiError,
  type AuthSession,
} from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for case file export errors */
const LOG_PREFIX = "Case File Export API";

/** Content type for PDF responses */
const PDF_CONTENT_TYPE = "application/pdf";

/** Next.js App Router dynamic route params */
interface RouteParams {
  params: Promise<{ id: string }>;
}

// =============================================================================
// POST - Export Case File as PDF
// =============================================================================

/**
 * POST /api/v1/appointments/:id/case-file/export
 *
 * Exports the case file as a PDF document. Currently returns a
 * placeholder — full PDF generation in a future iteration.
 *
 * @route POST /api/v1/appointments/:id/case-file/export
 * @access Requires consultation:read permission
 * @returns PDF binary response
 *
 * @example
 * POST /api/v1/appointments/clx1234abcd/case-file/export
 */
async function handlePost(
  request: Request,
  { params }: RouteParams,
): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const { id } = await params;
    const pdfBuffer = await AppointmentService.exportCaseFilePDF(
      auth.session.tenantId,
      id,
    );

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": PDF_CONTENT_TYPE,
        "Content-Disposition": `attachment; filename="case-file-${id}.pdf"`,
      },
    });
  } catch (error) {
    return handleApiError(error, isAppointmentError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.reports,
);

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Checks RBAC permission for consultation read (export) access
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkReadPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.MEDICAL_RECORD, Action.READ)(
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
