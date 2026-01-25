/**
 * Notifications API Route
 *
 * Handles notification creation and retrieval with database persistence
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  NotificationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema for creating notifications
 */
const CreateNotificationSchema = z.object({
  type: z.string().min(1, "Type is required"),
  title: z.string().min(1, "Title is required"),
  message: z.string().min(1, "Message is required"),
  metadata: z.any().optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/notifications
 *
 * Description: Retrieve all notifications for the current user
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Response:
 * - 200: Array of notifications
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getNotificationsHandler(
  request: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.id || !user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Call Service Layer
    // ------------------------------------------------------------------------
    const userNotifications = await NotificationService.getNotifications(
      user.tenantId,
      user.id,
    );

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(userNotifications);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/notifications
 *
 * Description: Create a new notification for the current user
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request:
 * - Body: { type, title, message, metadata? }
 *
 * Response:
 * - 201: Created notification
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function createNotificationHandler(
  request: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.id || !user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const body = await request.json();
    const validation = CreateNotificationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const notification = await NotificationService.createNotification(
      user.tenantId,
      {
        userId: user.id,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata,
      },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error creating notification:", error);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  getNotificationsHandler,
  RateLimitPresets.general,
);
export const POST = withRateLimit(
  createNotificationHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Handler functions complete
// [x] Section 3: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present (POST)
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
// [x] In-memory Map removed
