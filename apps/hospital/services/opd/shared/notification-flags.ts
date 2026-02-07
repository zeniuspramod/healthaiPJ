/**
 * Notification Flag Helpers
 * Location: apps/hospital/services/opd/shared/notification-flags.ts
 *
 * Stateless helper functions for marking notification flags on QueueToken
 * and Appointment records. These helpers set boolean flags and timestamps
 * for downstream notification dispatch (SMS, WhatsApp, app push, reminders,
 * confirmations). All operations are idempotent — re-marking an already-flagged
 * record simply updates the timestamp.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module NotificationFlags
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Supported notification channels for near-turn queue alerts */
export const NOTIFICATION_CHANNELS = {
  SMS: "sms",
  WHATSAPP: "whatsapp",
  APP: "app",
} as const;

/** Error name used for re-throw detection */
const ERROR_NAME = "NotificationFlagError";

// =============================================================================
// TYPES
// =============================================================================

/** Notification channel type for queue near-turn alerts */
export type NotificationChannel =
  (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

/** Result returned after marking a notification flag */
export interface NotificationFlagResult {
  /** Record ID that was updated */
  id: string;
  /** Whether the flag was already set before this call */
  wasAlreadyMarked: boolean;
  /** ISO timestamp when the flag was set */
  markedAt: string;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds the Prisma update data for a given notification channel
 *
 * @param channel - Notification channel to mark
 * @param now - Timestamp to record
 * @returns Prisma-compatible update data object
 */
function buildChannelUpdateData(
  channel: NotificationChannel,
  now: Date,
): Record<string, boolean | Date> {
  const fieldMap: Record<
    NotificationChannel,
    { flag: string; timestamp: string }
  > = {
    sms: { flag: "smsNotificationSent", timestamp: "smsNotificationSentAt" },
    whatsapp: {
      flag: "whatsappNotificationSent",
      timestamp: "whatsappNotificationSentAt",
    },
    app: { flag: "appNotificationSent", timestamp: "appNotificationSentAt" },
  };

  const fields = fieldMap[channel];
  return { [fields.flag]: true, [fields.timestamp]: now };
}

/**
 * Checks whether a QueueToken's notification flag is already set for a channel
 *
 * @param token - Raw QueueToken record with notification fields
 * @param channel - Notification channel to check
 * @returns True if the flag is already set
 */
function isTokenAlreadyMarked(
  token: {
    smsNotificationSent: boolean;
    whatsappNotificationSent: boolean;
    appNotificationSent: boolean;
  },
  channel: NotificationChannel,
): boolean {
  const flagMap: Record<NotificationChannel, keyof typeof token> = {
    sms: "smsNotificationSent",
    whatsapp: "whatsappNotificationSent",
    app: "appNotificationSent",
  };
  return token[flagMap[channel]];
}

/**
 * Wraps a notification flag operation with standardized error handling
 *
 * @param operation - Name of the operation for error context
 * @param fn - Async function to execute
 * @returns Result of the operation
 * @throws {Error} NotificationFlagError with operation context
 */
async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && error.name === ERROR_NAME) throw error;
    const wrapped = new Error(
      `Notification flag operation failed: ${operation}`,
    );
    wrapped.name = ERROR_NAME;
    throw wrapped;
  }
}

/**
 * Creates a NotificationFlagError for not-found scenarios
 *
 * @param entity - Description of the entity not found
 * @returns Error with NotificationFlagError name
 */
function notFoundError(entity: string): Error {
  const err = new Error(`${entity} not found`);
  err.name = ERROR_NAME;
  return err;
}

// =============================================================================
// NOTIFICATION FLAG FUNCTIONS
// =============================================================================

/**
 * Marks a near-turn notification flag on a QueueToken
 *
 * Sets the channel-specific notification flag (sms, whatsapp, or app) to true
 * and records the timestamp. Idempotent — if the flag is already set, returns
 * the existing state with wasAlreadyMarked=true and updates the timestamp.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param tokenId - QueueToken ID to update
 * @param channel - Notification channel ('sms' | 'whatsapp' | 'app')
 * @returns NotificationFlagResult with update status
 * @throws {Error} NotificationFlagError if token not found or database fails
 *
 * **Validates: Requirements 12.1**
 *
 * @example
 * ```typescript
 * const result = await markNearTurnNotification('tenant_1', 'token_123', 'sms')
 * // { id: 'token_123', wasAlreadyMarked: false, markedAt: '2025-01-15T10:00:00.000Z' }
 * ```
 */
export async function markNearTurnNotification(
  tenantId: string,
  tokenId: string,
  channel: NotificationChannel,
): Promise<NotificationFlagResult> {
  return withErrorHandling("markNearTurnNotification", async () => {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();

    const token = await db.queueToken.findFirst({
      where: { id: tokenId, tenantId },
      select: {
        smsNotificationSent: true,
        whatsappNotificationSent: true,
        appNotificationSent: true,
      },
    });

    if (!token) throw notFoundError("QueueToken");

    const wasAlreadyMarked = isTokenAlreadyMarked(token, channel);
    const updateData = buildChannelUpdateData(channel, now);

    await db.queueToken.update({
      where: { id: tokenId },
      data: updateData,
    });

    return { id: tokenId, wasAlreadyMarked, markedAt: now.toISOString() };
  });
}

/**
 * Marks the confirmation-sent flag on an Appointment
 *
 * Sets confirmationSent to true and records the confirmationSentAt timestamp.
 * Idempotent — if already marked, returns wasAlreadyMarked=true and updates
 * the timestamp.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to update
 * @returns NotificationFlagResult with update status
 * @throws {Error} NotificationFlagError if appointment not found or database fails
 *
 * **Validates: Requirements 12.2**
 *
 * @example
 * ```typescript
 * const result = await markConfirmationSent('tenant_1', 'apt_123')
 * // { id: 'apt_123', wasAlreadyMarked: false, markedAt: '2025-01-15T10:00:00.000Z' }
 * ```
 */
export async function markConfirmationSent(
  tenantId: string,
  appointmentId: string,
): Promise<NotificationFlagResult> {
  return withErrorHandling("markConfirmationSent", async () => {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();

    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { confirmationSent: true },
    });

    if (!appointment) throw notFoundError("Appointment");

    const wasAlreadyMarked = appointment.confirmationSent;

    await db.appointment.update({
      where: { id: appointmentId },
      data: { confirmationSent: true, confirmationSentAt: now },
    });

    return { id: appointmentId, wasAlreadyMarked, markedAt: now.toISOString() };
  });
}

/**
 * Marks the reminder-sent flag on an Appointment
 *
 * Sets reminderSent to true and records the reminderSentAt timestamp.
 * Idempotent — if already marked, returns wasAlreadyMarked=true and updates
 * the timestamp. Used for follow-up appointment reminders within 24 hours.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to update
 * @returns NotificationFlagResult with update status
 * @throws {Error} NotificationFlagError if appointment not found or database fails
 *
 * **Validates: Requirements 7.3**
 *
 * @example
 * ```typescript
 * const result = await markReminderSent('tenant_1', 'apt_456')
 * // { id: 'apt_456', wasAlreadyMarked: false, markedAt: '2025-01-15T10:00:00.000Z' }
 * ```
 */
export async function markReminderSent(
  tenantId: string,
  appointmentId: string,
): Promise<NotificationFlagResult> {
  return withErrorHandling("markReminderSent", async () => {
    const { db } = await getHospitalTenantContext(tenantId);
    const now = new Date();

    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { reminderSent: true },
    });

    if (!appointment) throw notFoundError("Appointment");

    const wasAlreadyMarked = appointment.reminderSent;

    await db.appointment.update({
      where: { id: appointmentId },
      data: { reminderSent: true, reminderSentAt: now },
    });

    return { id: appointmentId, wasAlreadyMarked, markedAt: now.toISOString() };
  });
}
