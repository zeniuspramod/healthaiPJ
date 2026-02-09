/**
 * OPD Walk-In Registration API Route
 * Location: apps/hospital/app/api/v1/opd/queue/walkin/route.ts
 *
 * POST — Register a walk-in patient by creating an Appointment
 * (bookingSource="walk_in", status=CHECKED_IN) and a QueueToken
 * with triage-based priority (emergency / urgent / normal).
 *
 * @route POST /api/v1/opd/queue/walkin
 * @access Requires authentication
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */

import { type NextRequest } from "next/server";
import { registerWalkInSchema } from "@/services/opd/queue/walkin.contract";
import { QueueService } from "@/services/opd/queue/queue.service";
import { isOpdQueueError } from "@/services/opd/queue/queue.errors";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for walk-in API errors */
const LOG_PREFIX = "Walk-In API";

// =============================================================================
// POST — Register Walk-In
// =============================================================================

/**
 * POST /api/v1/opd/queue/walkin
 *
 * Registers a walk-in patient by creating an Appointment with
 * bookingSource="walk_in" and a QueueToken with priority derived
 * from patient criteria (emergency, senior citizen, pregnant, disabled).
 *
 * @route POST /api/v1/opd/queue/walkin
 * @access Requires authentication
 * @returns {QueueTokenResponse} Created queue token with priority and position
 *
 * @example
 * POST /api/v1/opd/queue/walkin
 * {
 *   "patientId": "pat_123",
 *   "providerId": "doc_456",
 *   "consultationType": "opd",
 *   "isEmergency": false,
 *   "isSeniorCitizen": true
 * }
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const body = await request.json();
    const data = registerWalkInSchema.parse(body);

    const result = await QueueService.registerWalkIn(
      auth.session.tenantId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdQueueError, LOG_PREFIX);
  }
}
