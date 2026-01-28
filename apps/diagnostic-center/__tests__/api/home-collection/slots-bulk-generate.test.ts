/**
 * Test for bulk generate home collection slots API
 * Tests the bulk slot generation endpoint
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/home-collection/slots/bulk-generate/route";
import { HomeCollectionService } from "@healthai/services";
import { getDiagnosticTenantContext } from "@healthai/database/client-factory";
import * as auth from "@/lib/auth";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    createSlots: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    userManagement: {},
  },
}));

vi.mock("@healthai/database/client-factory", () => ({
  getDiagnosticTenantContext: vi.fn(),
}));

describe("POST /api/home-collection/slots/bulk-generate", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "admin",
  };

  const mockAreas = [
    {
      id: "area-1",
      tenantId: "tenant-1",
      pincode: "110001",
      areaName: "Sector 62, Noida",
      city: "Noida",
      state: "UP",
      isActive: true,
      homeCollectionFee: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "area-2",
      tenantId: "tenant-1",
      pincode: "110002",
      areaName: "Sector 63, Noida",
      city: "Noida",
      state: "UP",
      isActive: true,
      homeCollectionFee: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockDb = {
    serviceableArea: {
      findMany: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getCurrentUser).mockResolvedValue(mockUser);
    vi.mocked(getDiagnosticTenantContext).mockResolvedValue({
      db: mockDb as any,
    });
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(auth.getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if areaIds is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if areaIds is empty array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: [],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if date is invalid", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "invalid-date",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if timeWindows is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if timeWindows is empty array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: [],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if maxCollections is not a positive integer", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: -5,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });
  });

  describe("Bulk Slot Generation", () => {
    it("should successfully create slots for multiple areas and time windows", async () => {
      mockDb.serviceableArea.findMany.mockResolvedValue(mockAreas);
      vi.mocked(HomeCollectionService.createSlots).mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1", "area-2"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00", "11:00-13:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.created).toBe(4); // 2 areas × 2 time windows
      expect(data.skipped).toBe(0);
      expect(data.errors).toHaveLength(0);

      // Verify createSlots was called 4 times (2 areas × 2 time windows)
      expect(HomeCollectionService.createSlots).toHaveBeenCalledTimes(4);
    });

    it("should skip existing slots gracefully", async () => {
      mockDb.serviceableArea.findMany.mockResolvedValue(mockAreas);

      // First call succeeds, second throws duplicate error, third succeeds, fourth throws duplicate
      vi.mocked(HomeCollectionService.createSlots)
        .mockResolvedValueOnce([])
        .mockRejectedValueOnce(
          new Error(
            "Home collection slot already exists for 110001 on 2024-01-15 at 11:00-13:00",
          ),
        )
        .mockResolvedValueOnce([])
        .mockRejectedValueOnce(
          new Error(
            "Home collection slot already exists for 110002 on 2024-01-15 at 11:00-13:00",
          ),
        );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1", "area-2"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00", "11:00-13:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.created).toBe(2);
      expect(data.skipped).toBe(2);
      expect(data.errors).toHaveLength(0);
    });

    it("should report errors for areas not found", async () => {
      // Only return one area, the other is missing
      mockDb.serviceableArea.findMany.mockResolvedValue([mockAreas[0]]);
      vi.mocked(HomeCollectionService.createSlots).mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1", "area-missing"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.created).toBe(1); // Only area-1
      expect(data.skipped).toBe(0);
      expect(data.errors).toHaveLength(1);
      expect(data.errors[0].areaId).toBe("area-missing");
      expect(data.errors[0].error).toBe("Area not found or inactive");
    });

    it("should report errors for slot creation failures", async () => {
      // Only return area-1 since that's what the request asks for
      mockDb.serviceableArea.findMany.mockResolvedValue([mockAreas[0]]);

      // First call succeeds, second throws unexpected error
      vi.mocked(HomeCollectionService.createSlots)
        .mockResolvedValueOnce([])
        .mockRejectedValueOnce(new Error("Database connection failed"));

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00", "11:00-13:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.created).toBe(1);
      expect(data.skipped).toBe(0);
      expect(data.errors).toHaveLength(1);
      expect(data.errors[0].areaId).toBe("area-1");
      expect(data.errors[0].error).toBe("Database connection failed");
    });

    it("should call createSlots with correct parameters", async () => {
      mockDb.serviceableArea.findMany.mockResolvedValue([mockAreas[0]]);
      vi.mocked(HomeCollectionService.createSlots).mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 15,
          }),
        },
      );

      await POST(request);

      expect(HomeCollectionService.createSlots).toHaveBeenCalledWith(
        "tenant-1",
        [
          {
            areaCode: "110001",
            areaName: "Sector 62, Noida",
            date: new Date("2024-01-15"),
            timeWindow: "09:00-11:00",
            maxCollections: 15,
          },
        ],
      );
    });

    it("should only fetch active areas", async () => {
      mockDb.serviceableArea.findMany.mockResolvedValue(mockAreas);
      vi.mocked(HomeCollectionService.createSlots).mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1", "area-2"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      await POST(request);

      expect(mockDb.serviceableArea.findMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["area-1", "area-2"] },
          tenantId: "tenant-1",
          isActive: true,
        },
      });
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      mockDb.serviceableArea.findMany.mockResolvedValue([mockAreas[0]]);
      vi.mocked(HomeCollectionService.createSlots).mockResolvedValue([]);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty("created");
      expect(data).toHaveProperty("skipped");
      expect(data).toHaveProperty("errors");
      expect(typeof data.created).toBe("number");
      expect(typeof data.skipped).toBe("number");
      expect(Array.isArray(data.errors)).toBe(true);
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: "invalid json",
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBeDefined();
    });

    it("should handle database errors gracefully", async () => {
      mockDb.serviceableArea.findMany.mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-generate",
        {
          method: "POST",
          body: JSON.stringify({
            areaIds: ["area-1"],
            date: "2024-01-15",
            timeWindows: ["09:00-11:00"],
            maxCollections: 10,
          }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Database connection failed");
    });
  });
});
