/**
 * OPD Investigation Orders API Route
 * Location: apps/hospital/app/api/v1/opd/orders/route.ts
 *
 * POST — Create investigation orders with duplicate detection and billing
 * GET  — List investigation orders by appointment
 *
 * Security: RBAC (appointment:create), rate limiting (OPD queue preset)
 *
 * @route POST /api/v1/opd/orders
 * @route GET /api/v1/opd/orders?appointmentId=...
 * @access Requires authentication and appointment:create permission
 *
 * Requirements: 9.1, 9.5
 */

import { type NextRequest } from "next/server";
import { withRateLimit, HospitalRateLimitPresets } from "@healthai/services";
import { isOpdOrderError, validateCreateOrder } from "@/services/opd/orders";
import { OrderService } from "@/services/opd/orders/orders.service";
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

/** Log prefix for orders API errors */
const LOG_PREFIX = "OPD Orders API";

// =============================================================================
// POST — Create Investigation Orders
// =============================================================================

/**
 * POST /api/v1/opd/orders
 *
 * Creates investigation orders with duplicate detection and billing
 * integration. Each order becomes a structured JSON entry in
 * ConsultationNote.investigationsOrdered.
 *
 * @route POST /api/v1/opd/orders
 * @access Requires authentication and appointment:create permission
 * @returns {OrderResponse[]} Array of created order records
 */
async function handlePost(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  const authz = await checkPermission(auth.session, request);
  if (authz) return authz;

  try {
    const body = await request.json();
    const data = validateCreateOrder(body);

    const records = await OrderService.createOrders(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    return successResponse(records, 201);
  } catch (error) {
    return handleApiError(error, isOpdOrderError, LOG_PREFIX);
  }
}

export const POST = withRateLimit(
  handlePost as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.opdQueue,
);

// =============================================================================
// GET — List Orders by Appointment
// =============================================================================

/**
 * GET /api/v1/opd/orders?appointmentId=...
 *
 * Retrieves all investigation orders for a given appointment.
 * Returns parsed OrderResponse array from ConsultationNote JSON.
 *
 * @route GET /api/v1/opd/orders
 * @access Requires authentication
 * @returns {OrderResponse[]} Array of order records
 */
async function handleGet(request: NextRequest): Promise<Response> {
  const auth = await verifyAuth();
  if (auth.error) return auth.error;

  try {
    const appointmentId = request.nextUrl.searchParams.get("appointmentId");
    if (!appointmentId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "appointmentId query parameter is required",
        400,
      );
    }

    const orders = await OrderService.getOrdersByAppointment(
      auth.session.tenantId,
      appointmentId,
    );

    return successResponse(orders);
  } catch (error) {
    return handleApiError(error, isOpdOrderError, LOG_PREFIX);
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
 * Checks RBAC permission for order operations
 *
 * @param session - Authenticated user session
 * @param request - Incoming HTTP request
 * @returns Error response if denied, undefined if authorized
 */
async function checkPermission(
  session: AuthSession,
  request: Request,
): Promise<Response | undefined> {
  const authz = await requirePermission(Resource.APPOINTMENT, Action.CREATE)(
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
