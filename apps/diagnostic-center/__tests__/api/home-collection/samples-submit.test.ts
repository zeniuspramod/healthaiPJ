/**
 * Unit tests for POST /api/home-collection/samples/submit endpoint
 * Tests authentication, request validation, sample submission, and response format
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/home-collection/samples/submit/route";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    submitSamples: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    sensitive: {},
  },
}));

describe("POST /api/home-collection/samples/submit", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "phlebotomist@example.com",
    role: "phlebotomist",
  };

  const mockSubmissionResult = {
    submissionId: "SUB-1234567890-ABC123",
    count: 2,
    samples: [
      {
        orderNumber: "ORD-001",
        barcodeNumber: "BC-12345",
        patientName: "Amit Sharma",
        tests: ["Complete Blood Count", "Lipid Profile"],
      },
      {
        orderNumber: "ORD-002",
        barcodeNumber: "BC-67890",
        patientName: "Priya Patel",
        tests: ["Thyroid Profile"],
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
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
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
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if labOrderIds is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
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
      expect(data.details.some((d: any) => d.field === "labOrderIds")).toBe(
        true,
      );
    });

    it("should return 400 if labOrderIds is empty array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: [],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
      expect(
        data.details.some((d: any) =>
          d.message.includes("At least one lab order ID is required"),
        ),
      ).toBe(true);
    });

    it("should return 400 if labOrderIds is not an array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: "not-an-array",
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if labOrderIds contains empty strings", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("Validation error");
    });
  });

  describe("Sample Submission", () => {
    it("should successfully submit samples", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        mockSubmissionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.submissionId).toBe("SUB-1234567890-ABC123");
      expect(data.count).toBe(2);
      expect(data.samples).toHaveLength(2);

      expect(HomeCollectionService.submitSamples).toHaveBeenCalledWith(
        "tenant-1",
        ["order-1", "order-2"],
      );
    });

    it("should successfully submit single sample", async () => {
      const singleSampleResult = {
        submissionId: "SUB-1234567890-XYZ789",
        count: 1,
        samples: [
          {
            orderNumber: "ORD-001",
            barcodeNumber: "BC-12345",
            patientName: "Amit Sharma",
            tests: ["Complete Blood Count"],
          },
        ],
      };

      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        singleSampleResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.count).toBe(1);
      expect(data.samples).toHaveLength(1);
    });

    it("should successfully submit multiple samples", async () => {
      const multipleSamplesResult = {
        submissionId: "SUB-1234567890-MULTI",
        count: 5,
        samples: Array(5)
          .fill(null)
          .map((_, i) => ({
            orderNumber: `ORD-00${i + 1}`,
            barcodeNumber: `BC-${10000 + i}`,
            patientName: `Patient ${i + 1}`,
            tests: ["Test A", "Test B"],
          })),
      };

      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        multipleSamplesResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: [
              "order-1",
              "order-2",
              "order-3",
              "order-4",
              "order-5",
            ],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.count).toBe(5);
      expect(data.samples).toHaveLength(5);
    });

    it('should return 400 if service throws "No lab orders provided" error', async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error("No lab orders provided for submission"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["invalid-id"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("No lab orders provided for submission");
    });

    it('should return 400 if service throws "No valid home collection lab orders found" error', async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error("No valid home collection lab orders found"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["invalid-id"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe("No valid home collection lab orders found");
    });

    it('should return 400 if service throws "missing barcodes" error', async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error(
          "Cannot submit samples without barcodes. 2 order(s) missing barcodes. Samples must be marked as collected before submission.",
        ),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain("missing barcodes");
    });

    it("should return 500 for other service errors", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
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
      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        mockSubmissionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data).toHaveProperty("submissionId");
      expect(data).toHaveProperty("count");
      expect(data).toHaveProperty("samples");
      expect(typeof data.submissionId).toBe("string");
      expect(typeof data.count).toBe("number");
      expect(Array.isArray(data.samples)).toBe(true);
    });

    it("should include all sample details in response", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        mockSubmissionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.samples[0]).toHaveProperty("orderNumber");
      expect(data.samples[0]).toHaveProperty("barcodeNumber");
      expect(data.samples[0]).toHaveProperty("patientName");
      expect(data.samples[0]).toHaveProperty("tests");
      expect(Array.isArray(data.samples[0].tests)).toBe(true);
    });

    it("should return submission receipt with correct sample count", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        mockSubmissionResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.count).toBe(data.samples.length);
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: "invalid json",
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
    });

    it("should handle service errors gracefully", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error("Unexpected error"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Unexpected error");
    });

    it("should handle empty error message", async () => {
      vi.mocked(HomeCollectionService.submitSamples).mockRejectedValue(
        new Error(),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1"],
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
      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        mockSubmissionResult,
      );

      const labOrderIds = ["order-1", "order-2", "order-3"];
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({ labOrderIds }),
        },
      );
      await POST(request);

      expect(HomeCollectionService.submitSamples).toHaveBeenCalledTimes(1);
      expect(HomeCollectionService.submitSamples).toHaveBeenCalledWith(
        "tenant-1",
        labOrderIds,
      );
    });

    it("should pass through service response unchanged", async () => {
      const customResult = {
        submissionId: "CUSTOM-ID",
        count: 3,
        samples: [
          {
            orderNumber: "CUSTOM-001",
            barcodeNumber: "CUSTOM-BC-001",
            patientName: "Custom Patient",
            tests: ["Custom Test"],
          },
          {
            orderNumber: "CUSTOM-002",
            barcodeNumber: "CUSTOM-BC-002",
            patientName: "Another Patient",
            tests: ["Test A", "Test B"],
          },
          {
            orderNumber: "CUSTOM-003",
            barcodeNumber: "CUSTOM-BC-003",
            patientName: "Third Patient",
            tests: ["Test C"],
          },
        ],
      };

      vi.mocked(HomeCollectionService.submitSamples).mockResolvedValue(
        customResult,
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/samples/submit",
        {
          method: "POST",
          body: JSON.stringify({
            labOrderIds: ["order-1", "order-2", "order-3"],
          }),
        },
      );
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data).toEqual(customResult);
    });
  });
});
