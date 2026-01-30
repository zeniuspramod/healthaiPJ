/**
 * API Route Tests: POST /api/lab-orders/[id]/generate-barcode
 *
 * Purpose: Test barcode generation endpoint
 *
 * Test Coverage:
 * - Authentication required
 * - Request body validation
 * - Barcode generation
 * - Barcode format validation
 * - Error handling
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { getCurrentUser } from "@/lib/auth";
import { SampleConsolidationService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", async () => {
  const actual = await vi.importActual("@healthai/services");
  return {
    ...actual,
    SampleConsolidationService: {
      generateBarcodes: vi.fn(),
    },
    withRateLimit: (handler: any) => handler, // Bypass rate limiting in tests
  };
});

const mockGetCurrentUser = vi.mocked(getCurrentUser);
const mockGenerateBarcodes = vi.mocked(
  SampleConsolidationService.generateBarcodes,
);

describe("POST /api/lab-orders/[id]/generate-barcode", () => {
  const mockUser = {
    id: "user-123",
    tenantId: "tenant-123",
    email: "tech@example.com",
    role: "technician",
  };

  const mockOrderId = "order-123";
  const mockSampleId = "sample-1";
  const mockBarcode = "SMP-2025-001234-01";

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(mockUser as any);
    mockGenerateBarcodes.mockResolvedValue([mockBarcode]);
  });

  // Helper function to create request
  const createRequest = (body: any) => {
    return new NextRequest(
      "http://localhost:3000/api/lab-orders/order-123/generate-barcode",
      {
        method: "POST",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  };

  // Helper function to create context
  const createContext = (orderId: string) => ({
    params: Promise.resolve({ id: orderId }),
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      mockGetCurrentUser.mockResolvedValue(null);

      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      mockGetCurrentUser.mockResolvedValue({
        ...mockUser,
        tenantId: null,
      } as any);

      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if orderId is missing", async () => {
      const req = createRequest({
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
      expect(data.details).toBeDefined();
    });

    it("should return 400 if sampleId is missing", async () => {
      const req = createRequest({
        orderId: mockOrderId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
      expect(data.details).toBeDefined();
    });

    it("should return 400 if orderId in URL does not match orderId in body", async () => {
      const req = createRequest({
        orderId: "different-order-id",
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Order ID mismatch between URL and request body");
    });

    it("should return 400 if orderId is empty string", async () => {
      const req = createRequest({
        orderId: "",
        sampleId: mockSampleId,
      });
      const context = createContext("");

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if sampleId is empty string", async () => {
      const req = createRequest({
        orderId: mockOrderId,
        sampleId: "",
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });
  });

  describe("Barcode Generation", () => {
    it("should generate a valid barcode successfully", async () => {
      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.barcode).toBe(mockBarcode);
      expect(data.sampleId).toBe(mockSampleId);
      expect(data.orderId).toBe(mockOrderId);
      expect(data.message).toContain("Barcode generated successfully");

      // Verify service was called correctly
      expect(mockGenerateBarcodes).toHaveBeenCalledWith(
        mockUser.tenantId,
        mockOrderId,
        1,
      );
    });

    it("should return barcode in correct format", async () => {
      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.barcode).toMatch(/^SMP-\d{4}-\d{6}-\d{2}$/);
    });

    it("should generate sequential barcodes for multiple calls", async () => {
      const barcode1 = "SMP-2025-001234-01";
      const barcode2 = "SMP-2025-001235-01";

      // First call
      mockGenerateBarcodes.mockResolvedValueOnce([barcode1]);
      const req1 = createRequest({
        orderId: mockOrderId,
        sampleId: "sample-1",
      });
      const context1 = createContext(mockOrderId);
      const response1 = await POST(req1, context1);
      const data1 = await response1.json();

      expect(data1.barcode).toBe(barcode1);

      // Second call
      mockGenerateBarcodes.mockResolvedValueOnce([barcode2]);
      const req2 = createRequest({
        orderId: mockOrderId,
        sampleId: "sample-2",
      });
      const context2 = createContext(mockOrderId);
      const response2 = await POST(req2, context2);
      const data2 = await response2.json();

      expect(data2.barcode).toBe(barcode2);
    });
  });

  describe("Error Handling", () => {
    it("should handle service errors gracefully", async () => {
      mockGenerateBarcodes.mockRejectedValue(
        new Error("Database connection failed"),
      );

      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Database connection failed");
    });

    it("should handle barcode count validation errors", async () => {
      mockGenerateBarcodes.mockRejectedValue(
        new Error("Barcode count must be positive"),
      );

      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Barcode count must be positive");
    });

    it("should handle unknown errors", async () => {
      mockGenerateBarcodes.mockRejectedValue("Unknown error");

      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      const response = await POST(req, context);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Internal server error");
    });
  });

  describe("Service Layer Integration", () => {
    it("should call SampleConsolidationService.generateBarcodes with correct parameters", async () => {
      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      await POST(req, context);

      expect(mockGenerateBarcodes).toHaveBeenCalledTimes(1);
      expect(mockGenerateBarcodes).toHaveBeenCalledWith(
        mockUser.tenantId,
        mockOrderId,
        1,
      );
    });

    it("should only generate 1 barcode per request", async () => {
      const req = createRequest({
        orderId: mockOrderId,
        sampleId: mockSampleId,
      });
      const context = createContext(mockOrderId);

      await POST(req, context);

      expect(mockGenerateBarcodes).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        1, // Always 1 barcode per request
      );
    });
  });
});
