/**
 * Unit tests for queue number generation utility
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { generateQueueNumber, calculateQueuePosition, getQueueStatistics } from "./queue-generator";
import { db } from "@/lib/db";

// Mock the database
vi.mock("@/lib/db", () => ({
  db: {
    outpatientVisit: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

describe("Queue Number Generation", () => {
  const tenantId = "test-tenant-123";
  const visitDate = new Date("2024-01-15T10:00:00Z");

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateQueueNumber", () => {
    it("should generate queue number 1 for first emergency visit of the day", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "emergency");

      expect(queueNumber).toBe(1);
    });

    it("should generate queue number 1000 for first new visit of the day", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "new");

      expect(queueNumber).toBe(1000);
    });

    it("should generate queue number 2000 for first follow-up visit of the day", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "follow-up");

      expect(queueNumber).toBe(2000);
    });

    it("should increment queue number for subsequent emergency visits", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue({
        queueNumber: 5,
      } as any);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "emergency");

      expect(queueNumber).toBe(6);
    });

    it("should increment queue number for subsequent new visits", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue({
        queueNumber: 1050,
      } as any);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "new");

      expect(queueNumber).toBe(1051);
    });

    it("should handle case-insensitive visit types", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      const queueNumber1 = await generateQueueNumber(tenantId, visitDate, "EMERGENCY");
      expect(queueNumber1).toBe(1);

      const queueNumber2 = await generateQueueNumber(tenantId, visitDate, "New");
      expect(queueNumber2).toBe(1000);
    });

    it("should throw error when emergency queue range is exhausted", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue({
        queueNumber: 999,
      } as any);

      await expect(
        generateQueueNumber(tenantId, visitDate, "emergency")
      ).rejects.toThrow("Queue number range exhausted");
    });

    it("should default to follow-up priority for unknown visit types", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      const queueNumber = await generateQueueNumber(tenantId, visitDate, "unknown-type");

      expect(queueNumber).toBe(2000);
    });

    it("should query correct date range for queue number generation", async () => {
      vi.mocked(db.outpatientVisit.findFirst).mockResolvedValue(null);

      await generateQueueNumber(tenantId, visitDate, "emergency");

      const call = vi.mocked(db.outpatientVisit.findFirst).mock.calls[0][0];
      expect(call?.where?.visitDate).toBeDefined();
      if (call?.where?.visitDate && typeof call.where.visitDate === 'object' && 'gte' in call.where.visitDate) {
        expect((call.where.visitDate.gte as Date).getHours()).toBe(0);
        expect((call.where.visitDate.gte as Date).getMinutes()).toBe(0);
      }
      if (call?.where?.visitDate && typeof call.where.visitDate === 'object' && 'lte' in call.where.visitDate) {
        expect((call.where.visitDate.lte as Date).getHours()).toBe(23);
        expect((call.where.visitDate.lte as Date).getMinutes()).toBe(59);
      }
    });
  });

  describe("calculateQueuePosition", () => {
    it("should return 0 when no patients are ahead", async () => {
      vi.mocked(db.outpatientVisit.count).mockResolvedValue(0);

      const position = await calculateQueuePosition(tenantId, visitDate, 1);

      expect(position).toBe(0);
    });

    it("should count only waiting and in-consultation patients", async () => {
      vi.mocked(db.outpatientVisit.count).mockResolvedValue(3);

      const position = await calculateQueuePosition(tenantId, visitDate, 10);

      expect(position).toBe(3);
      
      const call = vi.mocked(db.outpatientVisit.count).mock.calls[0][0];
      expect(call?.where?.status).toBeDefined();
      if (call?.where?.status && typeof call.where.status === 'object' && 'in' in call.where.status) {
        expect(call.where.status.in).toEqual(["waiting", "in-consultation"]);
      }
    });

    it("should only count patients with lower queue numbers", async () => {
      vi.mocked(db.outpatientVisit.count).mockResolvedValue(5);

      await calculateQueuePosition(tenantId, visitDate, 100);

      const call = vi.mocked(db.outpatientVisit.count).mock.calls[0][0];
      expect(call?.where?.queueNumber).toBeDefined();
      if (call?.where?.queueNumber && typeof call.where.queueNumber === 'object' && 'lt' in call.where.queueNumber) {
        expect(call.where.queueNumber.lt).toBe(100);
      }
    });
  });

  describe("getQueueStatistics", () => {
    it("should return statistics grouped by visit type", async () => {
      vi.mocked(db.outpatientVisit.findMany).mockResolvedValue([
        { visitType: "emergency", status: "waiting", queueNumber: 1 },
        { visitType: "emergency", status: "in-consultation", queueNumber: 2 },
        { visitType: "new", status: "waiting", queueNumber: 1000 },
        { visitType: "new", status: "completed", queueNumber: 1001 },
        { visitType: "follow-up", status: "waiting", queueNumber: 2000 },
      ] as any);

      const stats = await getQueueStatistics(tenantId, visitDate);

      expect(stats.emergency.total).toBe(2);
      expect(stats.emergency.waiting).toBe(1);
      expect(stats.emergency.inConsultation).toBe(1);
      expect(stats.new.total).toBe(2);
      expect(stats.new.waiting).toBe(1);
      expect(stats.new.completed).toBe(1);
      expect(stats["follow-up"].total).toBe(1);
      expect(stats["follow-up"].waiting).toBe(1);
      expect(stats.total).toBe(5);
    });

    it("should handle empty queue", async () => {
      vi.mocked(db.outpatientVisit.findMany).mockResolvedValue([]);

      const stats = await getQueueStatistics(tenantId, visitDate);

      expect(stats.total).toBe(0);
      expect(stats.emergency.total).toBe(0);
      expect(stats.new.total).toBe(0);
      expect(stats["follow-up"].total).toBe(0);
    });
  });
});
