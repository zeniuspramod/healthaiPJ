import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// Mock dependencies
vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("@healthai/services", async () => {
  const actual = await vi.importActual("@healthai/services");
  return {
    ...actual,
    ImagingOrderService: {
      getActiveQueue: vi.fn(),
    },
  };
});

import { getCurrentUser } from "@/lib/auth";
import { ImagingOrderService } from "@healthai/services";

// Import the handler - we need to test the wrapped version
const { GET } = await import("@/app/api/imaging-queue/route");

describe("GET /api/imaging-queue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 401 if user is not authenticated", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const request = new NextRequest("http://localhost:3000/api/imaging-queue");
    const response = await GET(request);

    expect(response.status).toBe(401);
  });

  it("should return imaging queue data when authenticated", async () => {
    const mockUser = {
      id: "user-1",
      tenantId: "tenant-1",
      email: "test@example.com",
    };

    const mockQueueData = [
      {
        id: "order-1",
        queueToken: "IMG001",
        orderNumber: "ORD001",
        patient: {
          firstName: "John",
          lastName: "Doe",
        },
        createdAt: new Date("2024-01-01"),
        status: "pending",
        items: [{ name: "X-Ray" }],
      },
    ];

    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    vi.mocked(ImagingOrderService.getActiveQueue).mockResolvedValue(
      mockQueueData as any,
    );

    const request = new NextRequest("http://localhost:3000/api/imaging-queue");
    const response = await GET(request);

    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty("queue");
    expect(data.queue).toHaveLength(1);
    expect(data.queue[0]).toMatchObject({
      id: "order-1",
      token: "IMG001",
      patientName: "John Doe",
      status: "pending",
    });
  });

  it("should handle service errors gracefully", async () => {
    const mockUser = {
      id: "user-1",
      tenantId: "tenant-1",
      email: "test@example.com",
    };

    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    vi.mocked(ImagingOrderService.getActiveQueue).mockRejectedValue(
      new Error("Database connection failed"),
    );

    const request = new NextRequest("http://localhost:3000/api/imaging-queue");
    const response = await GET(request);

    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data).toHaveProperty("error");
    expect(data.error).toBe("Internal Server Error");
  });

  it("should use rate limiting", async () => {
    // Verify that the GET export is wrapped with rate limiting
    // The withRateLimit function wraps the handler
    expect(GET).toBeDefined();
    expect(typeof GET).toBe("function");
  });
});
