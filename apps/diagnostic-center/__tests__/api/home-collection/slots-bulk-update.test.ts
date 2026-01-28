/**
 * Test for bulk update home collection slots API
 * Tests the bulk slot update endpoint
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { PATCH } from "@/app/api/home-collection/slots/bulk-update/route";
import { HomeCollectionService } from "@healthai/services";
import * as auth from "@/lib/auth";

// Mock dependencies
vi.mock("@/lib/auth");
vi.mock("@healthai/services", () => ({
  HomeCollectionService: {
    bulkUpdateSlots: vi.fn(),
  },
  withRateLimit: vi.fn((handler) => handler),
  RateLimitPresets: {
    userManagement: {},
  },
}));

describe("PATCH /api/home-collection/slots/bulk-update", () => {
  const mockUser = {
    id: "user-1",
    tenantId: "tenant-1",
    email: "test@example.com",
    role: "admin",
    firstName: "Test",
    lastName: "User",
    name: "Test User",
    tenantName: "Test Tenant",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getCurrentUser).mockResolvedValue(mockUser);
  });

  describe("Authentication", () => {
    it("should return 401 if user is not authenticated", async () => {
      vi.mocked(auth.getCurrentUser).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Unauthorized");
    });
  });

  describe("Request Validation", () => {
    it("should return 400 if slotIds is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if slotIds is empty array", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: [],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if updates is missing", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if updates is empty object", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: {},
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should return 400 if maxCollections is negative", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: -5 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Validation error");
    });

    it("should accept maxCollections as 0", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 1,
        errors: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 0 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(1);
    });
  });

  describe("Bulk Slot Update", () => {
    it("should successfully update maxCollections for multiple slots", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 3,
        errors: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1", "slot-2", "slot-3"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(3);
      expect(data.errors).toHaveLength(0);

      expect(HomeCollectionService.bulkUpdateSlots).toHaveBeenCalledWith(
        "tenant-1",
        ["slot-1", "slot-2", "slot-3"],
        { maxCollections: 20 },
      );
    });

    it("should successfully update isActive for multiple slots", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 2,
        errors: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1", "slot-2"],
            updates: { isActive: false },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(2);
      expect(data.errors).toHaveLength(0);

      expect(HomeCollectionService.bulkUpdateSlots).toHaveBeenCalledWith(
        "tenant-1",
        ["slot-1", "slot-2"],
        { isActive: false },
      );
    });

    it("should successfully update both maxCollections and isActive", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 1,
        errors: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 15, isActive: true },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(1);
      expect(data.errors).toHaveLength(0);

      expect(HomeCollectionService.bulkUpdateSlots).toHaveBeenCalledWith(
        "tenant-1",
        ["slot-1"],
        { maxCollections: 15, isActive: true },
      );
    });

    it("should report errors for slots that fail validation", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 2,
        errors: [
          {
            slotId: "slot-3",
            error: "maxCollections (5) cannot be less than bookedCount (8)",
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1", "slot-2", "slot-3"],
            updates: { maxCollections: 5 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(2);
      expect(data.errors).toHaveLength(1);
      expect(data.errors[0].slotId).toBe("slot-3");
      expect(data.errors[0].error).toContain("cannot be less than bookedCount");
    });

    it("should report errors for slots not found", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 1,
        errors: [
          {
            slotId: "slot-missing",
            error: "Slot not found or does not belong to tenant",
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1", "slot-missing"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(1);
      expect(data.errors).toHaveLength(1);
      expect(data.errors[0].slotId).toBe("slot-missing");
      expect(data.errors[0].error).toBe(
        "Slot not found or does not belong to tenant",
      );
    });

    it("should handle partial success with multiple errors", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 2,
        errors: [
          {
            slotId: "slot-2",
            error: "maxCollections (3) cannot be less than bookedCount (5)",
          },
          {
            slotId: "slot-4",
            error: "Slot not found or does not belong to tenant",
          },
        ],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1", "slot-2", "slot-3", "slot-4"],
            updates: { maxCollections: 3 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.updated).toBe(2);
      expect(data.errors).toHaveLength(2);
    });
  });

  describe("Response Format", () => {
    it("should return correct response structure", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockResolvedValue({
        updated: 1,
        errors: [],
      });

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty("updated");
      expect(data).toHaveProperty("errors");
      expect(typeof data.updated).toBe("number");
      expect(Array.isArray(data.errors)).toBe(true);
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON body", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: "invalid json",
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBeDefined();
    });

    it("should handle service layer errors gracefully", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockRejectedValue(
        new Error("Database connection failed"),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Database connection failed");
    });

    it("should handle service validation errors", async () => {
      vi.mocked(HomeCollectionService.bulkUpdateSlots).mockRejectedValue(
        new Error(
          "At least one update field (maxCollections or isActive) must be provided",
        ),
      );

      const request = new NextRequest(
        "http://localhost:3000/api/home-collection/slots/bulk-update",
        {
          method: "PATCH",
          body: JSON.stringify({
            slotIds: ["slot-1"],
            updates: { maxCollections: 20 },
          }),
        },
      );

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toContain("update field");
    });
  });
});
