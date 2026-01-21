/**
 * Unit tests for POST /api/home-collection/assign-phlebotomist endpoint
 * Tests authentication, request validation, phlebotomist assignment, and notification queueing
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/home-collection/assign-phlebotomist/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService, MessageQueueService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    assignPhlebotomist: vi.fn(),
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
const mockUserFindFirst = vi.fn();
const mockAppointmentFindMany = vi.fn();

vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(() => ({
    db: {
      user: {
        findFirst: mockUserFindFirst,
      },
      appointment: {
        findMany: mockAppointmentFindMany,
      },
    },
  })),
}));

describe("POST /api/home-collection/assign-phlebotomist", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "receptionist",
  };

  const mockPhlebotomist = {
    id: "phleb-1",
    firstName: "Rajesh",
    lastName: "Kumar",
    phone: "9876543210",
  };

  const mockAppointments = [
    {
      id: "apt-1",
      appointmentDate: new Date("2025-01-28"),
      appointmentTime: "09:00-11:00",
      patient: {
        firstName: "John",
        lastName: "Doe",
      },
      homeCollectionSlot: {
        timeWindow: "09:00-11:00",
        areaName: "Connaught Place",
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    // Reset database mocks
    mockUserFindFirst.mockReset();
    mockAppointmentFindMany.mockReset();
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        ...mockUser,
        tenantId: null,
      } as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if appointmentIds is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("appointmentIds is required");
    });

    it("should return 400 if appointmentIds is not an array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: "apt-1",
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain(
        "appointmentIds is required and must be a non-empty array",
      );
    });

    it("should return 400 if appointmentIds is an empty array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: [],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain(
        "appointmentIds is required and must be a non-empty array",
      );
    });

    it("should return 400 if phlebotomistId is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("phlebotomistId is required");
    });

    it("should return 400 if phlebotomistId is not a string", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: 123,
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain(
        "phlebotomistId is required and must be a string",
      );
    });
  });

  describe("Phlebotomist Assignment", () => {
    it("should successfully assign phlebotomist to single appointment", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 1,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.message).toContain(
        "Successfully assigned phlebotomist to 1 appointment",
      );
      expect(data.updatedCount).toBe(1);

      expect(HomeCollectionService.assignPhlebotomist).toHaveBeenCalledWith(
        "tenant-1",
        ["apt-1"],
        "phleb-1",
      );
    });

    it("should successfully assign phlebotomist to multiple appointments", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 3,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1", "apt-2", "apt-3"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.message).toContain(
        "Successfully assigned phlebotomist to 3 appointments",
      );
      expect(data.updatedCount).toBe(3);

      expect(HomeCollectionService.assignPhlebotomist).toHaveBeenCalledWith(
        "tenant-1",
        ["apt-1", "apt-2", "apt-3"],
        "phleb-1",
      );
    });

    it("should return 500 if service throws error", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockRejectedValue(
        new Error("Phlebotomist not found or inactive"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "invalid-id",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Phlebotomist not found or inactive");
    });
  });

  describe("WhatsApp Notification", () => {
    it("should queue WhatsApp notification to phlebotomist", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 1,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);

      // Verify notification was queued
      expect(MessageQueueService.queueMessage).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          recipientId: "phleb-1",
          phone: "9876543210",
          channel: "whatsapp",
          messageType: "transactional",
          priority: 7,
          content: expect.stringContaining("Rajesh"),
        }),
      );

      // Verify message content includes key details
      const queueCall = vi.mocked(MessageQueueService.queueMessage).mock
        .calls[0];
      const messageContent = queueCall[1].content;
      expect(messageContent).toContain("Rajesh");
      expect(messageContent).toContain("1 home collection appointment");
      expect(messageContent).toContain("Connaught Place");
      expect(messageContent).toContain("09:00-11:00");
    });

    it("should include correct appointment count in notification for multiple appointments", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 3,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);
      vi.mocked(MessageQueueService.queueMessage).mockResolvedValue({} as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1", "apt-2", "apt-3"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);

      // Verify message content includes plural form
      const queueCall = vi.mocked(MessageQueueService.queueMessage).mock
        .calls[0];
      const messageContent = queueCall[1].content;
      expect(messageContent).toContain("3 home collection appointments");
    });

    it("should not fail assignment if notification queueing fails", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 1,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);
      vi.mocked(MessageQueueService.queueMessage).mockRejectedValue(
        new Error("Queue service unavailable"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      // Assignment should still succeed
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.updatedCount).toBe(1);
    });

    it("should not queue notification if phlebotomist has no phone", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 1,
      });

      mockUserFindFirst.mockResolvedValue({
        ...mockPhlebotomist,
        phone: null,
      } as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);

      // Notification should not be queued
      expect(MessageQueueService.queueMessage).not.toHaveBeenCalled();
    });

    it("should not queue notification if phlebotomist not found", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 1,
      });

      mockUserFindFirst.mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);

      // Notification should not be queued
      expect(MessageQueueService.queueMessage).not.toHaveBeenCalled();
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockResolvedValue({
        updatedCount: 2,
      });

      mockUserFindFirst.mockResolvedValue(mockPhlebotomist as any);
      mockAppointmentFindMany.mockResolvedValue(mockAppointments as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1", "apt-2"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data).toHaveProperty("success");
      expect(data).toHaveProperty("message");
      expect(data).toHaveProperty("updatedCount");
      expect(typeof data.success).toBe("boolean");
      expect(typeof data.message).toBe("string");
      expect(typeof data.updatedCount).toBe("number");
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: "invalid json",
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it("should handle service errors gracefully", async () => {
      vi.mocked(HomeCollectionService.assignPhlebotomist).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/assign-phlebotomist",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Database connection failed");
    });
  });
});
