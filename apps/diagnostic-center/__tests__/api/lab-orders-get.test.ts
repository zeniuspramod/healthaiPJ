/**
 * Tests for Lab Orders GET API Route
 *
 * Verifies GET /api/lab-orders/[id] functionality with optional sample consolidation.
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
    LabOrderService: {
      getLabOrderById: vi.fn(),
    },
    SampleConsolidationService: {
      consolidateSamples: vi.fn(),
    },
  };
});

import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  SampleConsolidationService,
} from "@healthai/services";
import { GET } from "@/app/api/lab-orders/[id]/route";

describe("GET /api/lab-orders/[id]", () => {
  const mockUser = {
    id: "user-123",
    tenantId: "tenant-123",
  };

  const mockOrder = {
    id: "order-123",
    orderNumber: "ORD-2025-001234",
    status: "pending",
    patient: {
      id: "patient-123",
      firstName: "John",
      lastName: "Doe",
      mrn: "MRN-12345",
    },
    items: [
      {
        id: "item-1",
        test: {
          id: "test-1",
          name: "CBC",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "3ml",
        },
      },
      {
        id: "item-2",
        test: {
          id: "test-2",
          name: "ESR",
          sampleType: "Blood",
          container: "EDTA",
          sampleVolume: "2ml",
        },
      },
      {
        id: "item-3",
        test: {
          id: "test-3",
          name: "Lipid Profile",
          sampleType: "Blood",
          container: "Gel Separator",
          sampleVolume: "5ml",
        },
      },
    ],
  };

  const mockConsolidatedSamples = [
    {
      id: "sample-1",
      sampleType: "Blood",
      container: "EDTA",
      containerColor: "purple",
      volume: "4ml",
      tests: [
        { id: "test-1", name: "CBC" },
        { id: "test-2", name: "ESR" },
      ],
      barcode: null,
      barcodeGenerated: false,
      collected: false,
      scannedBarcode: null,
    },
    {
      id: "sample-2",
      sampleType: "Blood",
      container: "Gel Separator",
      containerColor: "yellow",
      volume: "6ml",
      tests: [{ id: "test-3", name: "Lipid Profile" }],
      barcode: null,
      barcodeGenerated: false,
      collected: false,
      scannedBarcode: null,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any);
    // Return a fresh copy of mockOrder each time to avoid mutation issues
    vi.mocked(LabOrderService.getLabOrderById).mockImplementation(async () =>
      JSON.parse(JSON.stringify(mockOrder)),
    );
    vi.mocked(SampleConsolidationService.consolidateSamples).mockReturnValue(
      mockConsolidatedSamples as any,
    );
  });

  describe("Authentication", () => {
    it("should return 401 if not authenticated", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("should return 401 if user has no tenantId", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-123" } as any);

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(401);
    });
  });

  describe("Basic Order Retrieval", () => {
    it("should fetch order without samples when includeSamples is not provided", async () => {
      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.id).toBe("order-123");
      expect(data.orderNumber).toBe("ORD-2025-001234");
      expect(data.consolidatedSamples).toBeUndefined();
      expect(LabOrderService.getLabOrderById).toHaveBeenCalledWith(
        mockUser.tenantId,
        "order-123",
      );
      expect(
        SampleConsolidationService.consolidateSamples,
      ).not.toHaveBeenCalled();
    });

    it("should return 404 if order not found", async () => {
      vi.mocked(LabOrderService.getLabOrderById).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-999",
      );
      const context = { params: Promise.resolve({ id: "order-999" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toBe("Order not found");
    });
  });

  describe("Sample Consolidation", () => {
    it("should include consolidated samples when includeSamples=true", async () => {
      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=true",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.id).toBe("order-123");
      expect(data.consolidatedSamples).toBeDefined();
      expect(data.consolidatedSamples).toHaveLength(2);
      expect(data.consolidatedSamples[0].sampleType).toBe("Blood");
      expect(data.consolidatedSamples[0].container).toBe("EDTA");
      expect(data.consolidatedSamples[0].tests).toHaveLength(2);
      expect(data.consolidatedSamples[1].container).toBe("Gel Separator");

      expect(
        SampleConsolidationService.consolidateSamples,
      ).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            id: "test-1",
            name: "CBC",
            sampleType: "Blood",
            container: "EDTA",
            sampleVolume: "3ml",
          }),
          expect.objectContaining({
            id: "test-2",
            name: "ESR",
            sampleType: "Blood",
            container: "EDTA",
            sampleVolume: "2ml",
          }),
          expect.objectContaining({
            id: "test-3",
            name: "Lipid Profile",
            sampleType: "Blood",
            container: "Gel Separator",
            sampleVolume: "5ml",
          }),
        ]),
      );
    });

    it("should not include samples when includeSamples=false", async () => {
      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=false",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.consolidatedSamples).toBeUndefined();
      expect(
        SampleConsolidationService.consolidateSamples,
      ).not.toHaveBeenCalled();
    });

    it("should handle orders with package tests", async () => {
      const orderWithPackage = {
        ...mockOrder,
        items: [
          {
            id: "item-1",
            package: {
              id: "package-1",
              name: "Basic Health Package",
              tests: [
                {
                  test: {
                    id: "test-1",
                    name: "CBC",
                    sampleType: "Blood",
                    container: "EDTA",
                    sampleVolume: "3ml",
                  },
                },
                {
                  test: {
                    id: "test-2",
                    name: "Blood Sugar",
                    sampleType: "Blood",
                    container: "Fluoride",
                    sampleVolume: "2ml",
                  },
                },
              ],
            },
          },
        ],
      };

      vi.mocked(LabOrderService.getLabOrderById).mockResolvedValue(
        orderWithPackage as any,
      );

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=true",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      expect(
        SampleConsolidationService.consolidateSamples,
      ).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: "test-1", name: "CBC" }),
          expect.objectContaining({ id: "test-2", name: "Blood Sugar" }),
        ]),
      );
    });

    it("should handle orders with both individual tests and packages", async () => {
      const mixedOrder = {
        ...mockOrder,
        items: [
          {
            id: "item-1",
            test: {
              id: "test-1",
              name: "CBC",
              sampleType: "Blood",
              container: "EDTA",
              sampleVolume: "3ml",
            },
          },
          {
            id: "item-2",
            package: {
              id: "package-1",
              name: "Lipid Package",
              tests: [
                {
                  test: {
                    id: "test-2",
                    name: "Lipid Profile",
                    sampleType: "Blood",
                    container: "Gel Separator",
                    sampleVolume: "5ml",
                  },
                },
              ],
            },
          },
        ],
      };

      vi.mocked(LabOrderService.getLabOrderById).mockResolvedValue(
        mixedOrder as any,
      );

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=true",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      expect(
        SampleConsolidationService.consolidateSamples,
      ).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: "test-1", name: "CBC" }),
          expect.objectContaining({ id: "test-2", name: "Lipid Profile" }),
        ]),
      );
    });

    it("should handle orders with no tests", async () => {
      const emptyOrder = {
        ...mockOrder,
        items: [],
      };

      vi.mocked(LabOrderService.getLabOrderById).mockResolvedValue(
        emptyOrder as any,
      );
      vi.mocked(SampleConsolidationService.consolidateSamples).mockReturnValue(
        [],
      );

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=true",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.consolidatedSamples).toEqual([]);
    });
  });

  describe("Error Handling", () => {
    it("should handle service errors gracefully", async () => {
      vi.mocked(LabOrderService.getLabOrderById).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Database connection failed");
    });

    it("should handle consolidation service errors", async () => {
      vi.mocked(
        SampleConsolidationService.consolidateSamples,
      ).mockImplementation(() => {
        throw new Error("Consolidation failed");
      });

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123?includeSamples=true",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Consolidation failed");
    });

    it("should handle unknown errors", async () => {
      vi.mocked(LabOrderService.getLabOrderById).mockRejectedValue(
        "Unknown error",
      );

      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe("Internal server error");
    });
  });

  describe("Backward Compatibility", () => {
    it("should maintain backward compatibility for existing callers", async () => {
      const request = new NextRequest(
        "http://localhost/api/lab-orders/order-123",
      );
      const context = { params: Promise.resolve({ id: "order-123" }) };
      const response = await GET(request, context);

      expect(response.status).toBe(200);
      const data = await response.json();

      // Verify all existing fields are present
      expect(data.id).toBeDefined();
      expect(data.orderNumber).toBeDefined();
      expect(data.status).toBeDefined();
      expect(data.patient).toBeDefined();
      expect(data.items).toBeDefined();

      // Verify new field is NOT present when not requested
      expect(data.consolidatedSamples).toBeUndefined();
    });
  });
});
