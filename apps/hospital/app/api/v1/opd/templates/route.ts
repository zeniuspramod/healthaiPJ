/**
 * OPD Clinical Templates API Route
 * Location: apps/hospital/app/api/v1/opd/templates/route.ts
 *
 * GET — Fetch clinical templates by type (complaint, examination, rx_template,
 *       investigation_panel) with optional complaintCode for SOAP auto-fill
 *
 * Security: RBAC (appointment:read), rate limiting (OPD queue preset)
 *
 * @route GET /api/v1/opd/templates
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 3.2, 3.3, 3.9
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { TemplateEngine } from "@/services/opd/shared/templates";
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

/** Log prefix for templates API errors */
const LOG_PREFIX = "OPD Templates API";

/** Valid template type values for the `type` query parameter */
const VALID_TEMPLATE_TYPES = [
  "complaint",
  "examination",
  "rx_template",
  "investigation_panel",
] as const;

type TemplateType = (typeof VALID_TEMPLATE_TYPES)[number];

// =============================================================================
// GET — Clinical Templates
// =============================================================================

/**
 * GET /api/v1/opd/templates
 *
 * Returns clinical templates filtered by type. Supports:
 * - complaint: Chief complaint templates with SOAP auto-fill
 * - examination: System-wise examination checklists (requires `system` param)
 * - rx_template: Saved prescription combos (requires `providerId` param)
 * - investigation_panel: Categorized investigation panels
 *
 * When `type=complaint` and `complaintCode` is provided, returns the
 * SOAP auto-fill data for that specific complaint template.
 *
 * @route GET /api/v1/opd/templates
 * @access Requires authentication and appointment:read permission
 * @returns {Array | SoapTemplate} Templates matching the requested type
 *
 * @example
 * GET /api/v1/opd/templates?type=complaint
 * GET /api/v1/opd/templates?type=complaint&complaintCode=tmpl_fever
 * GET /api/v1/opd/templates?type=examination&system=Cardiovascular
 * GET /api/v1/opd/templates?type=rx_template&providerId=doc_123
 * GET /api/v1/opd/templates?type=investigation_panel
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkReadPermission(auth.session, request);
  if (authz) return authz;

  try {
    const templateType = parseTemplateType(request);
    if (!templateType) {
      return errorResponse(
        "HOSP_OPD_TEMPLATES_VAL_INVALID_TYPE",
        `Invalid or missing template type. Valid types: ${VALID_TEMPLATE_TYPES.join(", ")}`,
        400,
      );
    }

    const result = await fetchTemplatesByType(
      auth.session.tenantId,
      templateType,
      request,
    );

    return successResponse(result);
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
 * Checks RBAC permission for template read operations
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

/**
 * Parses and validates the `type` query parameter
 *
 * @param request - Incoming Next.js request
 * @returns Validated template type or null if invalid
 */
function parseTemplateType(request: NextRequest): TemplateType | null {
  const raw = request.nextUrl.searchParams.get("type");
  if (!raw) return null;
  if (VALID_TEMPLATE_TYPES.includes(raw as TemplateType)) {
    return raw as TemplateType;
  }
  return null;
}

/**
 * Dispatches to the appropriate TemplateEngine method based on template type
 *
 * @param tenantId - Tenant identifier for isolation
 * @param templateType - Validated template type
 * @param request - Incoming Next.js request (for additional query params)
 * @returns Template data matching the requested type
 */
async function fetchTemplatesByType(
  tenantId: string,
  templateType: TemplateType,
  request: NextRequest,
): Promise<unknown> {
  const params = request.nextUrl.searchParams;

  switch (templateType) {
    case "complaint": {
      const complaintCode = params.get("complaintCode");
      if (complaintCode) {
        return TemplateEngine.getSoapTemplate(tenantId, complaintCode);
      }
      return TemplateEngine.getComplaintTemplates(tenantId);
    }

    case "examination": {
      const system = params.get("system") ?? "";
      return TemplateEngine.getExaminationTemplates(tenantId, system);
    }

    case "rx_template": {
      const providerId = params.get("providerId") ?? "";
      return TemplateEngine.getRxTemplates(tenantId, providerId);
    }

    case "investigation_panel":
      return TemplateEngine.getInvestigationCategories(tenantId);
  }
}
