import { describe, it, expect, beforeEach, vi } from "vitest";
import { BedAllocationService } from "./bed-allocation-service";
import prisma from "@/lib/db";

// Mock the prisma client
vi.mock("@/lib/db", () => ({
  default: {
    bed: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    ward: {
      update: vi.fn(),
    },
    bedAssignment: {
      create: vi.fn(),
    },
  },
}));

// Mock the BedManagementAgent
vi.mock("@/lib/ai/agents/bed-management-agent", () => ({
  BedManagementAgent: class {
    async evaluate() {
      return {
        recommendation: { allowed: true, bedId: "bed-123" },
        confidenceScore: 0.85,
        rationale: {
          summary: "Bed assignment is appropriate and safe.",
          factors: ["Specialty Match", "Capacity Available"],
          evidence: [],
        },
        riskLevel: "low" as const,
        metadata: {
          agentVersion: "2.0",
          generatedAt: new Date(),
        },
      };
    }
  },
}));

describe("BedAllocationService", () => {
  let service: BedAllocationService;

  beforeEach(() => {
    service = new BedAllocationService();
    vi.clearAllMocks();
  });

  describe("allocateBed", () => {
    it("should successfully allocate a bed when available beds exist", async () => {
      const mockBeds = [
        {
          id: "bed-1",
          bedNumber: "101",
          status: "available",
          isIsolation: false,
          ward: {
            id: "ward-1",
            name: "General Ward",
            type: "general",
          },
        },
      ];

      vi.mocked(prisma.bed.findMany).mockResolvedValue(mockBeds as any);

      const result = await service.allocateBed({
        tenantId: "tenant-1",
        patientId: "patient-1",
        admissionId: "admission-1",
      });

      expect(result.success).toBe(true);
      expect(result.bedId).toBe("bed-1");
      expect(result.bedNumber).toBe("101");
      expect(result.wardName).toBe("General Ward");
    });

    it("should return error when no beds are available", async () => {
      vi.mocked(prisma.bed.findMany).mockResolvedValue([]);

      const result = await service.allocateBed({
        tenantId: "tenant-1",
        patientId: "patient-1",
        admissionId: "admission-1",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("No available beds");
    });

    it("should return error when no isolation beds are available", async () => {
      vi.mocked(prisma.bed.findMany).mockResolvedValue([]);

      const result = await service.allocateBed({
        tenantId: "tenant-1",
        patientId: "patient-1",
        admissionId: "admission-1",
        requiresIsolation: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("No isolation beds available");
    });

    it("should filter beds by ward type when specified", async () => {
      const mockBeds = [
        {
          id: "bed-1",
          bedNumber: "ICU-101",
          status: "available",
          isIsolation: false,
          ward: {
            id: "ward-1",
            name: "ICU Ward",
            type: "icu",
          },
        },
      ];

      vi.mocked(prisma.bed.findMany).mockResolvedValue(mockBeds as any);

      const result = await service.allocateBed({
        tenantId: "tenant-1",
        patientId: "patient-1",
        admissionId: "admission-1",
        wardType: "icu",
      });

      expect(result.success).toBe(true);
      expect(result.wardName).toBe("ICU Ward");
      expect(prisma.bed.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ward: { type: "icu" },
          }),
        })
      );
    });
  });

  describe("assignBedInTransaction", () => {
    it("should create bed assignment and update bed and ward status", async () => {
      const mockTx = {
        bedAssignment: {
          create: vi.fn().mockResolvedValue({ id: "assignment-1" }),
        },
        bed: {
          update: vi.fn().mockResolvedValue({
            id: "bed-1",
            wardId: "ward-1",
            status: "occupied",
          }),
        },
        ward: {
          update: vi.fn().mockResolvedValue({ id: "ward-1" }),
        },
      };

      const result = await service.assignBedInTransaction(
        mockTx,
        "tenant-1",
        "admission-1",
        "bed-1"
      );

      expect(mockTx.bedAssignment.create).toHaveBeenCalledWith({
        data: {
          tenantId: "tenant-1",
          admissionId: "admission-1",
          bedId: "bed-1",
          assignedDate: expect.any(Date),
        },
      });

      expect(mockTx.bed.update).toHaveBeenCalledWith({
        where: { id: "bed-1" },
        data: { status: "occupied" },
      });

      expect(mockTx.ward.update).toHaveBeenCalledWith({
        where: { id: "ward-1" },
        data: { occupiedBeds: { increment: 1 } },
      });

      expect(result.status).toBe("occupied");
    });
  });
});
