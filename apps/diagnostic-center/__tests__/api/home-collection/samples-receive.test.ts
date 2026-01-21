/**
 * Unit tests for POST /api/home-collection/samples/receive endpoint
 * Tests authentication, request validation, sample reception, and response format
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/home-collection/samples/receive/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    receiveSample: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    sensitive: {},
  },
}));

describe("POST /api/home-collection/samples/receive", () => {
  const mockUser = {
    id: "lab-staff-1",
    tenantId: "tenant-1",
    email: "labstaff@example.com",
    role: "technician",
  };

  const mockReceptionResult = {
    id: "order-1",
    barcodeNumber: "BC-12345",
    orderNumber: "ORD-001",
    patientName: "Amit Sharma",
    tests: ["Complete Blood Count", "Lipid Profile"],
    receivedAt: new Date("2025-01-20T10:30:00Z"),
    status: "received",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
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
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if barcodeNumber is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(data.details).toBeDefined();
      expect(data.details.some((d: any) => d.field === "barcodeNumber")).toBe(
        true,
      );
    });

    it("should return 400 if barcodeNumber is empty string", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(
        data.details.some((d: any) =>
          d.message.includes("Barcode number is required"),
        ),
      ).toBe(true);
    });

    it("should return 400 if barcodeNumber is not a string", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: 12345,
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
    });
  });

  describe("Sample Reception", () => {
    it("should successfully receive sample", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.sample.barcodeNumber).toBe("BC-12345");
      expect(data.sample.orderNumber).toBe("ORD-001");
      expect(data.sample.patientName).toBe("Amit Sharma");
      expect(data.sample.tests).toHaveLength(2);
      expect(data.sample.status).toBe("received");

      expect(HomeCollectionService.receiveSample).toHaveBeenCalledWith(
        "tenant-1",
        "BC-12345",
        "lab-staff-1",
      );
    });

    it("should extract receivedBy from authenticated user", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      await POST(request);

      expect(HomeCollectionService.receiveSample).toHaveBeenCalledWith(
        "tenant-1",
        "BC-12345",
        "lab-staff-1", // user.id from mockUser
      );
    });

    it("should return 400 if barcode not found", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error("Sample with barcode INVALID-BC not found"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "INVALID-BC",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("not found");
    });

    it("should return 400 if sample has not been submitted yet", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error("Sample with barcode BC-12345 has not been submitted yet"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("has not been submitted yet");
    });

    it("should return 400 if sample has already been received", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error(
          "Sample with barcode BC-12345 has already been received at 2025-01-20T09:00:00.000Z",
        ),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("has already been received");
    });

    it("should return 500 for other service errors", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Database connection failed");
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data).toHaveProperty("success");
      expect(data).toHaveProperty("sample");
      expect(typeof data.success).toBe("boolean");
      expect(typeof data.sample).toBe("object");
    });

    it("should include all sample details in response", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.sample).toHaveProperty("id");
      expect(data.sample).toHaveProperty("barcodeNumber");
      expect(data.sample).toHaveProperty("orderNumber");
      expect(data.sample).toHaveProperty("patientName");
      expect(data.sample).toHaveProperty("tests");
      expect(data.sample).toHaveProperty("receivedAt");
      expect(data.sample).toHaveProperty("status");
      expect(Array.isArray(data.sample.tests)).toBe(true);
    });

    it("should format receivedAt as ISO string", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(typeof data.sample.receivedAt).toBe("string");
      expect(data.sample.receivedAt).toBe("2025-01-20T10:30:00.000Z");
      // Verify it's a valid ISO date string
      expect(new Date(data.sample.receivedAt).toISOString()).toBe(
        data.sample.receivedAt,
      );
    });

    it("should return success true on successful reception", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.success).toBe(true);
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: "invalid json",
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it("should handle service errors gracefully", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error("Unexpected error"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Unexpected error");
    });

    it("should handle empty error message", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error(),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Internal server error");
    });
  });

  describe("Service Integration", () => {
    it("should call service with correct parameters", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        mockReceptionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      await POST(request);

      expect(HomeCollectionService.receiveSample).toHaveBeenCalledTimes(1);
      expect(HomeCollectionService.receiveSample).toHaveBeenCalledWith(
        "tenant-1",
        "BC-12345",
        "lab-staff-1",
      );
    });

    it("should handle different barcode formats", async () => {
      const testCases = [
        "BC-12345",
        "HC-20250120-ABC123",
        "SAMPLE-001",
        "1234567890",
      ];

      for (const barcode of testCases) {
        vi.clearAllMocks();
        vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
        vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue({
          ...mockReceptionResult,
          barcodeNumber: barcode,
        });

        const request = new NextRequest(
          "http://localhost:3000/api/home-collection/samples/receive",
          {
            method: "POST",
            body: JSON.stringify({
              barcodeNumber: barcode,
            }),
          },
        );
        const response = await POST(request);

        expect(response.status).toBe(200);
        const data = await response.json();
        expect(data.sample.barcodeNumber).toBe(barcode);
      }
    });

    it("should handle samples with multiple tests", async () => {
      const multiTestResult = {
        ...mockReceptionResult,
        tests: ["Test 1", "Test 2", "Test 3", "Test 4", "Test 5"],
      };

      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        multiTestResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.sample.tests).toHaveLength(5);
      expect(data.sample.tests).toEqual([
        "Test 1",
        "Test 2",
        "Test 3",
        "Test 4",
        "Test 5",
      ]);
    });

    it("should handle samples with single test", async () => {
      const singleTestResult = {
        ...mockReceptionResult,
        tests: ["Complete Blood Count"],
      };

      vi.mocked(HomeCollectionService.receiveSample).mockResolvedValue(
        singleTestResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.sample.tests).toHaveLength(1);
      expect(data.sample.tests[0]).toBe("Complete Blood Count");
    });
  });

  describe("Idempotence", () => {
    it("should prevent duplicate reception", async () => {
      vi.mocked(HomeCollectionService.receiveSample).mockRejectedValue(
        new Error(
          "Sample with barcode BC-12345 has already been received at 2025-01-20T09:00:00.000Z",
        ),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/receive",
        {
          method: "POST",
          body: JSON.stringify({
            barcodeNumber: "BC-12345",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("has already been received");
    });
  });
});
