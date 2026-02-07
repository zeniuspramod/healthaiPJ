/**
 * Notification Flag Helpers Unit Tests
 * Location: apps/hospital/services/opd/shared/notification-flags.test.ts
 *
 * Tests for markNearTurnNotification, markConfirmationSent, markReminderSent:
 * flag setting, idempotency, not-found errors, and error wrapping.
 *
 * @module NotificationFlagTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  markNearTurnNotification,
  markConfirmationSent,
  markReminderSent,
  NOTIFICATION_CHANNELS,
} from "./notification-flags";
import type { NotificationChannel } from "./notification-flags";

// =============================================================================
// MOCKS
// =============================================================================

const mockQueueTokenFindFirst = vi.fn();
const mockQueueTokenUpdate = vi.fn();
const mockAppointmentFindFirst = vi.fn();
const mockAppointmentUpdate = vi.fn();

vi.mock("@healthai/database", () => ({
  getHospitalTenantContext: vi.fn().mockResolvedValue({
    db: {
      queueToken: {
        findFirst: (...args: unknown[]) => mockQueueTokenFindFirst(...args),
        update: (...args: unknown[]) => mockQueueTokenUpdate(...args),
      },
      appointment: {
        findFirst: (...args: unknown[]) => mockAppointmentFindFirst(...args),
        update: (...args: unknown[]) => mockAppointmentUpdate(...args),
      },
    },
  }),
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const TOKEN_ID = "token_123";
const APPOINTMENT_ID = "apt_456";

/** Creates a mock QueueToken with all notification flags unset */
function createUnmarkedToken() {
  return {
    smsNotificationSent: false,
    whatsappNotificationSent: false,
    appNotificationSent: false,
  };
}

/** Creates a mock QueueToken with a specific channel already marked */
function createMarkedToken(channel: NotificationChannel) {
  const token = createUnmarkedToken();
  if (channel === "sms") token.smsNotificationSent = true;
  if (channel === "whatsapp") token.whatsappNotificationSent = true;
  if (channel === "app") token.appNotificationSent = true;
  return token;
}

// =============================================================================
// TESTS — NOTIFICATION_CHANNELS constant
// =============================================================================

describe("NOTIFICATION_CHANNELS", () => {
  it("should expose sms, whatsapp, and app channels", () => {
    expect(NOTIFICATION_CHANNELS.SMS).toBe("sms");
    expect(NOTIFICATION_CHANNELS.WHATSAPP).toBe("whatsapp");
    expect(NOTIFICATION_CHANNELS.APP).toBe("app");
  });
});

// =============================================================================
// TESTS — markNearTurnNotification
// =============================================================================

describe("markNearTurnNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should mark SMS notification flag on an unmarked token", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createUnmarkedToken());
    mockQueueTokenUpdate.mockResolvedValue({});

    const result = await markNearTurnNotification(TENANT_ID, TOKEN_ID, "sms");

    expect(result.id).toBe(TOKEN_ID);
    expect(result.wasAlreadyMarked).toBe(false);
    expect(result.markedAt).toBeDefined();
    expect(mockQueueTokenUpdate).toHaveBeenCalledWith({
      where: { id: TOKEN_ID },
      data: expect.objectContaining({
        smsNotificationSent: true,
        smsNotificationSentAt: expect.any(Date),
      }),
    });
  });

  it("should mark WhatsApp notification flag on an unmarked token", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createUnmarkedToken());
    mockQueueTokenUpdate.mockResolvedValue({});

    const result = await markNearTurnNotification(
      TENANT_ID,
      TOKEN_ID,
      "whatsapp",
    );

    expect(result.wasAlreadyMarked).toBe(false);
    expect(mockQueueTokenUpdate).toHaveBeenCalledWith({
      where: { id: TOKEN_ID },
      data: expect.objectContaining({
        whatsappNotificationSent: true,
        whatsappNotificationSentAt: expect.any(Date),
      }),
    });
  });

  it("should mark app notification flag on an unmarked token", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createUnmarkedToken());
    mockQueueTokenUpdate.mockResolvedValue({});

    const result = await markNearTurnNotification(TENANT_ID, TOKEN_ID, "app");

    expect(result.wasAlreadyMarked).toBe(false);
    expect(mockQueueTokenUpdate).toHaveBeenCalledWith({
      where: { id: TOKEN_ID },
      data: expect.objectContaining({
        appNotificationSent: true,
        appNotificationSentAt: expect.any(Date),
      }),
    });
  });

  it("should return wasAlreadyMarked=true when SMS flag is already set", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createMarkedToken("sms"));
    mockQueueTokenUpdate.mockResolvedValue({});

    const result = await markNearTurnNotification(TENANT_ID, TOKEN_ID, "sms");

    expect(result.wasAlreadyMarked).toBe(true);
    expect(mockQueueTokenUpdate).toHaveBeenCalledTimes(1);
  });

  it("should return wasAlreadyMarked=true when WhatsApp flag is already set", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createMarkedToken("whatsapp"));
    mockQueueTokenUpdate.mockResolvedValue({});

    const result = await markNearTurnNotification(
      TENANT_ID,
      TOKEN_ID,
      "whatsapp",
    );

    expect(result.wasAlreadyMarked).toBe(true);
  });

  it("should filter by tenantId when finding the token", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(createUnmarkedToken());
    mockQueueTokenUpdate.mockResolvedValue({});

    await markNearTurnNotification(TENANT_ID, TOKEN_ID, "sms");

    expect(mockQueueTokenFindFirst).toHaveBeenCalledWith({
      where: { id: TOKEN_ID, tenantId: TENANT_ID },
      select: {
        smsNotificationSent: true,
        whatsappNotificationSent: true,
        appNotificationSent: true,
      },
    });
  });

  it("should throw NotificationFlagError when token is not found", async () => {
    mockQueueTokenFindFirst.mockResolvedValue(null);

    await expect(
      markNearTurnNotification(TENANT_ID, TOKEN_ID, "sms"),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "QueueToken not found",
    });
  });

  it("should wrap unexpected database errors as NotificationFlagError", async () => {
    mockQueueTokenFindFirst.mockRejectedValue(new Error("DB connection lost"));

    await expect(
      markNearTurnNotification(TENANT_ID, TOKEN_ID, "sms"),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "Notification flag operation failed: markNearTurnNotification",
    });
  });
});

// =============================================================================
// TESTS — markConfirmationSent
// =============================================================================

describe("markConfirmationSent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should mark confirmation flag on an unmarked appointment", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ confirmationSent: false });
    mockAppointmentUpdate.mockResolvedValue({});

    const result = await markConfirmationSent(TENANT_ID, APPOINTMENT_ID);

    expect(result.id).toBe(APPOINTMENT_ID);
    expect(result.wasAlreadyMarked).toBe(false);
    expect(result.markedAt).toBeDefined();
    expect(mockAppointmentUpdate).toHaveBeenCalledWith({
      where: { id: APPOINTMENT_ID },
      data: { confirmationSent: true, confirmationSentAt: expect.any(Date) },
    });
  });

  it("should return wasAlreadyMarked=true when confirmation is already sent", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ confirmationSent: true });
    mockAppointmentUpdate.mockResolvedValue({});

    const result = await markConfirmationSent(TENANT_ID, APPOINTMENT_ID);

    expect(result.wasAlreadyMarked).toBe(true);
    expect(mockAppointmentUpdate).toHaveBeenCalledTimes(1);
  });

  it("should filter by tenantId when finding the appointment", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ confirmationSent: false });
    mockAppointmentUpdate.mockResolvedValue({});

    await markConfirmationSent(TENANT_ID, APPOINTMENT_ID);

    expect(mockAppointmentFindFirst).toHaveBeenCalledWith({
      where: { id: APPOINTMENT_ID, tenantId: TENANT_ID },
      select: { confirmationSent: true },
    });
  });

  it("should throw NotificationFlagError when appointment is not found", async () => {
    mockAppointmentFindFirst.mockResolvedValue(null);

    await expect(
      markConfirmationSent(TENANT_ID, APPOINTMENT_ID),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "Appointment not found",
    });
  });

  it("should wrap unexpected database errors as NotificationFlagError", async () => {
    mockAppointmentFindFirst.mockRejectedValue(new Error("DB timeout"));

    await expect(
      markConfirmationSent(TENANT_ID, APPOINTMENT_ID),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "Notification flag operation failed: markConfirmationSent",
    });
  });
});

// =============================================================================
// TESTS — markReminderSent
// =============================================================================

describe("markReminderSent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should mark reminder flag on an unmarked appointment", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ reminderSent: false });
    mockAppointmentUpdate.mockResolvedValue({});

    const result = await markReminderSent(TENANT_ID, APPOINTMENT_ID);

    expect(result.id).toBe(APPOINTMENT_ID);
    expect(result.wasAlreadyMarked).toBe(false);
    expect(result.markedAt).toBeDefined();
    expect(mockAppointmentUpdate).toHaveBeenCalledWith({
      where: { id: APPOINTMENT_ID },
      data: { reminderSent: true, reminderSentAt: expect.any(Date) },
    });
  });

  it("should return wasAlreadyMarked=true when reminder is already sent", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ reminderSent: true });
    mockAppointmentUpdate.mockResolvedValue({});

    const result = await markReminderSent(TENANT_ID, APPOINTMENT_ID);

    expect(result.wasAlreadyMarked).toBe(true);
    expect(mockAppointmentUpdate).toHaveBeenCalledTimes(1);
  });

  it("should filter by tenantId when finding the appointment", async () => {
    mockAppointmentFindFirst.mockResolvedValue({ reminderSent: false });
    mockAppointmentUpdate.mockResolvedValue({});

    await markReminderSent(TENANT_ID, APPOINTMENT_ID);

    expect(mockAppointmentFindFirst).toHaveBeenCalledWith({
      where: { id: APPOINTMENT_ID, tenantId: TENANT_ID },
      select: { reminderSent: true },
    });
  });

  it("should throw NotificationFlagError when appointment is not found", async () => {
    mockAppointmentFindFirst.mockResolvedValue(null);

    await expect(
      markReminderSent(TENANT_ID, APPOINTMENT_ID),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "Appointment not found",
    });
  });

  it("should wrap unexpected database errors as NotificationFlagError", async () => {
    mockAppointmentFindFirst.mockRejectedValue(new Error("Connection refused"));

    await expect(
      markReminderSent(TENANT_ID, APPOINTMENT_ID),
    ).rejects.toMatchObject({
      name: "NotificationFlagError",
      message: "Notification flag operation failed: markReminderSent",
    });
  });
});
