/**
 * Unit tests for GET /api/home-collection/appointments endpoint
 * Tests authentication, query parameter parsing, filtering, and response formatting
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/home-collection/appointments/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    getAppointments: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    general: {},
  },
}));

describe("GET /api/home-collection/appointments", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "receptionist",
  };

  const mockAppointments = [
    {
      id: "apt-1",
      appointmentNumber: "APT-001",
      appointmentDate: new Date("2025-01-28"),
      appointmentTime: "09:00-11:00",
      bookingType: "home_collection",
      status: "scheduled",
      patient: {
        id: "patient-1",
        firstName: "John",
        lastName: "Doe",
        phone: "9876543210",
      },
      collectionAddress: "123 Main St, Delhi",
      collectionPincode: "110001",
      collectionLandmark: "Near Metro Station",
      homeCollectionSlot: {
        id: "slot-1",
        areaCode: "110001",
        areaName: "Connaught Place",
        timeWindow: "09:00-11:00",
        routeId: null,
        phlebotomistId: null,
        routeStatus: "pending",
      },
      labOrder: {
        id: "order-1",
        orderNumber: "ORD-001",
        barcodeNumber: null,
        status: "pending",
        phlebotomistId: null,
        routeId: null,
        items: [{ name: "Complete Blood Count" }, { name: "Lipid Profile" }],
      },
    },
    {
      id: "apt-2",
      appointmentNumber: "APT-002",
      appointmentDate: new Date("2025-01-28"),
      appointmentTime: "09:00-11:00",
      bookingType: "home_collection",
      status: "collected",
      patient: {
        id: "patient-2",
        firstName: "Jane",
        lastName: "Smith",
        phone: "9876543211",
      },
      collectionAddress: "456 Park Ave, Delhi",
      collectionPincode: "110001",
      collectionLandmark: "Opposite Park",
      homeCollectionSlot: {
        id: "slot-1",
        areaCode: "110001",
        areaName: "Connaught Place",
        timeWindow: "09:00-11:00",
        routeId: "ROUTE-123",
        phlebotomistId: "phleb-1",
        routeStatus: "in_progress",
      },
      labOrder: {
        id: "order-2",
        orderNumber: "ORD-002",
        barcodeNumber: "BC-001",
        status: "collected",
        phlebotomistId: "phleb-1",
        routeId: "ROUTE-123",
        items: [{ name: "Blood Sugar" }],
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        ...mockUser,
        tenantId: null,
      } as any);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Query Parameter Parsing", () => {
    it("should fetch appointments without filters", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 2,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.appointments).toHaveLength(2);
      expect(data.total).toBe(2);
      expect(data.page).toBe(1);
      expect(data.pageSize).toBe(50);
      expect(data.totalPages).toBe(1);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        {},
      );
    });

    it("should parse single date filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 2,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?date=2025-01-28",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          date: expect.any(Date),
        }),
      );
    });

    it("should parse date range filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 2,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?startDate=2025-01-28&endDate=2025-01-30",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          dateRange: {
            start: expect.any(Date),
            end: expect.any(Date),
          },
        }),
      );
    });

    it("should parse area code filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[0]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?areaCode=110001",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          areaCode: "110001",
        }),
      );
    });

    it("should parse status filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[1]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?status=collected",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          status: "collected",
        }),
      );
    });

    it("should parse phlebotomist filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[1]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?phlebotomistId=phleb-1",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          phlebotomistId: "phleb-1",
        }),
      );
    });

    it("should parse route filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[1]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?routeId=ROUTE-123",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          routeId: "ROUTE-123",
        }),
      );
    });

    it("should parse patient search filter", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[0]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?patientSearch=John",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          patientSearch: "John",
        }),
      );
    });

    it("should parse pagination parameters", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 100,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?page=2&pageSize=10",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.page).toBe(2);
      expect(data.pageSize).toBe(10);
      expect(data.totalPages).toBe(10);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          page: 2,
          pageSize: 10,
        }),
      );
    });

    it("should parse multiple filters together", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [mockAppointments[1]],
        total: 1,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?date=2025-01-28&areaCode=110001&status=collected&phlebotomistId=phleb-1",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getAppointments).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          date: expect.any(Date),
          areaCode: "110001",
          status: "collected",
          phlebotomistId: "phleb-1",
        }),
      );
    });
  });

  describe("Validation", () => {
    it("should return 400 for invalid date format", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?date=invalid-date",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid date format");
    });

    it("should return 400 for invalid date range format", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?startDate=invalid&endDate=2025-01-30",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid date range format");
    });

    it("should return 400 if start date is after end date", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?startDate=2025-01-30&endDate=2025-01-28",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain(
        "Start date must be before or equal to end date",
      );
    });

    it("should return 400 for invalid page number", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?page=0",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid page number");
    });

    it("should return 400 for invalid page size", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?pageSize=200",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid page size");
    });
  });

  describe("Response Format", () => {
    it("should return appointments with all required fields", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 2,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.appointments).toHaveLength(2);

      // Verify first appointment structure
      const apt1 = data.appointments[0];
      expect(apt1).toHaveProperty("id");
      expect(apt1).toHaveProperty("appointmentNumber");
      expect(apt1).toHaveProperty("appointmentDate");
      expect(apt1).toHaveProperty("appointmentTime");
      expect(apt1).toHaveProperty("patient");
      expect(apt1.patient).toHaveProperty("id");
      expect(apt1.patient).toHaveProperty("firstName");
      expect(apt1.patient).toHaveProperty("lastName");
      expect(apt1.patient).toHaveProperty("phone");
      expect(apt1).toHaveProperty("collectionAddress");
      expect(apt1).toHaveProperty("collectionPincode");
      expect(apt1).toHaveProperty("homeCollectionSlot");
      expect(apt1.homeCollectionSlot).toHaveProperty("areaCode");
      expect(apt1.homeCollectionSlot).toHaveProperty("areaName");
      expect(apt1.homeCollectionSlot).toHaveProperty("timeWindow");
      expect(apt1).toHaveProperty("labOrder");
      expect(apt1.labOrder).toHaveProperty("orderNumber");
      expect(apt1.labOrder).toHaveProperty("items");
    });

    it("should include pagination metadata", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 100,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments?page=3&pageSize=20",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.total).toBe(100);
      expect(data.page).toBe(3);
      expect(data.pageSize).toBe(20);
      expect(data.totalPages).toBe(5);
    });

    it("should set appropriate cache headers", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: mockAppointments,
        total: 2,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe(
        "public, s-maxage=60, stale-while-revalidate=120",
      );
    });
  });

  describe("Error Handling", () => {
    it("should return 500 on service error", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Database connection failed");
    });

    it("should handle empty results", async () => {
      vi.mocked(HomeCollectionService.getAppointments).mockResolvedValue({
        appointments: [],
        total: 0,
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/appointments",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.appointments).toEqual([]);
      expect(data.total).toBe(0);
      expect(data.totalPages).toBe(0);
    });
  });
});
