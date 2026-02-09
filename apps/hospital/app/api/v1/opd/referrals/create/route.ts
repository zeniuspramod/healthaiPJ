/**
 * OPD Referral Create API Route
 * Location: apps/hospital/app/api/v1/opd/referrals/create/route.ts
 *
 * POST — Create an outgoing referral (internal or external) from an
 * OPD consultation. Creates a Referral record and updates the
 * ConsultationNote's referrals field.
 *
 * @route POST /api/v1/opd/referrals/create
 * @access Requires authentication
 *
 * Requirements: 8.1, 8.2, 8.3
 */

import { type NextRequest } from "next/server";
import { createReferralSchema } from "@/services/opd/referral/referral.contract";
import { ReferralService } from "@/services/opd/referral/referral.service";
import { isOpdReferralError } from "@/services/opd/referral/referral.errors";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for referral create API errors */
const LOG_PREFIX = "Referral Create API";

// =============================================================================
// POST — Create Referral
// =============================================================================

/**
 * POST /api/v1/opd/referrals/create
 *
 * Creates an outgoing referral from an OPD consultation. Validates the
 * referral target (department for internal, facility for external),
 * resolves patient context from the appointment, creates the Referral
 * record, and updates the ConsultationNote.
 *
 * @route POST /api/v1/opd/referrals/create
 * @access Requires authentication
 * @returns {ReferralResponse} Created referral details
 *
 * @example
 * POST /api/v1/opd/referrals/create
 * {
 *   "appointmentId": "apt_123",
 *   "referralType": "internal",
 *   "referredToSpecialty": "Cardiology",
 *   "reason": "Suspected arrhythmia",
 *   "urgency": "urgent"
 * }
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const body = await request.json();
    const data = createReferralSchema.parse(body);

    const result = await ReferralService.createReferral(
      auth.session.tenantId,
      auth.session.userId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdReferralError, LOG_PREFIX);
  }
}
