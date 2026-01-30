/**
 * API Route Tests: POST /api/lab-orders/[id]/collect-samples
 *
 * Tests the sample collection endpoint following the api-template.ts structure
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

// Mock authentication
vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn(),
}));

// Mock services
vi.mock("@healthai/services", async () => {
  const actual = await vi.importActual("@healthai/services");
  return {
    ...actual,
    LabOrderService: {
      collectSamples: vi.fn(),
    },
    withRateLimit: vi.fn((handler) => handler),
    RateLimitPresets: {
      general: {},
    },
  };
});

import { getCurrentUser } from "@/lib/auth";
import { LabOrderService } from "@healthai/services";

describe("POST /api/lab-orders/[id]/collect-samples", () => {
  const mockUser = {
    id: "user-123",
    tenantId: "tenant-456",
    email: "tech@example.com",
    role: "technician",
  };

  const mockOrderId = "order-789";

  const mockRequestBody = {
    samples: [
      {
        sampleId: "sample-1",
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1", "test-2"],
      },
      {
        sampleId: "sample-2",
        barcode: "SMP-2025-001234-02",
        sampleType: "Blood",
        containerType: "Gel Separator",
        testIds: ["test-3", "test-4"],
      },
    ],
  };

  const mockServiceResponse = {
    order: {
      id: mockOrderId,
      orderNumber: "ORD-2025-001234",
      status: "collected",
      sampleCollectedAt: new Date("2025-01-15T10:30:00Z"),
      patient: {
        firstName: "John",
        lastName: "Doe",
      },
      items: [],
      samples: [],
      results: [],
    },
    samples: [
      {
        id: "sample-tracking-1",
        barcodeNumber: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        status: "collected",
        collectedAt: new Date("2025-01-15T10:30:00Z"),
        collectedBy: "user-123",
      },
      {
        id: "sample-tracking-2",
        barcodeNumber: "SMP-2025-001234-02",
        sampleType: "Blood",
        containerType: "Gel Separator",
        status: "collected",
        collectedAt: new Date("2025-01-15T10:30:00Z"),
        collectedBy: "user-123",
      },
    ],
    patientName: "John Doe",
    orderNumber: "ORD-2025-001234",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
  });

  it("should successfully collect samples and return 200", async () => {
    vi.mocked(LabOrderService.collectSamples).mockResolvedValue(
      mockServiceResponse as any,
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.order).toBeDefined();
    expect(data.samples).toHaveLength(2);
    expect(data.message).toContain("Successfully collected 2 sample(s)");

    // Verify service was called correctly
    expect(LabOrderService.collectSamples).toHaveBeenCalledWith(
      mockUser.tenantId,
      mockOrderId,
      mockUser.id,
      expect.arrayContaining([
        expect.objectContaining({
          barcode: "SMP-2025-001234-01",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1", "test-2"],
        }),
      ]),
    );
  });

  it("should return 401 when user is not authenticated", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe("Unauthorized");
    expect(LabOrderService.collectSamples).not.toHaveBeenCalled();
  });

  it("should return 401 when user has no tenantId", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      ...mockUser,
      tenantId: undefined,
    } as any);

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe("Unauthorized");
  });

  it("should return 400 for invalid request body (missing samples)", async () => {
    const invalidBody = {
      samples: [],
    };

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(invalidBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe("Validation error");
    expect(data.details).toBeDefined();
    expect(LabOrderService.collectSamples).not.toHaveBeenCalled();
  });

  it("should return 400 for invalid barcode format", async () => {
    const invalidBody = {
      samples: [
        {
          sampleId: "sample-1",
          barcode: "INVALID-BARCODE",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1"],
        },
      ],
    };

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(invalidBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe("Validation error");
    expect(data.details).toBeDefined();
  });

  it("should return 400 for missing required fields", async () => {
    const invalidBody = {
      samples: [
        {
          sampleId: "sample-1",
          barcode: "SMP-2025-001234-01",
          // Missing sampleType and containerType
          testIds: ["test-1"],
        },
      ],
    };

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(invalidBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe("Validation error");
  });

  it("should return 404 when order is not found", async () => {
    vi.mocked(LabOrderService.collectSamples).mockRejectedValue(
      new Error("Order not found"),
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.error).toBe("Lab order not found");
  });

  it("should return 400 for duplicate barcode", async () => {
    vi.mocked(LabOrderService.collectSamples).mockRejectedValue(
      new Error("Duplicate barcode(s) detected: SMP-2025-001234-01"),
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toContain("Duplicate barcode");
  });

  it("should return 403 when user does not have access to order", async () => {
    vi.mocked(LabOrderService.collectSamples).mockRejectedValue(
      new Error("Forbidden"),
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.error).toBe("Access denied to this lab order");
  });

  it("should return 500 for unexpected errors", async () => {
    vi.mocked(LabOrderService.collectSamples).mockRejectedValue(
      new Error("Database connection failed"),
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(mockRequestBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe("Database connection failed");
  });

  it("should handle single sample collection", async () => {
    const singleSampleBody = {
      samples: [
        {
          sampleId: "sample-1",
          barcode: "SMP-2025-001234-01",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1"],
        },
      ],
    };

    const singleSampleResponse = {
      ...mockServiceResponse,
      samples: [mockServiceResponse.samples[0]],
    };

    vi.mocked(LabOrderService.collectSamples).mockResolvedValue(
      singleSampleResponse as any,
    );

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(singleSampleBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.samples).toHaveLength(1);
    expect(data.message).toContain("Successfully collected 1 sample(s)");
  });

  it("should validate testIds array is not empty", async () => {
    const invalidBody = {
      samples: [
        {
          sampleId: "sample-1",
          barcode: "SMP-2025-001234-01",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: [], // Empty array
        },
      ],
    };

    const request = new NextRequest(
      `http://localhost:3000/api/lab-orders/${mockOrderId}/collect-samples`,
      {
        method: "POST",
        body: JSON.stringify(invalidBody),
      },
    );

    const context = {
      params: Promise.resolve({ id: mockOrderId }),
    };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe("Validation error");
  });
});
