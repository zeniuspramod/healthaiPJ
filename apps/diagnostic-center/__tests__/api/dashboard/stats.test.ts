/**
 * Integration Tests for Dashboard Stats API Route
 *
 * This test captures the current behavior of /api/dashboard/stats before refactoring.
 * It ensures that the refactored version maintains exact compatibility.
 *
 * CRITICAL: These tests must pass both BEFORE and AFTER refactoring.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

// Mocks
vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("@healthai/services", async () => {
  const actual = await vi.importActual("@healthai/services");
  return {
    ...actual,
    DashboardService: {
      getDashboardStats: vi.fn(),
    },
    withRateLimit: vi.fn((handler) => handler),
  };
});

import { getCurrentUser } from "@/lib/auth";
import { DashboardService } from "@healthai/services";
import { GET } from "@/app/api/dashboard/stats/route";

describe("Dashboard Stats API - Integration Tests", () => {
  const mockUser = {
    id: "user-123",
    tenantId: "tenant-123",
  };

  const mockStats = {
    todayAppointments: 10,
    completedToday: 5,
    pendingResults: 15,
    sampleCollection: 8,
    totalPatients: 250,
    revenue: {
      today: 1000,
      week: 5000,
      month: 20000,
    },
    analytics: {
      avgWaitingTime: 15,
      avgTAT: 3.0,
      avgSampleCollectionTime: 10,
      avgProcessingTime: 2.5,
      avgImagingTime: 20,
      pendingCommission: 5000,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    vi.mocked(DashboardService.getDashboardStats).mockResolvedValue(mockStats);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);

      expect(response.status).toBe(401);
      const text = await response.text();
      expect(text).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-123" } as any);

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);

      expect(response.status).toBe(401);
    });
  });

  describe("Response Structure", () => {
    it("should return correct response structure with all required fields", async () => {
      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      // Verify top-level fields
      expect(data).toHaveProperty("todayAppointments");
      expect(data).toHaveProperty("completedToday");
      expect(data).toHaveProperty("pendingResults");
      expect(data).toHaveProperty("sampleCollection");
      expect(data).toHaveProperty("totalPatients");
      expect(data).toHaveProperty("revenue");
      expect(data).toHaveProperty("analytics");

      // Verify revenue structure
      expect(data.revenue).toHaveProperty("today");
      expect(data.revenue).toHaveProperty("week");
      expect(data.revenue).toHaveProperty("month");

      // Verify analytics structure
      expect(data.analytics).toHaveProperty("avgWaitingTime");
      expect(data.analytics).toHaveProperty("avgTAT");
      expect(data.analytics).toHaveProperty("avgSampleCollectionTime");
      expect(data.analytics).toHaveProperty("avgProcessingTime");
      expect(data.analytics).toHaveProperty("avgImagingTime");
      expect(data.analytics).toHaveProperty("pendingCommission");
    });

    it("should return numeric values for all fields", async () => {
      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);
      const data = await response.json();

      expect(typeof data.todayAppointments).toBe("number");
      expect(typeof data.completedToday).toBe("number");
      expect(typeof data.pendingResults).toBe("number");
      expect(typeof data.sampleCollection).toBe("number");
      expect(typeof data.totalPatients).toBe("number");

      expect(typeof data.revenue.today).toBe("number");
      expect(typeof data.revenue.week).toBe("number");
      expect(typeof data.revenue.month).toBe("number");

      expect(typeof data.analytics.avgWaitingTime).toBe("number");
      expect(typeof data.analytics.avgTAT).toBe("number");
      expect(typeof data.analytics.avgSampleCollectionTime).toBe("number");
      expect(typeof data.analytics.avgProcessingTime).toBe("number");
      expect(typeof data.analytics.avgImagingTime).toBe("number");
      expect(typeof data.analytics.pendingCommission).toBe("number");
    });
  });

  describe("Service Integration", () => {
    it("should call DashboardService.getDashboardStats with correct tenantId", async () => {
      const request = new NextRequest("http://localhost/api/dashboard/stats");
      await GET(request);

      expect(DashboardService.getDashboardStats).toHaveBeenCalledWith(
        "tenant-123",
      );
      expect(DashboardService.getDashboardStats).toHaveBeenCalledTimes(1);
    });

    it("should return data from DashboardService", async () => {
      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toEqual(mockStats);
    });

    it("should handle empty stats gracefully", async () => {
      const emptyStats = {
        todayAppointments: 0,
        completedToday: 0,
        pendingResults: 0,
        sampleCollection: 0,
        totalPatients: 0,
        revenue: {
          today: 0,
          week: 0,
          month: 0,
        },
        analytics: {
          avgWaitingTime: 0,
          avgTAT: 0,
          avgSampleCollectionTime: 0,
          avgProcessingTime: 0,
          avgImagingTime: 0,
          pendingCommission: 0,
        },
      };

      vi.mocked(DashboardService.getDashboardStats).mockResolvedValue(
        emptyStats,
      );

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toEqual(emptyStats);
      expect(response.status).toBe(200);
    });
  });

  describe("Error Handling", () => {
    it("should return 500 on service error", async () => {
      vi.mocked(DashboardService.getDashboardStats).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);

      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toContain("Database connection failed");
    });

    it("should handle tenant context error", async () => {
      vi.mocked(DashboardService.getDashboardStats).mockRejectedValue(
        new Error("Invalid tenant"),
      );

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);

      expect(response.status).toBe(500);
    });
  });

  describe("Data Validation", () => {
    it("should handle various numeric values correctly", async () => {
      const variedStats = {
        todayAppointments: 100,
        completedToday: 75,
        pendingResults: 25,
        sampleCollection: 10,
        totalPatients: 1000,
        revenue: {
          today: 15000.5,
          week: 75000.25,
          month: 300000.0,
        },
        analytics: {
          avgWaitingTime: 25,
          avgTAT: 4.5,
          avgSampleCollectionTime: 15,
          avgProcessingTime: 3.2,
          avgImagingTime: 30,
          pendingCommission: 12500.75,
        },
      };

      vi.mocked(DashboardService.getDashboardStats).mockResolvedValue(
        variedStats,
      );

      const request = new NextRequest("http://localhost/api/dashboard/stats");
      const response = await GET(request);
      const data = await response.json();

      expect(data).toEqual(variedStats);
      expect(data.revenue.today).toBe(15000.5);
      expect(data.analytics.avgTAT).toBe(4.5);
    });
  });
});
