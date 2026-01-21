/**
 * Unit tests for POST /api/home-collection/routes endpoint
 * Tests authentication, request validation, route creation, and navigation URL generation
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/home-collection/routes/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    createRoute: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    userManagement: {},
  },
}));

// Create mock database functions
const mockHomeCollectionSlotFindMany = vi.fn();

vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(() => ({
    db: {
      homeCollectionSlot: {
        findMany: mockHomeCollectionSlotFindMany,
      },
    },
  })),
}));

describe("POST /api/home-collection/routes", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "receptionist",
  };

  const mockRouteResult = {
    routeId: "ROUTE-1234567890-ABC123",
    appointments: [
      {
        id: "apt-1",
        appointmentNumber: "APT-001",
        appointmentDate: new Date("2025-01-28"),
        appointmentTime: "09:00-11:00",
        collectionAddress: "Flat 101, Building A, Connaught Place",
        collectionLandmark: "Near Metro Station",
        collectionPincode: "110001",
        patient: {
          id: "patient-1",
          firstName: "Rajesh",
          lastName: "Kumar",
          phone: "9876543210",
        },
        homeCollectionSlot: {
          id: "slot-1",
          timeWindow: "09:00-11:00",
          areaName: "Connaught Place",
          areaCode: "110001",
          estimatedStartTime: new Date("2025-01-28T09:00:00Z"),
          estimatedEndTime: new Date("2025-01-28T11:00:00Z"),
        },
      },
      {
        id: "apt-2",
        appointmentNumber: "APT-002",
        appointmentDate: new Date("2025-01-28"),
        appointmentTime: "09:00-11:00",
        collectionAddress: "House 202, Sector 5, Connaught Place",
        collectionLandmark: null,
        collectionPincode: "110001",
        patient: {
          id: "patient-2",
          firstName: "Priya",
          lastName: "Sharma",
          phone: "9876543211",
        },
        homeCollectionSlot: {
          id: "slot-1",
          timeWindow: "09:00-11:00",
          areaName: "Connaught Place",
          areaCode: "110001",
          estimatedStartTime: new Date("2025-01-28T09:00:00Z"),
          estimatedEndTime: new Date("2025-01-28T11:00:00Z"),
        },
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    // Reset database mocks
    mockHomeCollectionSlotFindMany.mockReset();
    // Default mock for slot times
    mockHomeCollectionSlotFindMany.mockResolvedValue([
      {
        id: "slot-1",
        estimatedStartTime: new Date("2025-01-28T09:00:00Z"),
        estimatedEndTime: new Date("2025-01-28T11:00:00Z"),
      },
    ]);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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
        "http://localhost:3000/api/home-collection/routes",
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

  describe("Route Creation", () => {
    it("should successfully create route with single appointment", async () => {
      const singleAppointmentResult = {
        ...mockRouteResult,
        appointments: [mockRouteResult.appointments[0]],
      };
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        singleAppointmentResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      expect(data.routeId).toBe("ROUTE-1234567890-ABC123");
      expect(data.appointments).toHaveLength(1);
      expect(data.appointments[0].id).toBe("apt-1");
      expect(data.appointments[0].sequenceNumber).toBe(1);

      expect(HomeCollectionService.createRoute).toHaveBeenCalledWith(
        "tenant-1",
        ["apt-1"],
        "phleb-1",
      );
    });

    it("should successfully create route with multiple appointments", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      expect(data.routeId).toBe("ROUTE-1234567890-ABC123");
      expect(data.appointments).toHaveLength(2);
      expect(data.appointments[0].sequenceNumber).toBe(1);
      expect(data.appointments[1].sequenceNumber).toBe(2);

      expect(HomeCollectionService.createRoute).toHaveBeenCalledWith(
        "tenant-1",
        ["apt-1", "apt-2"],
        "phleb-1",
      );
    });

    it("should return 500 if service throws error", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockRejectedValue(
        new Error(
          "All appointments must share the same area code and time window",
        ),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["apt-1", "apt-2"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe(
        "All appointments must share the same area code and time window",
      );
    });
  });

  describe("Navigation URL Generation", () => {
    it("should generate correct Google Maps navigation URL", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      // Check first appointment navigation URL
      const firstNavUrl = data.appointments[0].navigationUrl;
      expect(firstNavUrl).toContain(
        "https://www.google.com/maps/dir/?api=1&destination=",
      );
      expect(firstNavUrl).toContain(
        encodeURIComponent("Flat 101, Building A, Connaught Place"),
      );
      expect(firstNavUrl).toContain(encodeURIComponent("Near Metro Station"));
      expect(firstNavUrl).toContain(encodeURIComponent("110001"));
    });

    it("should handle address without landmark", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      // Second appointment has no landmark
      const secondNavUrl = data.appointments[1].navigationUrl;
      expect(secondNavUrl).toContain(
        "https://www.google.com/maps/dir/?api=1&destination=",
      );
      expect(secondNavUrl).toContain(
        encodeURIComponent("House 202, Sector 5, Connaught Place"),
      );
      expect(secondNavUrl).toContain(encodeURIComponent("110001"));
      // Should not contain "null" in the URL
      expect(secondNavUrl).not.toContain("null");
    });

    it("should properly encode special characters in address", async () => {
      const specialCharResult = {
        ...mockRouteResult,
        appointments: [
          {
            ...mockRouteResult.appointments[0],
            collectionAddress: "Flat #101, A&B Complex",
            collectionLandmark: "Near C/O Store",
            collectionPincode: "110001",
          },
        ],
      };
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        specialCharResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      const navUrl = data.appointments[0].navigationUrl;
      expect(navUrl).toContain(
        "https://www.google.com/maps/dir/?api=1&destination=",
      );
      // Special characters should be properly encoded
      expect(navUrl).toContain("%23"); // # encoded
      expect(navUrl).toContain("%26"); // & encoded
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      // Check top-level structure
      expect(data).toHaveProperty("routeId");
      expect(data).toHaveProperty("appointments");
      expect(typeof data.routeId).toBe("string");
      expect(Array.isArray(data.appointments)).toBe(true);

      // Check appointment structure
      const appointment = data.appointments[0];
      expect(appointment).toHaveProperty("id");
      expect(appointment).toHaveProperty("sequenceNumber");
      expect(appointment).toHaveProperty("patientName");
      expect(appointment).toHaveProperty("address");
      expect(appointment).toHaveProperty("estimatedArrival");
      expect(appointment).toHaveProperty("navigationUrl");

      expect(typeof appointment.id).toBe("string");
      expect(typeof appointment.sequenceNumber).toBe("number");
      expect(typeof appointment.patientName).toBe("string");
      expect(typeof appointment.address).toBe("string");
      expect(typeof appointment.estimatedArrival).toBe("string");
      expect(typeof appointment.navigationUrl).toBe("string");
    });

    it("should format patient name correctly", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      expect(data.appointments[0].patientName).toBe("Rajesh Kumar");
      expect(data.appointments[1].patientName).toBe("Priya Sharma");
    });

    it("should format address correctly with all components", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      // First appointment has all address components
      expect(data.appointments[0].address).toBe(
        "Flat 101, Building A, Connaught Place, Near Metro Station, 110001",
      );

      // Second appointment has no landmark
      expect(data.appointments[1].address).toBe(
        "House 202, Sector 5, Connaught Place, 110001",
      );
    });

    it("should calculate estimated arrival times correctly", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockResolvedValue(
        mockRouteResult as any,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

      // First appointment should be at start time (09:00)
      const firstArrival = new Date(data.appointments[0].estimatedArrival);
      expect(firstArrival.toISOString()).toBe("2025-01-28T09:00:00.000Z");

      // Second appointment should be 45 minutes later (30 min collection + 15 min travel)
      const secondArrival = new Date(data.appointments[1].estimatedArrival);
      expect(secondArrival.toISOString()).toBe("2025-01-28T09:45:00.000Z");
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
        {
          method: "POST",
          body: "invalid json",
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it("should handle service errors gracefully", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

    it("should handle phlebotomist not found error", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockRejectedValue(
        new Error("Phlebotomist not found or inactive"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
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

    it("should handle appointments not found error", async () => {
      vi.mocked(HomeCollectionService.createRoute).mockRejectedValue(
        new Error("No valid home collection appointments found"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/routes",
        {
          method: "POST",
          body: JSON.stringify({
            appointmentIds: ["invalid-id"],
            phlebotomistId: "phleb-1",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("No valid home collection appointments found");
    });
  });
});
