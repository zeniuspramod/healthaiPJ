/**
 * Test for enhanced home collection service filtering
 * Tests the new filtering capabilities added in task 1
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { HomeCollectionService } from "../src/diagnostic/home-collection-service";
import { getDiagnosticTenantContext } from "@healthai/database";

// Mock the database context
vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(),
}));

describe("HomeCollectionService Enhanced Filtering", () => {
  const mockTenantId = "tenant-1";

  const mockSlots = [
    {
      id: "slot-1",
      tenantId: mockTenantId,
      areaCode: "110001",
      areaName: "Sector 62, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "09:00-11:00",
      maxCollections: 10,
      bookedCount: 2, // 20% - available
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
      tenantId: mockTenantId,
      areaCode: "110002",
      areaName: "Sector 63, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "11:00-13:00",
      maxCollections: 10,
      bookedCount: 5, // 50% - partial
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
      id: "slot-3",
      tenantId: mockTenantId,
      areaCode: "110003",
      areaName: "Sector 64, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "14:00-16:00",
      maxCollections: 10,
      bookedCount: 10, // 100% - full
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

  const mockDb = {
    homeCollectionSlot: {
      findMany: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDiagnosticTenantContext).mockResolvedValue({
      db: mockDb as any,
      tenantId: mockTenantId,
    });
  });

  describe("Status Filtering", () => {
    it('should filter slots by "available" status (0-30%)', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        status: "available",
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("slot-1");
      expect(
        result[0].bookedCount / result[0].maxCollections,
      ).toBeLessThanOrEqual(0.3);
    });

    it('should filter slots by "partial" status (31-99%)', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        status: "partial",
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("slot-2");
      const percentage = result[0].bookedCount / result[0].maxCollections;
      expect(percentage).toBeGreaterThan(0.3);
      expect(percentage).toBeLessThan(1.0);
    });

    it('should filter slots by "full" status (100%)', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        status: "full",
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("slot-3");
      expect(result[0].bookedCount / result[0].maxCollections).toBe(1.0);
    });
  });

  describe("Capacity Threshold Filtering", () => {
    it('should filter slots with "gte:50" threshold', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        capacityThreshold: { operator: "gte", value: 50 },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("slot-2");
      expect(result[1].id).toBe("slot-3");
      result.forEach((slot) => {
        const percentage = (slot.bookedCount / slot.maxCollections) * 100;
        expect(percentage).toBeGreaterThanOrEqual(50);
      });
    });

    it('should filter slots with "lt:50" threshold', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        capacityThreshold: { operator: "lt", value: 50 },
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("slot-1");
      const percentage =
        (result[0].bookedCount / result[0].maxCollections) * 100;
      expect(percentage).toBeLessThan(50);
    });

    it('should filter slots with "lte:50" threshold', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        capacityThreshold: { operator: "lte", value: 50 },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("slot-1");
      expect(result[1].id).toBe("slot-2");
      result.forEach((slot) => {
        const percentage = (slot.bookedCount / slot.maxCollections) * 100;
        expect(percentage).toBeLessThanOrEqual(50);
      });
    });

    it('should filter slots with "gt:20" threshold', async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue(mockSlots);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        capacityThreshold: { operator: "gt", value: 20 },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("slot-2");
      expect(result[1].id).toBe("slot-3");
      result.forEach((slot) => {
        const percentage = (slot.bookedCount / slot.maxCollections) * 100;
        expect(percentage).toBeGreaterThan(20);
      });
    });
  });

  describe("Area Filtering", () => {
    it("should filter slots by multiple area IDs", async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue([
        mockSlots[0],
        mockSlots[1],
      ]);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        areaIds: ["110001", "110002"],
      });

      expect(mockDb.homeCollectionSlot.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          areaCode: { in: ["110001", "110002"] },
        },
        orderBy: [{ date: "asc" }, { timeWindow: "asc" }],
      });
    });
  });

  describe("Time Window Filtering", () => {
    it("should filter slots by multiple time windows", async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue([
        mockSlots[0],
        mockSlots[1],
      ]);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        timeWindows: ["09:00-11:00", "11:00-13:00"],
      });

      expect(mockDb.homeCollectionSlot.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          timeWindow: { in: ["09:00-11:00", "11:00-13:00"] },
        },
        orderBy: [{ date: "asc" }, { timeWindow: "asc" }],
      });
    });
  });

  describe("Combined Filtering", () => {
    it("should apply multiple filters together", async () => {
      mockDb.homeCollectionSlot.findMany.mockResolvedValue([mockSlots[1]]);

      const result = await HomeCollectionService.findSlots(mockTenantId, {
        date: "2024-01-15",
        areaIds: ["110002"],
        timeWindows: ["11:00-13:00"],
        status: "partial",
        capacityThreshold: { operator: "gte", value: 40 },
      });

      // Verify database query includes basic filters
      const callArgs = mockDb.homeCollectionSlot.findMany.mock.calls[0][0];
      expect(callArgs.where.tenantId).toBe(mockTenantId);
      expect(callArgs.where.areaCode).toEqual({ in: ["110002"] });
      expect(callArgs.where.timeWindow).toEqual({ in: ["11:00-13:00"] });
      expect(callArgs.where.date).toBeDefined();

      // Verify client-side filters are applied
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("slot-2");

      // Verify status filter (partial: 31-99%)
      const percentage =
        (result[0].bookedCount / result[0].maxCollections) * 100;
      expect(percentage).toBeGreaterThan(30);
      expect(percentage).toBeLessThan(100);

      // Verify capacity threshold filter (gte:40)
      expect(percentage).toBeGreaterThanOrEqual(40);
    });
  });
});

describe("HomeCollectionService Bulk Update", () => {
  const mockTenantId = "tenant-1";

  const mockSlots = [
    {
      id: "slot-1",
      tenantId: mockTenantId,
      areaCode: "110001",
      areaName: "Sector 62, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "09:00-11:00",
      maxCollections: 10,
      bookedCount: 5,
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
      tenantId: mockTenantId,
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
    {
      id: "slot-3",
      tenantId: mockTenantId,
      areaCode: "110003",
      areaName: "Sector 64, Noida",
      date: new Date("2024-01-15"),
      timeWindow: "14:00-16:00",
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
  ];

  const mockDb = {
    homeCollectionSlot: {
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDiagnosticTenantContext).mockResolvedValue({
      db: mockDb as any,
      tenantId: mockTenantId,
    });
  });

  describe("Input Validation", () => {
    it("should throw error if no slot IDs provided", async () => {
      await expect(
        HomeCollectionService.bulkUpdateSlots(mockTenantId, [], {
          maxCollections: 20,
        }),
      ).rejects.toThrow("No slot IDs provided for update");
    });

    it("should throw error if no update fields provided", async () => {
      await expect(
        HomeCollectionService.bulkUpdateSlots(mockTenantId, ["slot-1"], {}),
      ).rejects.toThrow(
        "At least one update field (maxCollections or isActive) must be provided",
      );
    });

    it("should throw error if maxCollections is negative", async () => {
      await expect(
        HomeCollectionService.bulkUpdateSlots(mockTenantId, ["slot-1"], {
          maxCollections: -5,
        }),
      ).rejects.toThrow("maxCollections must be a non-negative number");
    });

    it("should accept maxCollections as 0", async () => {
      // Create a slot with 0 bookedCount to allow maxCollections = 0
      const slotWithZeroBookings = {
        ...mockSlots[0],
        bookedCount: 0,
      };

      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([slotWithZeroBookings]),
            update: vi.fn().mockResolvedValue(slotWithZeroBookings),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1"],
        { maxCollections: 0 },
      );

      expect(result.updated).toBe(1);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe("Successful Updates", () => {
    it("should successfully update maxCollections for multiple slots", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue(mockSlots),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2", "slot-3"],
        { maxCollections: 20 },
      );

      expect(result.updated).toBe(3);
      expect(result.errors).toHaveLength(0);
    });

    it("should successfully update isActive for multiple slots", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[0], mockSlots[1]]),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2"],
        { isActive: false },
      );

      expect(result.updated).toBe(2);
      expect(result.errors).toHaveLength(0);
    });

    it("should successfully update both maxCollections and isActive", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[0]]),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1"],
        { maxCollections: 15, isActive: true },
      );

      expect(result.updated).toBe(1);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe("Validation Errors", () => {
    it("should report error when maxCollections < bookedCount", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[1]]), // bookedCount = 8
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-2"],
        { maxCollections: 5 }, // Less than bookedCount (8)
      );

      expect(result.updated).toBe(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].slotId).toBe("slot-2");
      expect(result.errors[0].error).toContain(
        "cannot be less than bookedCount",
      );
    });

    it("should report errors for missing slots", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[0]]), // Only slot-1 found
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-missing"],
        { maxCollections: 20 },
      );

      expect(result.updated).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].slotId).toBe("slot-missing");
      expect(result.errors[0].error).toBe(
        "Slot not found or does not belong to tenant",
      );
    });

    it("should handle partial success with multiple errors", async () => {
      const slot1 = mockSlots[0]; // bookedCount = 5
      const slot2 = mockSlots[1]; // bookedCount = 8
      const slot3 = mockSlots[2]; // bookedCount = 3

      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([slot1, slot2, slot3]),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2", "slot-3"],
        { maxCollections: 6 }, // Valid for slot-1 and slot-3, but not slot-2 (bookedCount=8)
      );

      expect(result.updated).toBe(2); // slot-1 and slot-3
      expect(result.errors).toHaveLength(1); // slot-2
      expect(result.errors[0].slotId).toBe("slot-2");
      expect(result.errors[0].error).toContain(
        "cannot be less than bookedCount",
      );
    });
  });

  describe("Transaction Atomicity", () => {
    it("should use transaction for atomicity", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue(mockSlots),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2"],
        { maxCollections: 20 },
      );

      expect(mockDb.$transaction).toHaveBeenCalledTimes(1);
    });

    it("should query slots within transaction", async () => {
      const mockFindMany = vi.fn().mockResolvedValue(mockSlots);

      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: mockFindMany,
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2", "slot-3"],
        { maxCollections: 20 },
      );

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1", "slot-2", "slot-3"] },
          tenantId: mockTenantId,
        },
      });
    });

    it("should update each slot individually within transaction", async () => {
      const mockUpdate = vi.fn().mockResolvedValue({});

      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[0], mockSlots[1]]),
            update: mockUpdate,
          },
        };
        return callback(tx);
      });

      await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2"],
        { maxCollections: 20, isActive: false },
      );

      expect(mockUpdate).toHaveBeenCalledTimes(2);
      expect(mockUpdate).toHaveBeenCalledWith({
        where: { id: "slot-1" },
        data: { maxCollections: 20, isActive: false },
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        where: { id: "slot-2" },
        data: { maxCollections: 20, isActive: false },
      });
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty slot list from database", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([]),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2"],
        { maxCollections: 20 },
      );

      expect(result.updated).toBe(0);
      expect(result.errors).toHaveLength(2);
      expect(result.errors[0].error).toBe(
        "Slot not found or does not belong to tenant",
      );
      expect(result.errors[1].error).toBe(
        "Slot not found or does not belong to tenant",
      );
    });

    it("should handle update errors gracefully", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[0], mockSlots[1]]),
            update: vi
              .fn()
              .mockResolvedValueOnce({}) // First update succeeds
              .mockRejectedValueOnce(
                new Error("Database constraint violation"),
              ), // Second fails
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-1", "slot-2"],
        { maxCollections: 20 },
      );

      expect(result.updated).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].slotId).toBe("slot-2");
      expect(result.errors[0].error).toBe("Database constraint violation");
    });

    it("should allow updating maxCollections to equal bookedCount", async () => {
      mockDb.$transaction.mockImplementation(async (callback) => {
        const tx = {
          homeCollectionSlot: {
            findMany: vi.fn().mockResolvedValue([mockSlots[1]]), // bookedCount = 8
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const result = await HomeCollectionService.bulkUpdateSlots(
        mockTenantId,
        ["slot-2"],
        { maxCollections: 8 }, // Equal to bookedCount
      );

      expect(result.updated).toBe(1);
      expect(result.errors).toHaveLength(0);
    });
  });
});
