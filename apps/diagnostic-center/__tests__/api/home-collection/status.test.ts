/**
 * Unit tests for PATCH /api/home-collection/status endpoint
 * Tests authentication, request validation, status updates, and notification queueing
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { PATCH } from "@/app/api/home-collection/status/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService, MessageQueueService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    updateCollectionStatus: vi.fn(),
  },
  MessageQueueService: {
    queueMessage: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    sensitive: {},
  },
}));

// Create mock database functions
const mockAppointmentFindFirst = vi.fn();

vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(() => ({
    db: {
      appointment: {
        findFirst: mockAppointmentFindFirst,
      },
    },
  })),
}));

describe("PATCH /api/home-collection/status", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "phlebotomist",
  };

  const mockAppointment = {
    id: "apt-1",
    appointmentDate: new Date("2025-01-28"),
    appointmentTime: "09:00-11:00",
    status: "scheduled",
    patient: {
      id: "patient-1",
      firstName: "Amit",
      lastName: "Sharma",
      phone: "9876543210",
      whatsappConsent: true,
    },
    homeCollectionSlot: {
      timeWindow: "09:00-11:00",
      areaName: "Connaught Place",
      phlebotomist: {
        firstName: "Rajesh",
        lastName: "Kumar",
        phone: "9123456789",
      },
    },
  };

  const mockUpdatedAppointment = {
    id: "apt-1",
    appointmentNumber: "HC-001",
    status: "en_route",
    labOrders: [
      {
        id: "order-1",
        orderNumber: "ORD-001",
        barcodeNumber: null,
        status: "pending",
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    mockAppointmentFindFirst.mockReset();
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        ...mockUser,
        tenantId: null,
      } as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if appointmentId is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(data.details).toBeDefined();
      expect(data.details.some((d: any) => d.field === "appointmentId")).toBe(
        true,
      );
    });

    it("should return 400 if status is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if status is invalid", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "invalid_status",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(
        data.details.some((d: any) =>
          d.message.includes("scheduled, en_route, collected, cancelled"),
        ),
      ).toBe(true);
    });

    it("should return 400 if barcodeNumber is missing for collected status", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "collected",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(
        data.details.some((d: any) =>
          d.message.includes("Barcode number is required"),
        ),
      ).toBe(true);
    });

    it("should return 400 if cancellationReason is missing for cancelled status", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "cancelled",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(
        data.details.some((d: any) =>
          d.message.includes("Cancellation reason is required"),
        ),
      ).toBe(true);
    });
  });

  describe("Status Updates", () => {
    it("should successfully update status to en_route", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.appointment).toBeDefined();
      expect(data.labOrder).toBeDefined();

      expect(HomeCollectionService.updateCollectionStatus).toHaveBeenCalledWith(
        "tenant-1",
        "apt-1",
        "en_route",
        {},
      );
    });

    it("should successfully update status to collected with barcode", async () => {
      const collectedAppointment = {
        ...mockUpdatedAppointment,
        status: "collected",
        labOrders: [
          {
            id: "order-1",
            orderNumber: "ORD-001",
            barcodeNumber: "BC-12345",
            status: "collected",
          },
        ],
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        collectedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "collected",
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.labOrder?.barcodeNumber).toBe("BC-12345");

      expect(HomeCollectionService.updateCollectionStatus).toHaveBeenCalledWith(
        "tenant-1",
        "apt-1",
        "collected",
        expect.objectContaining({
          barcodeNumber: "BC-12345",
          collectedAt: expect.any(Date),
        }),
      );
    });

    it("should successfully update status to cancelled with reason", async () => {
      const cancelledAppointment = {
        ...mockUpdatedAppointment,
        status: "cancelled",
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        cancelledAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "cancelled",
            cancellationReason: "Patient not available",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);

      expect(HomeCollectionService.updateCollectionStatus).toHaveBeenCalledWith(
        "tenant-1",
        "apt-1",
        "cancelled",
        expect.objectContaining({
          cancellationReason: "Patient not available",
        }),
      );
    });

    it("should return 500 if service throws error", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockRejectedValue(
        new Error("Invalid state transition"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Invalid state transition");
    });
  });

  describe("Patient Notifications", () => {
    it("should queue WhatsApp notification for en_route status", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Verify notification was queued
      expect(MessageQueueService.queueMessage).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          recipientId: "patient-1",
          phone: "9876543210",
          channel: "whatsapp",
          messageType: "transactional",
          priority: 7,
        }),
      );

      // Verify message content
      const queueCall = vi.mocked(MessageQueueService.queueMessage).mock
        .calls[0];
      const messageContent = queueCall[1].content;
      expect(messageContent).toContain("Amit Sharma");
      expect(messageContent).toContain("on the way");
      expect(messageContent).toContain("Rajesh Kumar");
    });

    it("should queue WhatsApp notification for collected status", async () => {
      const collectedAppointment = {
        ...mockUpdatedAppointment,
        status: "collected",
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        collectedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "collected",
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Verify notification was queued
      expect(MessageQueueService.queueMessage).toHaveBeenCalled();

      // Verify message content
      const queueCall = vi.mocked(MessageQueueService.queueMessage).mock
        .calls[0];
      const messageContent = queueCall[1].content;
      expect(messageContent).toContain(
        "sample has been collected successfully",
      );
      expect(messageContent).toContain("BC-12345");
    });

    it("should queue WhatsApp notification for cancelled status", async () => {
      const cancelledAppointment = {
        ...mockUpdatedAppointment,
        status: "cancelled",
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        cancelledAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "cancelled",
            cancellationReason: "Patient not available",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Verify notification was queued
      expect(MessageQueueService.queueMessage).toHaveBeenCalled();

      // Verify message content
      const queueCall = vi.mocked(MessageQueueService.queueMessage).mock
        .calls[0];
      const messageContent = queueCall[1].content;
      expect(messageContent).toContain("cancelled");
      expect(messageContent).toContain("Patient not available");
    });

    it("should use SMS channel if WhatsApp consent is false", async () => {
      const appointmentNoWhatsApp = {
        ...mockAppointment,
        patient: {
          ...mockAppointment.patient,
          whatsappConsent: false,
        },
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(appointmentNoWhatsApp as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Verify SMS channel was used
      expect(MessageQueueService.queueMessage).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          channel: "sms",
        }),
      );
    });

    it("should not fail status update if notification queueing fails", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);
      vi.mocked(MessageQueueService.queueMessage).mockRejectedValue(
        new Error("Queue service unavailable"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      // Status update should still succeed
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
    });

    it("should not queue notification if patient has no phone", async () => {
      const appointmentNoPhone = {
        ...mockAppointment,
        patient: {
          ...mockAppointment.patient,
          phone: null,
        },
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(appointmentNoPhone as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Notification should not be queued
      expect(MessageQueueService.queueMessage).not.toHaveBeenCalled();
    });

    it("should not queue notification for scheduled status", async () => {
      const scheduledAppointment = {
        ...mockUpdatedAppointment,
        status: "scheduled",
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        scheduledAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "scheduled",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);

      // Notification should not be queued for scheduled status
      expect(MessageQueueService.queueMessage).not.toHaveBeenCalled();
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        mockUpdatedAppointment as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data).toHaveProperty("success");
      expect(data).toHaveProperty("appointment");
      expect(data).toHaveProperty("labOrder");
      expect(typeof data.success).toBe("boolean");
      expect(typeof data.appointment).toBe("object");
    });

    it("should include lab order details in response", async () => {
      const appointmentWithLabOrder = {
        ...mockUpdatedAppointment,
        labOrders: [
          {
            id: "order-1",
            orderNumber: "ORD-001",
            barcodeNumber: "BC-12345",
            status: "collected",
          },
        ],
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        appointmentWithLabOrder as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "collected",
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.labOrder).toBeDefined();
      expect(data.labOrder.id).toBe("order-1");
      expect(data.labOrder.orderNumber).toBe("ORD-001");
      expect(data.labOrder.barcodeNumber).toBe("BC-12345");
      expect(data.labOrder.status).toBe("collected");
    });

    it("should handle appointment without lab orders", async () => {
      const appointmentNoLabOrders = {
        ...mockUpdatedAppointment,
        labOrders: [],
      };

      vi.mocked(HomeCollectionService.updateCollectionStatus).mockResolvedValue(
        appointmentNoLabOrders as any,
      );
      mockAppointmentFindFirst.mockResolvedValue(mockAppointment as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "apt-1",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.labOrder).toBeNull();
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: "invalid json",
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(500);
    });

    it("should handle service errors gracefully", async () => {
      vi.mocked(HomeCollectionService.updateCollectionStatus).mockRejectedValue(
        new Error("Appointment not found"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/status",
        {
          method: "PATCH",
          body: JSON.stringify({
            appointmentId: "invalid-id",
            status: "en_route",
          }),
        },
      );
      const response = await PATCH(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Appointment not found");
    });
  });
});
