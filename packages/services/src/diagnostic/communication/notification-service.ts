/**
 * NotificationService
 *
 * Purpose: Manage user notifications with database persistence
 *
 * Responsibilities:
 * - Create notifications for users
 * - Retrieve notifications with filtering
 * - Mark notifications as read
 * - Bulk mark all notifications as read
 *
 * Business Rules:
 * - All notifications are tenant-scoped
 * - Notifications persist to database (not in-memory)
 * - Read status is tracked with timestamp
 * - Supports metadata for linking to related entities
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input type for creating a notification
 * Uses ONLY fields that exist in Prisma schema
 */
export interface CreateNotificationInput {
  userId: string;
  type: string; // "info", "success", "warning", "error"
  title: string;
  message: string;
  metadata?: any; // JSON - optional metadata for linking to related entities
}

/**
 * Filters for querying notifications
 */
export interface NotificationFilters {
  isRead?: boolean;
  limit?: number;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * NotificationService
 *
 * Manages user notifications with database persistence.
 * Replaces in-memory Map storage with database-backed implementation.
 */
export class NotificationService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new notification
   *
   * @param tenantId - Tenant identifier
   * @param data - Notification data
   * @returns Created notification
   *
   * Business Logic:
   * - Persists to database instead of in-memory Map
   * - Sets isRead to false by default
   * - Stores optional metadata for entity linking
   *
   * Validations:
   * - userId is required
   * - type is required
   * - title is required
   * - message is required
   *
   * Side Effects:
   * - Can optionally emit Socket.IO event for real-time delivery (handled by caller)
   */
  static async createNotification(
    tenantId: string,
    data: CreateNotificationInput,
  ): Promise<DiagnosticTypes.Notification> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validation
    if (!data.userId) {
      throw new Error("userId is required");
    }
    if (!data.type) {
      throw new Error("type is required");
    }
    if (!data.title) {
      throw new Error("title is required");
    }
    if (!data.message) {
      throw new Error("message is required");
    }

    // Create notification in database
    const notification = await db.notification.create({
      data: {
        tenantId,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata || null,
        isRead: false,
      },
    });

    return notification;
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get notifications for a user
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID to get notifications for
   * @param filters - Optional filters (isRead status, limit)
   * @returns Array of notifications
   *
   * Business Logic:
   * - Returns all notifications for the user by default
   * - Can filter by read status
   * - Can limit number of results
   * - Ordered by creation date (newest first)
   *
   * Replaces: in-memory Map.get(userId)
   */
  static async getNotifications(
    tenantId: string,
    userId: string,
    filters: NotificationFilters = {},
  ): Promise<DiagnosticTypes.Notification[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
      userId,
    };

    // Apply isRead filter if provided
    if (filters.isRead !== undefined) {
      where.isRead = filters.isRead;
    }

    // Query notifications
    const notifications = await db.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...(filters.limit && { take: filters.limit }),
    });

    return notifications;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Mark notification as read
   *
   * @param tenantId - Tenant identifier
   * @param notificationId - Notification ID
   * @returns Updated notification
   *
   * Business Logic:
   * - Updates isRead flag to true
   * - Records readAt timestamp
   * - Verifies notification exists before updating
   *
   * Validations:
   * - Notification must exist
   * - Notification must belong to tenant
   */
  static async markAsRead(
    tenantId: string,
    notificationId: string,
  ): Promise<DiagnosticTypes.Notification> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify notification exists
    const existing = await db.notification.findUnique({
      where: { id: notificationId, tenantId },
    });

    if (!existing) {
      throw new Error("Notification not found");
    }

    // Update notification
    const notification = await db.notification.update({
      where: { id: notificationId, tenantId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return notification;
  }

  /**
   * Mark all notifications as read for a user
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns Count of updated notifications
   *
   * Business Logic:
   * - Bulk update operation for all unread notifications
   * - Sets isRead to true and readAt to current timestamp
   * - Only updates notifications that are currently unread
   */
  static async markAllAsRead(
    tenantId: string,
    userId: string,
  ): Promise<number> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Bulk update all unread notifications for the user
    const result = await db.notification.updateMany({
      where: {
        tenantId,
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return result.count;
  }
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Type definitions complete
// [x] Section 2: Service class complete
// [x] All types from Prisma schema
// [x] No invented fields
// [x] CRUD operations implemented
// [x] Business logic methods implemented
// [x] Transactions not needed (single operations)
// [x] Error handling present
// [x] JSDoc comments complete
// [x] Tenant isolation enforced
