/**
 * Unit tests for GET /api/home-collection/metrics endpoint
 * Tests authentication, query parameter parsing, validation, and response formatting
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/home-collection/metrics/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    getMetrics: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    general: {},
  },
}));

describe("GET /api/home-collection/metrics", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "manager",
  };

  const mockMetrics = {
    totalCollections: 50,
    completedCollections: 42,
    cancelledCollections: 5,
    cancellationRate: 10.0,
    averageCollectionsPerRoute: 8.33,
    averageTimePerCollection: 45.5,
    phlebotomistPerformance: [
      {
        phlebotomistId: "phleb-1",
        name: "John Doe",
        collectionsCompleted: 25,
        averageTime: 42.0,
      },
      {
        phlebotomistId: "phleb-2",
        name: "Jane Smith",
        collectionsCompleted: 17,
        averageTime: 50.5,
      },
    ],
    statusBreakdown: {
      scheduled: 3,
      en_route: 0,
      collected: 20,
      completed: 22,
      cancelled: 5,
    },
    areaBreakdown: [
      {
        areaCode: "110001",
        areaName: "Connaught Place",
        totalCollections: 30,
        completedCollections: 25,
      },
      {
        areaCode: "110002",
        areaName: "Karol Bagh",
        totalCollections: 20,
        completedCollections: 17,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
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
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Query Parameter Parsing", () => {
    it("should fetch metrics with required date range", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue(
        mockMetrics,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.totalCollections).toBe(50);
      expect(data.completedCollections).toBe(42);
      expect(data.cancelledCollections).toBe(5);
      expect(data.cancellationRate).toBe(10.0);
      expect(data.averageCollectionsPerRoute).toBe(8.33);
      expect(data.averageTimePerCollection).toBe(45.5);
      expect(data.phlebotomistPerformance).toHaveLength(2);
      expect(data.statusBreakdown).toBeDefined();
      expect(data.areaBreakdown).toHaveLength(2);

      expect(HomeCollectionService.getMetrics).toHaveBeenCalledWith(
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
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue({
        ...mockMetrics,
        areaBreakdown: [mockMetrics.areaBreakdown[0]],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31&areaCode=110001",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getMetrics).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          dateRange: {
            start: expect.any(Date),
            end: expect.any(Date),
          },
          areaCode: "110001",
        }),
      );
    });

    it("should parse phlebotomist filter", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue({
        ...mockMetrics,
        phlebotomistPerformance: [mockMetrics.phlebotomistPerformance[0]],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31&phlebotomistId=phleb-1",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getMetrics).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          dateRange: {
            start: expect.any(Date),
            end: expect.any(Date),
          },
          phlebotomistId: "phleb-1",
        }),
      );
    });

    it("should parse multiple filters together", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue(
        mockMetrics,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31&areaCode=110001&phlebotomistId=phleb-1",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);

      expect(HomeCollectionService.getMetrics).toHaveBeenCalledWith(
        "tenant-1",
        expect.objectContaining({
          dateRange: {
            start: expect.any(Date),
            end: expect.any(Date),
          },
          areaCode: "110001",
          phlebotomistId: "phleb-1",
        }),
      );
    });
  });

  describe("Validation", () => {
    it("should return 400 if startDate is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Both startDate and endDate are required");
    });

    it("should return 400 if endDate is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Both startDate and endDate are required");
    });

    it("should return 400 if both dates are missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Both startDate and endDate are required");
    });

    it("should return 400 for invalid startDate format", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=invalid&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid date format");
    });

    it("should return 400 for invalid endDate format", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=invalid",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("Invalid date format");
    });

    it("should return 400 if start date is after end date", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-31&endDate=2025-01-01",
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Start date must be before or equal to end date");
    });
  });

  describe("Response Format", () => {
    it("should return metrics with all required fields", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue(
        mockMetrics,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      // Verify top-level metrics
      expect(data).toHaveProperty("totalCollections");
      expect(data).toHaveProperty("completedCollections");
      expect(data).toHaveProperty("cancelledCollections");
      expect(data).toHaveProperty("cancellationRate");
      expect(data).toHaveProperty("averageCollectionsPerRoute");
      expect(data).toHaveProperty("averageTimePerCollection");

      // Verify phlebotomist performance structure
      expect(data).toHaveProperty("phlebotomistPerformance");
      expect(Array.isArray(data.phlebotomistPerformance)).toBe(true);
      if (data.phlebotomistPerformance.length > 0) {
        const perf = data.phlebotomistPerformance[0];
        expect(perf).toHaveProperty("phlebotomistId");
        expect(perf).toHaveProperty("name");
        expect(perf).toHaveProperty("collectionsCompleted");
        expect(perf).toHaveProperty("averageTime");
      }

      // Verify status breakdown structure
      expect(data).toHaveProperty("statusBreakdown");
      expect(data.statusBreakdown).toHaveProperty("scheduled");
      expect(data.statusBreakdown).toHaveProperty("en_route");
      expect(data.statusBreakdown).toHaveProperty("collected");
      expect(data.statusBreakdown).toHaveProperty("completed");
      expect(data.statusBreakdown).toHaveProperty("cancelled");

      // Verify area breakdown structure
      expect(data).toHaveProperty("areaBreakdown");
      expect(Array.isArray(data.areaBreakdown)).toBe(true);
      if (data.areaBreakdown.length > 0) {
        const area = data.areaBreakdown[0];
        expect(area).toHaveProperty("areaCode");
        expect(area).toHaveProperty("areaName");
        expect(area).toHaveProperty("totalCollections");
        expect(area).toHaveProperty("completedCollections");
      }
    });

    it("should set appropriate cache headers", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue(
        mockMetrics,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe(
        "public, s-maxage=300, stale-while-revalidate=600",
      );
    });

    it("should handle zero collections", async () => {
      const emptyMetrics = {
        totalCollections: 0,
        completedCollections: 0,
        cancelledCollections: 0,
        cancellationRate: 0,
        averageCollectionsPerRoute: 0,
        averageTimePerCollection: 0,
        phlebotomistPerformance: [],
        statusBreakdown: {
          scheduled: 0,
          en_route: 0,
          collected: 0,
          completed: 0,
          cancelled: 0,
        },
        areaBreakdown: [],
      };

      vi.mocked(HomeCollectionService.getMetrics).mockResolvedValue(
        emptyMetrics,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.totalCollections).toBe(0);
      expect(data.completedCollections).toBe(0);
      expect(data.phlebotomistPerformance).toEqual([]);
      expect(data.areaBreakdown).toEqual([]);
    });
  });

  describe("Error Handling", () => {
    it("should return 500 on service error", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Database connection failed");
    });

    it("should handle service throwing error for invalid date range", async () => {
      vi.mocked(HomeCollectionService.getMetrics).mockRejectedValue(
        new Error("Date range is required for metrics calculation"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31",
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Date range is required for metrics calculation");
    });
  });
});
