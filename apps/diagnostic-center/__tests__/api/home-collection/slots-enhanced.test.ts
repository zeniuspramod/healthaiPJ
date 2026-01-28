/**
 * Test for enhanced home collection slots API
 * Tests the new filtering capabilities added in task 1
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/home-collection/slots/route";
import { HomeCollectionService } from "@healthai/services";
import * as auth from "@/lib/auth";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    findSlots: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    general: {},
  },
}));

describe("Enhanced Home Collection Slots API", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "admin",
  };

  const mockSlots = [
    {
      id: "slot-1",
      tenantId: "tenant-1",
      areaCode: "110001",
      areaName: "Sector 62, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "09:00-11:00",
      maxCollections: 10,
      bookedCount: 3,
      routeId: null,
      phlebotomistId: null,
      routeStatus: "pending",
      estimatedStartTime: null,
      estimatedEndTime: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "slot-2",
      tenantId: "tenant-1",
      areaCode: "110002",
      areaName: "Sector 63, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "11:00-13:00",
      maxCollections: 10,
      bookedCount: 8,
      routeId: null,
      phlebotomistId: null,
      routeStatus: "pending",
      estimatedStartTime: null,
      estimatedEndTime: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getCurrentUser).mockResolvedValue(mockUser);
  });

  it("should fetch slots with basic filters (date and pincode)", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue(mockSlots);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?date=2024-01-15&pincode=110001",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: "2024-01-15",
      areaCode: "110001",
      areaIds: undefined,
      timeWindows: undefined,
      status: null,
      capacityThreshold: undefined,
    });
    expect(data).toHaveLength(2);
    expect(data[0].id).toBe("slot-1");
    expect(data[1].id).toBe("slot-2");
  });

  it("should fetch slots with areaIds filter", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue(mockSlots);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?areaIds=110001,110002,110003",
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: undefined,
      areaCode: undefined,
      areaIds: ["110001", "110002", "110003"],
      timeWindows: undefined,
      status: null,
      capacityThreshold: undefined,
    });
  });

  it("should fetch slots with timeWindows filter", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue(mockSlots);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?timeWindows=09:00-11:00,11:00-13:00",
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: undefined,
      areaCode: undefined,
      areaIds: undefined,
      timeWindows: ["09:00-11:00", "11:00-13:00"],
      status: null,
      capacityThreshold: undefined,
    });
  });

  it("should fetch slots with status filter", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue([
      mockSlots[0],
    ]);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?status=available",
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: undefined,
      areaCode: undefined,
      areaIds: undefined,
      timeWindows: undefined,
      status: "available",
      capacityThreshold: undefined,
    });
  });

  it("should fetch slots with capacityThreshold filter", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue([
      mockSlots[1],
    ]);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?capacityThreshold=gte:50",
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: undefined,
      areaCode: undefined,
      areaIds: undefined,
      timeWindows: undefined,
      status: null,
      capacityThreshold: { operator: "gte", value: 50 },
    });
  });

  it("should return 400 for invalid capacityThreshold format", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?capacityThreshold=invalid",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toContain("Invalid capacity threshold format");
  });

  it("should return 400 for invalid capacityThreshold operator", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?capacityThreshold=invalid:50",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toContain("Invalid capacity threshold operator");
  });

  it("should return 400 for invalid capacityThreshold value", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?capacityThreshold=gte:150",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toContain("Invalid capacity threshold value");
  });

  it("should return 401 for unauthorized requests", async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue(null);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe("Unauthorized");
  });

  it("should handle service errors gracefully", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockRejectedValue(
      new Error("Database connection failed"),
    );

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots",
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe("Database connection failed");
  });

  it("should fetch slots with all filters combined", async () => {
    vi.mocked(HomeCollectionService.findSlots).mockResolvedValue(mockSlots);

    const request = new NextRequest(
      "http://localhost:3000/api/home-collection/slots?date=2024-01-15&areaIds=110001,110002&timeWindows=09:00-11:00&status=partial&capacityThreshold=lt:80",
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(HomeCollectionService.findSlots).toHaveBeenCalledWith("tenant-1", {
      date: "2024-01-15",
      areaCode: undefined,
      areaIds: ["110001", "110002"],
      timeWindows: ["09:00-11:00"],
      status: "partial",
      capacityThreshold: { operator: "lt", value: 80 },
    });
  });
});
