/**
 * OPD Follow-Up Schedule API Route
 * Location: apps/hospital/app/api/v1/opd/followups/schedule/route.ts
 *
 * POST — Schedule a follow-up appointment from an existing consultation.
 * Creates an Appointment with isFollowUp=true, links via previousAppointmentId,
 * and updates the ConsultationNote's requiresFollowUp flag.
 *
 * @route POST /api/v1/opd/followups/schedule
 * @access Requires authentication
 *
 * Requirements: 7.1, 7.6
 */

import { type NextRequest } from "next/server";
import { scheduleFollowUpSchema } from "@/services/opd/followup/followup.contract";
import { FollowUpService } from "@/services/opd/followup/followup.service";
import { isOpdFollowUpError } from "@/services/opd/followup/followup.errors";
import { verifyAuth, successResponse, handleApiError } from "@/lib/api-helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Log prefix for follow-up schedule API errors */
const LOG_PREFIX = "Follow-Up Schedule API";

// =============================================================================
// POST — Schedule Follow-Up
// =============================================================================

/**
 * POST /api/v1/opd/followups/schedule
 *
 * Schedules a follow-up appointment from an existing consultation.
 * Validates the follow-up date is in the future, checks for existing
 * follow-ups, creates the appointment, and updates the consultation note.
 *
 * @route POST /api/v1/opd/followups/schedule
 * @access Requires authentication
 * @returns {FollowUpResponse} Created follow-up appointment details
 *
 * @example
 * POST /api/v1/opd/followups/schedule
 * {
 *   "appointmentId": "apt_123",
 *   "followUpDate": "2026-02-15",
 *   "followUpReason": "Review blood sugar levels",
 *   "providerId": "doc_456"
 * }
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyAuth();
    if (auth.error) return auth.error;

    const body = await request.json();
    const data = scheduleFollowUpSchema.parse(body);

    const result = await FollowUpService.scheduleFollowUp(
      auth.session.tenantId,
      data,
    );

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error, isOpdFollowUpError, LOG_PREFIX);
  }
}
