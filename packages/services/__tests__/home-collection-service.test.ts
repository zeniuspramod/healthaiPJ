import { describe, it, expect, beforeEach, vi } from "vitest";
import { HomeCollectionService } from "../src/diagnostic/home-collection-service";

// Mock the database context
vi.mock("@healthai/database", () => ({
  getDiagnosticTenantContext: vi.fn(),
}));

import { getDiagnosticTenantContext } from "@healthai/database";

describe("HomeCollectionService", () => {
  const mockTenantId = "test-tenant-123";
  const mockDb: any = {
    appointment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    labOrder: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    homeCollectionSlot: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    sampleTracking: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb });
  });

  describe("getAppointments", () => {
    it("should return home collection appointments with patient and slot details", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          appointmentNumber: "APT-001",
          appointmentDate: new Date("2025-01-28"),
          appointmentTime: "09:00-11:00",
          bookingType: "home_collection",
          status: "scheduled",
          patientId: "patient-1",
          collectionAddress: "123 Main St",
          collectionPincode: "110001",
          collectionLandmark: "Near Park",
          patient: {
            id: "patient-1",
            firstName: "John",
            lastName: "Doe",
            phone: "9876543210",
          },
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            timeWindow: "09:00-11:00",
            routeId: null,
            phlebotomistId: null,
            routeStatus: "pending",
          },
        },
      ];

      const mockLabOrders = [
        {
          id: "order-1",
          orderNumber: "ORD-001",
          barcodeNumber: "BC-001",
          status: "pending",
          patientId: "patient-1",
          phlebotomistId: null,
          routeId: null,
          items: [{ name: "Complete Blood Count" }, { name: "Lipid Profile" }],
        },
      ];

      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);

      const result = await HomeCollectionService.getAppointments(
        mockTenantId,
        {},
      );

      expect(result.total).toBe(1);
      expect(result.appointments).toHaveLength(1);
      expect(result.appointments[0]).toMatchObject({
        id: "apt-1",
        appointmentNumber: "APT-001",
        status: "scheduled",
        patient: {
          firstName: "John",
          lastName: "Doe",
          phone: "9876543210",
        },
        collectionAddress: "123 Main St",
        collectionPincode: "110001",
      });
      expect(result.appointments[0].labOrder).toBeDefined();
      expect(result.appointments[0].labOrder?.items).toHaveLength(2);
    });

    it("should filter appointments by date", async () => {
      const testDate = new Date("2025-01-28");
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        date: testDate,
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tenantId: mockTenantId,
            bookingType: "home_collection",
            appointmentDate: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        }),
      );
    });

    it("should filter appointments by date range", async () => {
      const startDate = new Date("2025-01-28");
      const endDate = new Date("2025-01-30");
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        dateRange: { start: startDate, end: endDate },
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            appointmentDate: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        }),
      );
    });

    it("should filter appointments by area code", async () => {
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        areaCode: "110001",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            collectionPincode: "110001",
          }),
        }),
      );
    });

    it("should filter appointments by status", async () => {
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        status: "scheduled",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: "scheduled",
          }),
        }),
      );
    });

    it("should filter appointments by phlebotomist", async () => {
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        phlebotomistId: "phleb-1",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            homeCollectionSlot: expect.objectContaining({
              phlebotomistId: "phleb-1",
            }),
          }),
        }),
      );
    });

    it("should filter appointments by route", async () => {
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        routeId: "route-1",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            homeCollectionSlot: expect.objectContaining({
              routeId: "route-1",
            }),
          }),
        }),
      );
    });

    it("should support pagination", async () => {
      mockDb.appointment.count.mockResolvedValue(100);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        page: 2,
        pageSize: 20,
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20,
          take: 20,
        }),
      );
    });

    it("should handle appointments without lab orders", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          appointmentNumber: "APT-001",
          appointmentDate: new Date("2025-01-28"),
          appointmentTime: "09:00-11:00",
          bookingType: "home_collection",
          status: "scheduled",
          patientId: "patient-1",
          collectionAddress: "123 Main St",
          collectionPincode: "110001",
          collectionLandmark: null,
          patient: {
            id: "patient-1",
            firstName: "John",
            lastName: "Doe",
            phone: "9876543210",
          },
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            timeWindow: "09:00-11:00",
            routeId: null,
            phlebotomistId: null,
            routeStatus: "pending",
          },
        },
      ];

      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getAppointments(
        mockTenantId,
        {},
      );

      expect(result.appointments[0].labOrder).toBeUndefined();
    });

    it("should search appointments by patient name", async () => {
      mockDb.appointment.count.mockResolvedValue(0);
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.getAppointments(mockTenantId, {
        patientSearch: "John",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({
                patient: expect.objectContaining({
                  firstName: expect.objectContaining({
                    contains: "john",
                    mode: "insensitive",
                  }),
                }),
              }),
            ]),
          }),
        }),
      );
    });
  });

  describe("assignPhlebotomist", () => {
    const mockPhlebotomist = {
      id: "phleb-1",
      tenantId: mockTenantId,
      role: "phlebotomist",
      isActive: true,
      firstName: "Jane",
      lastName: "Smith",
    };

    const mockAppointments = [
      {
        id: "apt-1",
        tenantId: mockTenantId,
        bookingType: "home_collection",
        patientId: "patient-1",
        homeCollectionSlotId: "slot-1",
        homeCollectionSlot: {
          id: "slot-1",
          phlebotomistId: null,
        },
      },
      {
        id: "apt-2",
        tenantId: mockTenantId,
        bookingType: "home_collection",
        patientId: "patient-2",
        homeCollectionSlotId: "slot-1",
        homeCollectionSlot: {
          id: "slot-1",
          phlebotomistId: null,
        },
      },
    ];

    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should assign phlebotomist to appointments successfully", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      const result = await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(result.updatedCount).toBe(2);
      expect(mockDb.user.findFirst).toHaveBeenCalledWith({
        where: {
          id: "phleb-1",
          tenantId: mockTenantId,
          role: "phlebotomist",
          isActive: true,
        },
      });
      expect(mockDb.$transaction).toHaveBeenCalled();
    });

    it("should update home collection slots with phlebotomist ID", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1"] },
          tenantId: mockTenantId,
        },
        data: {
          phlebotomistId: "phleb-1",
        },
      });
    });

    it("should update lab orders with phlebotomist ID", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          patientId: { in: ["patient-1", "patient-2"] },
          sourceType: "home_collection",
        },
        data: {
          phlebotomistId: "phleb-1",
        },
      });
    });

    it("should throw error if no appointments provided", async () => {
      await expect(
        HomeCollectionService.assignPhlebotomist(mockTenantId, [], "phleb-1"),
      ).rejects.toThrow("No appointments provided for assignment");
    });

    it("should throw error if phlebotomist ID not provided", async () => {
      await expect(
        HomeCollectionService.assignPhlebotomist(mockTenantId, ["apt-1"], ""),
      ).rejects.toThrow("Phlebotomist ID is required");
    });

    it("should throw error if phlebotomist not found", async () => {
      mockDb.user.findFirst.mockResolvedValue(null);

      await expect(
        HomeCollectionService.assignPhlebotomist(
          mockTenantId,
          ["apt-1"],
          "invalid-id",
        ),
      ).rejects.toThrow("Phlebotomist not found or inactive");
    });

    it("should throw error if phlebotomist is inactive", async () => {
      mockDb.user.findFirst.mockResolvedValue(null);

      await expect(
        HomeCollectionService.assignPhlebotomist(
          mockTenantId,
          ["apt-1"],
          "phleb-1",
        ),
      ).rejects.toThrow("Phlebotomist not found or inactive");
    });

    it("should throw error if no valid appointments found", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([]);

      await expect(
        HomeCollectionService.assignPhlebotomist(
          mockTenantId,
          ["invalid-id"],
          "phleb-1",
        ),
      ).rejects.toThrow("No valid home collection appointments found");
    });

    it("should throw error if not all appointments found", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([mockAppointments[0]]);

      await expect(
        HomeCollectionService.assignPhlebotomist(
          mockTenantId,
          ["apt-1", "apt-2", "apt-3"],
          "phleb-1",
        ),
      ).rejects.toThrow("Only 1 of 3 appointments found");
    });

    it("should handle reassignment to different phlebotomist", async () => {
      const appointmentsWithExistingPhlebotomist = [
        {
          ...mockAppointments[0],
          homeCollectionSlot: {
            id: "slot-1",
            phlebotomistId: "old-phleb-1",
          },
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(
        appointmentsWithExistingPhlebotomist,
      );
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      const result = await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1"],
        "phleb-1",
      );

      expect(result.updatedCount).toBe(1);
      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1"] },
          tenantId: mockTenantId,
        },
        data: {
          phlebotomistId: "phleb-1",
        },
      });
    });

    it("should handle appointments with multiple different slots", async () => {
      const appointmentsWithDifferentSlots = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          patientId: "patient-1",
          homeCollectionSlotId: "slot-1",
          homeCollectionSlot: { id: "slot-1", phlebotomistId: null },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          patientId: "patient-2",
          homeCollectionSlotId: "slot-2",
          homeCollectionSlot: { id: "slot-2", phlebotomistId: null },
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(
        appointmentsWithDifferentSlots,
      );
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 2 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1", "slot-2"] },
          tenantId: mockTenantId,
        },
        data: {
          phlebotomistId: "phleb-1",
        },
      });
    });

    it("should handle appointments without slots gracefully", async () => {
      const appointmentsWithoutSlots = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          patientId: "patient-1",
          homeCollectionSlotId: null,
          homeCollectionSlot: null,
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(appointmentsWithoutSlots);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 0 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      const result = await HomeCollectionService.assignPhlebotomist(
        mockTenantId,
        ["apt-1"],
        "phleb-1",
      );

      expect(result.updatedCount).toBe(1);
      // Should still update lab orders even if no slots
      expect(mockDb.labOrder.updateMany).toHaveBeenCalled();
    });
  });

  describe("createRoute", () => {
    const mockPhlebotomist = {
      id: "phleb-1",
      tenantId: mockTenantId,
      role: "phlebotomist",
      isActive: true,
      firstName: "Jane",
      lastName: "Smith",
    };

    const mockAppointments = [
      {
        id: "apt-1",
        tenantId: mockTenantId,
        bookingType: "home_collection",
        patientId: "patient-1",
        appointmentDate: new Date("2025-01-28T09:00:00"),
        homeCollectionSlotId: "slot-1",
        homeCollectionSlot: {
          id: "slot-1",
          areaCode: "110001",
          areaName: "Sector 62",
          timeWindow: "09:00-11:00",
          routeId: null,
          phlebotomistId: null,
          routeStatus: "pending",
        },
        patient: {
          id: "patient-1",
          firstName: "John",
          lastName: "Doe",
          phone: "9876543210",
        },
      },
      {
        id: "apt-2",
        tenantId: mockTenantId,
        bookingType: "home_collection",
        patientId: "patient-2",
        appointmentDate: new Date("2025-01-28T09:00:00"),
        homeCollectionSlotId: "slot-1",
        homeCollectionSlot: {
          id: "slot-1",
          areaCode: "110001",
          areaName: "Sector 62",
          timeWindow: "09:00-11:00",
          routeId: null,
          phlebotomistId: null,
          routeStatus: "pending",
        },
        patient: {
          id: "patient-2",
          firstName: "Jane",
          lastName: "Smith",
          phone: "9876543211",
        },
      },
    ];

    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should create route successfully with valid appointments", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(2);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(result.routeId).toBeDefined();
      expect(result.routeId).toMatch(/^ROUTE-\d+-[A-Z0-9]+$/);
      expect(result.appointments).toHaveLength(2);
      expect(mockDb.$transaction).toHaveBeenCalled();
    });

    it("should update home collection slots with routeId and status", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(2);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1"] },
          tenantId: mockTenantId,
        },
        data: expect.objectContaining({
          routeId: expect.stringMatching(/^ROUTE-\d+-[A-Z0-9]+$/),
          routeStatus: "planned",
          estimatedStartTime: expect.any(Date),
          estimatedEndTime: expect.any(Date),
        }),
      });
    });

    it("should update lab orders with routeId", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(2);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          patientId: { in: ["patient-1", "patient-2"] },
          sourceType: "home_collection",
        },
        data: {
          routeId: expect.stringMatching(/^ROUTE-\d+-[A-Z0-9]+$/),
        },
      });
    });

    it("should calculate estimated start and end times correctly", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(2);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      const updateCall = mockDb.homeCollectionSlot.updateMany.mock.calls[0][0];
      const startTime = updateCall.data.estimatedStartTime;
      const endTime = updateCall.data.estimatedEndTime;

      // Start time should be 09:00
      expect(startTime.getHours()).toBe(9);
      expect(startTime.getMinutes()).toBe(0);

      // End time should be start + (2 appointments * 30 min) + (1 travel * 15 min) = 75 minutes
      const expectedEndTime = new Date(startTime);
      expectedEndTime.setMinutes(expectedEndTime.getMinutes() + 75);
      expect(endTime.getTime()).toBe(expectedEndTime.getTime());
    });

    it("should throw error if no appointments provided", async () => {
      await expect(
        HomeCollectionService.createRoute(mockTenantId, [], "phleb-1"),
      ).rejects.toThrow("No appointments provided for route creation");
    });

    it("should throw error if phlebotomist ID not provided", async () => {
      await expect(
        HomeCollectionService.createRoute(mockTenantId, ["apt-1"], ""),
      ).rejects.toThrow("Phlebotomist ID is required");
    });

    it("should throw error if phlebotomist not found", async () => {
      mockDb.user.findFirst.mockResolvedValue(null);

      await expect(
        HomeCollectionService.createRoute(
          mockTenantId,
          ["apt-1"],
          "invalid-id",
        ),
      ).rejects.toThrow("Phlebotomist not found or inactive");
    });

    it("should throw error if no valid appointments found", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([]);

      await expect(
        HomeCollectionService.createRoute(
          mockTenantId,
          ["invalid-id"],
          "phleb-1",
        ),
      ).rejects.toThrow("No valid home collection appointments found");
    });

    it("should throw error if not all appointments found", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([mockAppointments[0]]);

      await expect(
        HomeCollectionService.createRoute(
          mockTenantId,
          ["apt-1", "apt-2", "apt-3"],
          "phleb-1",
        ),
      ).rejects.toThrow("Only 1 of 3 appointments found");
    });

    it("should throw error if appointments without slots", async () => {
      const appointmentsWithoutSlots = [
        {
          ...mockAppointments[0],
          homeCollectionSlot: null,
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(appointmentsWithoutSlots);

      await expect(
        HomeCollectionService.createRoute(mockTenantId, ["apt-1"], "phleb-1"),
      ).rejects.toThrow("All appointments must have home collection slots");
    });

    it("should throw error if appointments have different area codes", async () => {
      const appointmentsWithDifferentAreas = [
        mockAppointments[0],
        {
          ...mockAppointments[1],
          homeCollectionSlot: {
            ...mockAppointments[1].homeCollectionSlot!,
            areaCode: "110002",
          },
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(
        appointmentsWithDifferentAreas,
      );

      await expect(
        HomeCollectionService.createRoute(
          mockTenantId,
          ["apt-1", "apt-2"],
          "phleb-1",
        ),
      ).rejects.toThrow("All appointments must share the same area code");
    });

    it("should throw error if appointments have different time windows", async () => {
      const appointmentsWithDifferentTimeWindows = [
        mockAppointments[0],
        {
          ...mockAppointments[1],
          homeCollectionSlot: {
            ...mockAppointments[1].homeCollectionSlot!,
            timeWindow: "11:00-13:00",
          },
        },
      ];

      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue(
        appointmentsWithDifferentTimeWindows,
      );

      await expect(
        HomeCollectionService.createRoute(
          mockTenantId,
          ["apt-1", "apt-2"],
          "phleb-1",
        ),
      ).rejects.toThrow("All appointments must share the same area code");
    });

    it("should handle single appointment route", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce([mockAppointments[0]]);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValueOnce([mockAppointments[0]]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1"],
        "phleb-1",
      );

      expect(result.routeId).toBeDefined();
      expect(result.appointments).toHaveLength(1);

      // For single appointment: 30 minutes (no travel time)
      const updateCall = mockDb.homeCollectionSlot.updateMany.mock.calls[0][0];
      const startTime = updateCall.data.estimatedStartTime;
      const endTime = updateCall.data.estimatedEndTime;
      const duration = (endTime.getTime() - startTime.getTime()) / (1000 * 60);
      expect(duration).toBe(30);
    });

    it("should handle multiple appointments with same slot", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(2);
      mockDb.appointment.findMany.mockResolvedValueOnce(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1", "apt-2"],
        "phleb-1",
      );

      // Should update only one slot since both appointments share the same slot
      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["slot-1"] },
          tenantId: mockTenantId,
        },
        data: expect.any(Object),
      });
    });

    it("should generate unique route IDs", async () => {
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([mockAppointments[0]]);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([mockAppointments[0]]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result1 = await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1"],
        "phleb-1",
      );

      // Reset mocks for second call
      vi.clearAllMocks();
      mockDb.user.findFirst.mockResolvedValue(mockPhlebotomist);
      mockDb.appointment.findMany.mockResolvedValue([mockAppointments[0]]);
      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
      (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb });

      const result2 = await HomeCollectionService.createRoute(
        mockTenantId,
        ["apt-1"],
        "phleb-1",
      );

      expect(result1.routeId).not.toBe(result2.routeId);
    });
  });

  describe("updateCollectionStatus", () => {
    const mockAppointment = {
      id: "apt-1",
      tenantId: mockTenantId,
      bookingType: "home_collection",
      patientId: "patient-1",
      status: "scheduled",
      appointmentDate: new Date("2025-01-28"),
      appointmentTime: "09:00-11:00",
      homeCollectionSlotId: "slot-1",
      homeCollectionSlot: {
        id: "slot-1",
        areaCode: "110001",
        areaName: "Sector 62",
        timeWindow: "09:00-11:00",
        routeId: "route-1",
        phlebotomistId: "phleb-1",
        routeStatus: "in_progress",
      },
      patient: {
        id: "patient-1",
        firstName: "John",
        lastName: "Doe",
        phone: "9876543210",
      },
    };

    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should update status from scheduled to en_route", async () => {
      mockDb.appointment.findFirst.mockResolvedValue(mockAppointment);
      mockDb.appointment.update.mockResolvedValue({
        ...mockAppointment,
        status: "en_route",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...mockAppointment, status: "en_route" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "en_route",
      );

      expect(result.status).toBe("en_route");
      expect(mockDb.appointment.update).toHaveBeenCalledWith({
        where: { id: "apt-1" },
        data: { status: "en_route" },
      });
    });

    it("should update status from en_route to collected with barcode", async () => {
      const appointmentEnRoute = { ...mockAppointment, status: "en_route" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentEnRoute);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentEnRoute,
        status: "collected",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...appointmentEnRoute, status: "collected" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const collectedAt = new Date();
      const result = await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "collected",
        {
          barcodeNumber: "BC-12345",
          collectedAt,
        },
      );

      expect(result.status).toBe("collected");
      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          patientId: "patient-1",
          sourceType: "home_collection",
        },
        data: {
          barcodeNumber: "BC-12345",
          sampleCollectedAt: collectedAt,
          status: "collected",
        },
      });
    });

    it("should require barcode when marking as collected", async () => {
      const appointmentEnRoute = { ...mockAppointment, status: "en_route" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentEnRoute);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "apt-1",
          "collected",
        ),
      ).rejects.toThrow(
        "Barcode number is required when marking appointment as collected",
      );
    });

    it("should update status from collected to completed", async () => {
      const appointmentCollected = { ...mockAppointment, status: "collected" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentCollected);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentCollected,
        status: "completed",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...appointmentCollected, status: "completed" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "completed",
      );

      expect(result.status).toBe("completed");
      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          patientId: "patient-1",
          sourceType: "home_collection",
        },
        data: {
          status: "completed",
        },
      });
    });

    it("should allow cancellation from any state", async () => {
      mockDb.appointment.findFirst.mockResolvedValue(mockAppointment);
      mockDb.appointment.update.mockResolvedValue({
        ...mockAppointment,
        status: "cancelled",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...mockAppointment, status: "cancelled" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "cancelled",
        {
          cancellationReason: "Patient not available",
        },
      );

      expect(result.status).toBe("cancelled");
      expect(mockDb.appointment.update).toHaveBeenCalledWith({
        where: { id: "apt-1" },
        data: {
          status: "cancelled",
          cancellationReason: "Patient not available",
        },
      });
    });

    it("should require cancellation reason when marking as cancelled", async () => {
      mockDb.appointment.findFirst.mockResolvedValue(mockAppointment);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "apt-1",
          "cancelled",
        ),
      ).rejects.toThrow(
        "Cancellation reason is required when marking appointment as cancelled",
      );
    });

    it("should reject invalid state transitions", async () => {
      const appointmentCompleted = { ...mockAppointment, status: "completed" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentCompleted);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "apt-1",
          "scheduled",
        ),
      ).rejects.toThrow("Invalid state transition from completed to scheduled");
    });

    it("should reject transition from completed to en_route", async () => {
      const appointmentCompleted = { ...mockAppointment, status: "completed" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentCompleted);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "apt-1",
          "en_route",
        ),
      ).rejects.toThrow("Invalid state transition from completed to en_route");
    });

    it("should reject invalid status values", async () => {
      mockDb.appointment.findFirst.mockResolvedValue(mockAppointment);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "apt-1",
          "invalid_status",
        ),
      ).rejects.toThrow("Invalid status: invalid_status");
    });

    it("should throw error if appointment not found", async () => {
      mockDb.appointment.findFirst.mockResolvedValue(null);

      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "invalid-id",
          "en_route",
        ),
      ).rejects.toThrow("Home collection appointment not found");
    });

    it("should throw error if appointment ID not provided", async () => {
      await expect(
        HomeCollectionService.updateCollectionStatus(
          mockTenantId,
          "",
          "en_route",
        ),
      ).rejects.toThrow("Appointment ID is required");
    });

    it("should throw error if status not provided", async () => {
      await expect(
        HomeCollectionService.updateCollectionStatus(mockTenantId, "apt-1", ""),
      ).rejects.toThrow("Status is required");
    });

    it("should auto-complete route when all appointments are terminal", async () => {
      const appointmentEnRoute = { ...mockAppointment, status: "en_route" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentEnRoute);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentEnRoute,
        status: "collected",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock route appointments - all terminal
      mockDb.appointment.findMany.mockResolvedValueOnce([
        { ...appointmentEnRoute, id: "apt-1", status: "collected" },
        { ...appointmentEnRoute, id: "apt-2", status: "collected" },
      ]);

      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValueOnce([
        { ...appointmentEnRoute, status: "collected" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "collected",
        {
          barcodeNumber: "BC-12345",
        },
      );

      expect(mockDb.homeCollectionSlot.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          routeId: "route-1",
        },
        data: {
          routeStatus: "completed",
        },
      });
    });

    it("should not auto-complete route when some appointments are not terminal", async () => {
      const appointmentEnRoute = { ...mockAppointment, status: "en_route" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentEnRoute);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentEnRoute,
        status: "collected",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock route appointments - not all terminal
      mockDb.appointment.findMany.mockResolvedValueOnce([
        { ...appointmentEnRoute, id: "apt-1", status: "collected" },
        { ...appointmentEnRoute, id: "apt-2", status: "en_route" },
      ]);

      mockDb.homeCollectionSlot.updateMany.mockResolvedValue({ count: 0 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValueOnce([
        { ...appointmentEnRoute, status: "collected" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "collected",
        {
          barcodeNumber: "BC-12345",
        },
      );

      // Should not update route status
      expect(mockDb.homeCollectionSlot.updateMany).not.toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            routeStatus: "completed",
          }),
        }),
      );
    });

    it("should handle appointments without routes", async () => {
      const appointmentWithoutRoute = {
        ...mockAppointment,
        homeCollectionSlot: {
          ...mockAppointment.homeCollectionSlot,
          routeId: null,
        },
      };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentWithoutRoute);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentWithoutRoute,
        status: "en_route",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...appointmentWithoutRoute, status: "en_route" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "en_route",
      );

      expect(result.status).toBe("en_route");
      // Should not attempt to check route completion
      expect(mockDb.appointment.findMany).toHaveBeenCalledTimes(1); // Only for getAppointments
    });

    it("should use current timestamp if collectedAt not provided", async () => {
      const appointmentEnRoute = { ...mockAppointment, status: "en_route" };
      mockDb.appointment.findFirst.mockResolvedValue(appointmentEnRoute);
      mockDb.appointment.update.mockResolvedValue({
        ...appointmentEnRoute,
        status: "collected",
      });
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      // Mock getAppointments call
      mockDb.appointment.count.mockResolvedValue(1);
      mockDb.appointment.findMany.mockResolvedValue([
        { ...appointmentEnRoute, status: "collected" },
      ]);
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await HomeCollectionService.updateCollectionStatus(
        mockTenantId,
        "apt-1",
        "collected",
        {
          barcodeNumber: "BC-12345",
        },
      );

      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          patientId: "patient-1",
          sourceType: "home_collection",
        },
        data: expect.objectContaining({
          barcodeNumber: "BC-12345",
          sampleCollectedAt: expect.any(Date),
          status: "collected",
        }),
      });
    });
  });

  describe("submitSamples", () => {
    const mockLabOrders = [
      {
        id: "order-1",
        tenantId: mockTenantId,
        orderNumber: "ORD-001",
        barcodeNumber: "BC-001",
        sourceType: "home_collection",
        status: "pending",
        patientId: "patient-1",
        patient: {
          firstName: "John",
          lastName: "Doe",
        },
        items: [{ name: "Complete Blood Count" }, { name: "Lipid Profile" }],
      },
      {
        id: "order-2",
        tenantId: mockTenantId,
        orderNumber: "ORD-002",
        barcodeNumber: "BC-002",
        sourceType: "home_collection",
        status: "pending",
        patientId: "patient-2",
        patient: {
          firstName: "Jane",
          lastName: "Smith",
        },
        items: [{ name: "Thyroid Profile" }],
      },
    ];

    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should submit samples successfully with valid lab orders", async () => {
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      const result = await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
        "order-2",
      ]);

      expect(result.submissionId).toBeDefined();
      expect(result.submissionId).toMatch(/^SUB-\d+-[A-Z0-9]+$/);
      expect(result.count).toBe(2);
      expect(result.samples).toHaveLength(2);
      expect(result.samples[0]).toMatchObject({
        orderNumber: "ORD-001",
        barcodeNumber: "BC-001",
        patientName: "John Doe",
        tests: ["Complete Blood Count", "Lipid Profile"],
      });
      expect(result.samples[1]).toMatchObject({
        orderNumber: "ORD-002",
        barcodeNumber: "BC-002",
        patientName: "Jane Smith",
        tests: ["Thyroid Profile"],
      });
    });

    it("should update lab orders to collected status with timestamp", async () => {
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
        "order-2",
      ]);

      expect(mockDb.$transaction).toHaveBeenCalled();
      expect(mockDb.labOrder.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["order-1", "order-2"] },
          tenantId: mockTenantId,
        },
        data: {
          status: "collected",
          queueJoinedAt: expect.any(Date),
        },
      });
    });

    it("should throw error if no lab orders provided", async () => {
      await expect(
        HomeCollectionService.submitSamples(mockTenantId, []),
      ).rejects.toThrow("No lab orders provided for submission");
    });

    it("should throw error if no valid lab orders found", async () => {
      mockDb.labOrder.findMany.mockResolvedValue([]);

      await expect(
        HomeCollectionService.submitSamples(mockTenantId, ["invalid-id"]),
      ).rejects.toThrow("No valid home collection lab orders found");
    });

    it("should throw error if not all lab orders found", async () => {
      mockDb.labOrder.findMany.mockResolvedValue([mockLabOrders[0]]);

      await expect(
        HomeCollectionService.submitSamples(mockTenantId, [
          "order-1",
          "order-2",
          "order-3",
        ]),
      ).rejects.toThrow("Only 1 of 3 lab orders found");
    });

    it("should throw error if lab orders missing barcodes", async () => {
      const ordersWithoutBarcodes = [
        {
          ...mockLabOrders[0],
          barcodeNumber: null,
        },
        mockLabOrders[1],
      ];

      mockDb.labOrder.findMany.mockResolvedValue(ordersWithoutBarcodes);

      await expect(
        HomeCollectionService.submitSamples(mockTenantId, [
          "order-1",
          "order-2",
        ]),
      ).rejects.toThrow("Cannot submit samples without barcodes");
    });

    it("should only fetch home collection lab orders", async () => {
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
        "order-2",
      ]);

      expect(mockDb.labOrder.findMany).toHaveBeenCalledWith({
        where: {
          id: { in: ["order-1", "order-2"] },
          tenantId: mockTenantId,
          sourceType: "home_collection",
        },
        include: expect.objectContaining({
          patient: expect.any(Object),
          items: expect.any(Object),
        }),
      });
    });

    it("should handle single lab order submission", async () => {
      mockDb.labOrder.findMany.mockResolvedValue([mockLabOrders[0]]);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      const result = await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
      ]);

      expect(result.count).toBe(1);
      expect(result.samples).toHaveLength(1);
      expect(result.samples[0].orderNumber).toBe("ORD-001");
    });

    it("should include all test names in sample details", async () => {
      const orderWithManyTests = {
        ...mockLabOrders[0],
        items: [
          { name: "Complete Blood Count" },
          { name: "Lipid Profile" },
          { name: "Liver Function Test" },
          { name: "Kidney Function Test" },
        ],
      };

      mockDb.labOrder.findMany.mockResolvedValue([orderWithManyTests]);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      const result = await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
      ]);

      expect(result.samples[0].tests).toHaveLength(4);
      expect(result.samples[0].tests).toEqual([
        "Complete Blood Count",
        "Lipid Profile",
        "Liver Function Test",
        "Kidney Function Test",
      ]);
    });

    it("should generate unique submission IDs for different submissions", async () => {
      mockDb.labOrder.findMany.mockResolvedValue([mockLabOrders[0]]);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 1 });

      const result1 = await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
      ]);

      mockDb.labOrder.findMany.mockResolvedValue([mockLabOrders[1]]);

      const result2 = await HomeCollectionService.submitSamples(mockTenantId, [
        "order-2",
      ]);

      expect(result1.submissionId).not.toBe(result2.submissionId);
    });

    it("should use transaction for atomicity", async () => {
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.labOrder.updateMany.mockResolvedValue({ count: 2 });

      await HomeCollectionService.submitSamples(mockTenantId, [
        "order-1",
        "order-2",
      ]);

      expect(mockDb.$transaction).toHaveBeenCalledWith(expect.any(Function));
    });
  });

  describe("receiveSample", () => {
    const mockLabOrder = {
      id: "order-1",
      tenantId: mockTenantId,
      orderNumber: "ORD-001",
      barcodeNumber: "BC-001",
      sourceType: "home_collection",
      status: "collected",
      sampleCollectedAt: new Date("2025-01-28T10:00:00"),
      sampleReceivedAt: null,
      phlebotomistId: "phleb-1",
      patient: {
        firstName: "John",
        lastName: "Doe",
      },
      items: [{ name: "Complete Blood Count" }, { name: "Lipid Profile" }],
    };

    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should receive sample successfully with valid barcode", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({
        id: "sample-1",
        barcodeNumber: "BC-001",
        status: "received",
      });

      const result = await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(result).toMatchObject({
        id: "order-1",
        barcodeNumber: "BC-001",
        orderNumber: "ORD-001",
        patientName: "John Doe",
        tests: ["Complete Blood Count", "Lipid Profile"],
        status: "received",
      });
      expect(result.receivedAt).toBeInstanceOf(Date);
    });

    it("should update lab order status to processing", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.labOrder.update).toHaveBeenCalledWith({
        where: { id: "order-1" },
        data: {
          status: "processing",
          sampleReceivedAt: expect.any(Date),
        },
      });
    });

    it("should create new SampleTracking record if not exists", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.sampleTracking.create).toHaveBeenCalledWith({
        data: {
          tenantId: mockTenantId,
          orderId: "order-1",
          barcodeNumber: "BC-001",
          sampleType: "blood",
          collectedAt: mockLabOrder.sampleCollectedAt,
          collectedBy: "phleb-1",
          receivedAt: expect.any(Date),
          receivedBy: "lab-staff-1",
          status: "received",
        },
      });
    });

    it("should update existing SampleTracking record if exists", async () => {
      const existingSampleTracking = {
        id: "sample-1",
        barcodeNumber: "BC-001",
        status: "collected",
        collectedAt: mockLabOrder.sampleCollectedAt,
        collectedBy: "phleb-1",
      };

      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(
        existingSampleTracking,
      );
      mockDb.sampleTracking.update.mockResolvedValue({
        ...existingSampleTracking,
        status: "received",
      });

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.sampleTracking.update).toHaveBeenCalledWith({
        where: { barcodeNumber: "BC-001" },
        data: {
          receivedAt: expect.any(Date),
          receivedBy: "lab-staff-1",
          status: "received",
        },
      });
      expect(mockDb.sampleTracking.create).not.toHaveBeenCalled();
    });

    it("should throw error if barcode not provided", async () => {
      await expect(
        HomeCollectionService.receiveSample(mockTenantId, "", "lab-staff-1"),
      ).rejects.toThrow("Barcode number is required");
    });

    it("should throw error if receivedBy not provided", async () => {
      await expect(
        HomeCollectionService.receiveSample(mockTenantId, "BC-001", ""),
      ).rejects.toThrow("Received by user ID is required");
    });

    it("should throw error if barcode not found", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(null);

      await expect(
        HomeCollectionService.receiveSample(
          mockTenantId,
          "INVALID-BC",
          "lab-staff-1",
        ),
      ).rejects.toThrow("Sample with barcode INVALID-BC not found");
    });

    it("should throw error if sample not submitted yet", async () => {
      const unsubmittedLabOrder = {
        ...mockLabOrder,
        status: "pending",
      };

      mockDb.labOrder.findFirst.mockResolvedValue(unsubmittedLabOrder);

      await expect(
        HomeCollectionService.receiveSample(
          mockTenantId,
          "BC-001",
          "lab-staff-1",
        ),
      ).rejects.toThrow(
        "Sample with barcode BC-001 has not been submitted yet",
      );
    });

    it("should throw error if sample already received (idempotence)", async () => {
      const receivedLabOrder = {
        ...mockLabOrder,
        sampleReceivedAt: new Date("2025-01-28T11:00:00"),
      };

      mockDb.labOrder.findFirst.mockResolvedValue(receivedLabOrder);

      await expect(
        HomeCollectionService.receiveSample(
          mockTenantId,
          "BC-001",
          "lab-staff-1",
        ),
      ).rejects.toThrow("Sample with barcode BC-001 has already been received");
    });

    it("should use transaction for atomicity", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.$transaction).toHaveBeenCalledWith(expect.any(Function));
    });

    it("should handle samples with multiple tests", async () => {
      const orderWithManyTests = {
        ...mockLabOrder,
        items: [
          { name: "Complete Blood Count" },
          { name: "Lipid Profile" },
          { name: "Liver Function Test" },
          { name: "Kidney Function Test" },
        ],
      };

      mockDb.labOrder.findFirst.mockResolvedValue(orderWithManyTests);
      mockDb.labOrder.update.mockResolvedValue({
        ...orderWithManyTests,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      const result = await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(result.tests).toHaveLength(4);
      expect(result.tests).toEqual([
        "Complete Blood Count",
        "Lipid Profile",
        "Liver Function Test",
        "Kidney Function Test",
      ]);
    });

    it("should only receive home collection samples", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.labOrder.findFirst).toHaveBeenCalledWith({
        where: {
          tenantId: mockTenantId,
          barcodeNumber: "BC-001",
          sourceType: "home_collection",
        },
        include: expect.any(Object),
      });
    });

    it("should record reception timestamp", async () => {
      const beforeTime = new Date();

      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      const result = await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      const afterTime = new Date();

      expect(result.receivedAt.getTime()).toBeGreaterThanOrEqual(
        beforeTime.getTime(),
      );
      expect(result.receivedAt.getTime()).toBeLessThanOrEqual(
        afterTime.getTime(),
      );
    });

    it("should preserve collected information when creating SampleTracking", async () => {
      mockDb.labOrder.findFirst.mockResolvedValue(mockLabOrder);
      mockDb.labOrder.update.mockResolvedValue({
        ...mockLabOrder,
        status: "processing",
      });
      mockDb.sampleTracking.findUnique.mockResolvedValue(null);
      mockDb.sampleTracking.create.mockResolvedValue({});

      await HomeCollectionService.receiveSample(
        mockTenantId,
        "BC-001",
        "lab-staff-1",
      );

      expect(mockDb.sampleTracking.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          collectedAt: mockLabOrder.sampleCollectedAt,
          collectedBy: mockLabOrder.phlebotomistId,
        }),
      });
    });
  });

  describe("getMetrics", () => {
    beforeEach(() => {
      mockDb.$transaction = vi.fn((callback) => callback(mockDb));
    });

    it("should calculate basic metrics correctly", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "completed",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-3",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "cancelled",
          patientId: "patient-3",
          homeCollectionSlot: {
            id: "slot-3",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
      ];

      const mockLabOrders = [
        {
          id: "order-1",
          patientId: "patient-1",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T11:00:00"),
          status: "collected",
          sourceType: "home_collection",
        },
        {
          id: "order-2",
          patientId: "patient-2",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:30:00"),
          sampleReceivedAt: new Date("2025-01-28T11:30:00"),
          status: "completed",
          sourceType: "home_collection",
        },
      ];

      const mockPhlebotomists = [
        {
          id: "phleb-1",
          firstName: "Jane",
          lastName: "Smith",
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.user.findMany.mockResolvedValue(mockPhlebotomists);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.totalCollections).toBe(3);
      expect(result.completedCollections).toBe(2);
      expect(result.cancelledCollections).toBe(1);
      expect(result.cancellationRate).toBe(33.33);
    });

    it("should calculate status breakdown correctly", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "scheduled",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: null,
            phlebotomistId: null,
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "en_route",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-3",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-3",
          homeCollectionSlot: {
            id: "slot-3",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.statusBreakdown).toEqual({
        scheduled: 1,
        en_route: 1,
        collected: 1,
        completed: 0,
        cancelled: 0,
      });
    });

    it("should calculate average collections per route", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-3",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-3",
          homeCollectionSlot: {
            id: "slot-3",
            areaCode: "110002",
            areaName: "Sector 63",
            routeId: "route-2",
            phlebotomistId: "phleb-2",
          },
        },
        {
          id: "apt-4",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-4",
          homeCollectionSlot: {
            id: "slot-4",
            areaCode: "110002",
            areaName: "Sector 63",
            routeId: "route-2",
            phlebotomistId: "phleb-2",
          },
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      // 4 appointments / 2 routes = 2 average
      expect(result.averageCollectionsPerRoute).toBe(2);
    });

    it("should calculate average time per collection", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
      ];

      const mockLabOrders = [
        {
          id: "order-1",
          patientId: "patient-1",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T11:00:00"), // 60 minutes
          status: "collected",
          sourceType: "home_collection",
        },
        {
          id: "order-2",
          patientId: "patient-2",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T11:30:00"), // 90 minutes
          status: "collected",
          sourceType: "home_collection",
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.user.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      // (60 + 90) / 2 = 75 minutes average
      expect(result.averageTimePerCollection).toBe(75);
    });

    it("should calculate phlebotomist performance", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-3",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-3",
          homeCollectionSlot: {
            id: "slot-3",
            areaCode: "110002",
            areaName: "Sector 63",
            routeId: "route-2",
            phlebotomistId: "phleb-2",
          },
        },
      ];

      const mockLabOrders = [
        {
          id: "order-1",
          patientId: "patient-1",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T11:00:00"),
          status: "collected",
          sourceType: "home_collection",
        },
        {
          id: "order-2",
          patientId: "patient-2",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T11:30:00"),
          status: "collected",
          sourceType: "home_collection",
        },
        {
          id: "order-3",
          patientId: "patient-3",
          phlebotomistId: "phleb-2",
          sampleCollectedAt: new Date("2025-01-28T10:00:00"),
          sampleReceivedAt: new Date("2025-01-28T10:45:00"),
          status: "collected",
          sourceType: "home_collection",
        },
      ];

      const mockPhlebotomists = [
        {
          id: "phleb-1",
          firstName: "Jane",
          lastName: "Smith",
        },
        {
          id: "phleb-2",
          firstName: "John",
          lastName: "Doe",
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.user.findMany.mockResolvedValue(mockPhlebotomists);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.phlebotomistPerformance).toHaveLength(2);

      const phleb1 = result.phlebotomistPerformance.find(
        (p) => p.phlebotomistId === "phleb-1",
      );
      expect(phleb1).toBeDefined();
      expect(phleb1?.name).toBe("Jane Smith");
      expect(phleb1?.collectionsCompleted).toBe(2);
      expect(phleb1?.averageTime).toBe(75); // (60 + 90) / 2

      const phleb2 = result.phlebotomistPerformance.find(
        (p) => p.phlebotomistId === "phleb-2",
      );
      expect(phleb2).toBeDefined();
      expect(phleb2?.name).toBe("John Doe");
      expect(phleb2?.collectionsCompleted).toBe(1);
      expect(phleb2?.averageTime).toBe(45);
    });

    it("should calculate area breakdown", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
        {
          id: "apt-2",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "scheduled",
          patientId: "patient-2",
          homeCollectionSlot: {
            id: "slot-2",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: null,
            phlebotomistId: null,
          },
        },
        {
          id: "apt-3",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "completed",
          patientId: "patient-3",
          homeCollectionSlot: {
            id: "slot-3",
            areaCode: "110002",
            areaName: "Sector 63",
            routeId: "route-2",
            phlebotomistId: "phleb-2",
          },
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.areaBreakdown).toHaveLength(2);

      const area1 = result.areaBreakdown.find((a) => a.areaCode === "110001");
      expect(area1).toBeDefined();
      expect(area1?.areaName).toBe("Sector 62");
      expect(area1?.totalCollections).toBe(2);
      expect(area1?.completedCollections).toBe(1);

      const area2 = result.areaBreakdown.find((a) => a.areaCode === "110002");
      expect(area2).toBeDefined();
      expect(area2?.areaName).toBe("Sector 63");
      expect(area2?.totalCollections).toBe(1);
      expect(area2?.completedCollections).toBe(1);
    });

    it("should apply area code filter", async () => {
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
        areaCode: "110001",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            collectionPincode: "110001",
          }),
        }),
      );
    });

    it("should apply phlebotomist filter", async () => {
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
        phlebotomistId: "phleb-1",
      });

      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            homeCollectionSlot: expect.objectContaining({
              phlebotomistId: "phleb-1",
            }),
          }),
        }),
      );
    });

    it("should throw error if date range not provided", async () => {
      await expect(
        HomeCollectionService.getMetrics(mockTenantId, {} as any),
      ).rejects.toThrow("Date range is required for metrics calculation");
    });

    it("should handle zero collections gracefully", async () => {
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.totalCollections).toBe(0);
      expect(result.completedCollections).toBe(0);
      expect(result.cancelledCollections).toBe(0);
      expect(result.cancellationRate).toBe(0);
      expect(result.averageCollectionsPerRoute).toBe(0);
      expect(result.averageTimePerCollection).toBe(0);
      expect(result.phlebotomistPerformance).toHaveLength(0);
      expect(result.areaBreakdown).toHaveLength(0);
    });

    it("should handle appointments without timing data", async () => {
      const mockAppointments = [
        {
          id: "apt-1",
          tenantId: mockTenantId,
          bookingType: "home_collection",
          appointmentDate: new Date("2025-01-28"),
          status: "collected",
          patientId: "patient-1",
          homeCollectionSlot: {
            id: "slot-1",
            areaCode: "110001",
            areaName: "Sector 62",
            routeId: "route-1",
            phlebotomistId: "phleb-1",
          },
        },
      ];

      const mockLabOrders = [
        {
          id: "order-1",
          patientId: "patient-1",
          phlebotomistId: "phleb-1",
          sampleCollectedAt: null,
          sampleReceivedAt: null,
          status: "collected",
          sourceType: "home_collection",
        },
      ];

      const mockPhlebotomists = [
        {
          id: "phleb-1",
          firstName: "Jane",
          lastName: "Smith",
        },
      ];

      mockDb.appointment.findMany.mockResolvedValue(mockAppointments);
      mockDb.labOrder.findMany.mockResolvedValue(mockLabOrders);
      mockDb.user.findMany.mockResolvedValue(mockPhlebotomists);

      const result = await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28"),
          end: new Date("2025-01-28"),
        },
      });

      expect(result.averageTimePerCollection).toBe(0);
      expect(result.phlebotomistPerformance[0].averageTime).toBe(0);
    });

    it("should normalize date range to start/end of day", async () => {
      mockDb.appointment.findMany.mockResolvedValue([]);
      mockDb.labOrder.findMany.mockResolvedValue([]);
      mockDb.user.findMany.mockResolvedValue([]);

      await HomeCollectionService.getMetrics(mockTenantId, {
        dateRange: {
          start: new Date("2025-01-28T14:30:00"),
          end: new Date("2025-01-30T18:45:00"),
        },
      });

      const whereClause = mockDb.appointment.findMany.mock.calls[0][0].where;
      const startDate = whereClause.appointmentDate.gte;
      const endDate = whereClause.appointmentDate.lte;

      expect(startDate.getHours()).toBe(0);
      expect(startDate.getMinutes()).toBe(0);
      expect(endDate.getHours()).toBe(23);
      expect(endDate.getMinutes()).toBe(59);
    });
  });
});
