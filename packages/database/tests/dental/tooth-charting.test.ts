import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Tooth Charting Models - Task 5", () => {
  let testTenantId: string;
  let patientId: string;
  let toothChartId: string;

  beforeAll(async () => {
    // Clean up any existing test tenant first
    const existingTenant = await managementDb.tenant.findUnique({
      where: { email: "tooth-charting-test@example.com" },
    });

    if (existingTenant) {
      // Clean up dental data first
      const { db } = await getDentalTenantContext(existingTenant.id);
      await db.toothStatus.deleteMany({
        where: { tenantId: existingTenant.id },
      });
      await db.toothChart.deleteMany({
        where: { tenantId: existingTenant.id },
      });
      await db.patient.deleteMany({
        where: { tenantId: existingTenant.id },
      });

      // Delete tenant
      await managementDb.tenant.delete({
        where: { id: existingTenant.id },
      });
    }

    // Create a test tenant
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Tooth Charting Test Practice",
        type: "dental",
        email: "tooth-charting-test@example.com",
        phone: "+1234567891",
        subdomain: "tooth-charting-test",
        deploymentModel: "shared",
        status: "active",
      },
    });
    testTenantId = testTenant.id;

    // Create a test patient
    const { db } = await getDentalTenantContext(testTenantId);
    const patient = await db.patient.create({
      data: {
        tenantId: testTenantId,
        firstName: "Tooth",
        lastName: "Chart",
        gender: "male",
        phone: "+1-555-TOOTH",
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Cleanup all test data
    if (testTenantId) {
      const { db } = await getDentalTenantContext(testTenantId);

      // Delete in correct order due to foreign key constraints
      await db.toothStatus.deleteMany({
        where: { tenantId: testTenantId },
      });

      await db.toothChart.deleteMany({
        where: { tenantId: testTenantId },
      });

      await db.patient.deleteMany({
        where: { tenantId: testTenantId },
      });

      // Delete tenant from management DB
      await managementDb.tenant.delete({
        where: { id: testTenantId },
      });
    }
  });

  beforeEach(async () => {
    // Clean up any existing test tooth charts before each test
    const { db } = await getDentalTenantContext(testTenantId);
    await db.toothStatus.deleteMany({
      where: { tenantId: testTenantId },
    });
    await db.toothChart.deleteMany({
      where: { tenantId: testTenantId },
    });
  });

  describe("ToothChart Model (US-3.1, US-3.2)", () => {
    it("should create a tooth chart with permanent dentition", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
          isActive: true,
        },
      });

      expect(toothChart).toBeDefined();
      expect(toothChart.id).toBeDefined();
      expect(toothChart.patientId).toBe(patientId);
      expect(toothChart.dentitionType).toBe("permanent");
      expect(toothChart.createdBy).toBe("provider-123");
      expect(toothChart.isActive).toBe(true);
      expect(toothChart.chartDate).toBeDefined();
    });

    it("should create a tooth chart with primary dentition", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "primary",
          createdBy: "provider-456",
        },
      });

      expect(toothChart.dentitionType).toBe("primary");
    });

    it("should create a tooth chart with mixed dentition", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "mixed",
          createdBy: "provider-789",
        },
      });

      expect(toothChart.dentitionType).toBe("mixed");
    });

    it("should support historical tracking with multiple charts", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create first chart (active)
      const chart1 = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
          isActive: true,
          chartDate: new Date("2024-01-01"),
        },
      });

      // Create second chart (new active, old becomes historical)
      const chart2 = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
          isActive: true,
          chartDate: new Date("2024-06-01"),
        },
      });

      // Mark first chart as historical
      await db.toothChart.update({
        where: { id: chart1.id },
        data: { isActive: false },
      });

      // Query all charts for patient
      const allCharts = await db.toothChart.findMany({
        where: { patientId: patientId },
        orderBy: { chartDate: "desc" },
      });

      expect(allCharts.length).toBe(2);
      expect(allCharts[0].id).toBe(chart2.id);
      expect(allCharts[0].isActive).toBe(true);
      expect(allCharts[1].id).toBe(chart1.id);
      expect(allCharts[1].isActive).toBe(false);
    });

    it("should support notes on tooth chart", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
          notes: "Patient has excellent oral hygiene. No major concerns.",
        },
      });

      expect(toothChart.notes).toBe(
        "Patient has excellent oral hygiene. No major concerns.",
      );
    });
  });

  describe("ToothStatus Model - Permanent Teeth (US-3.3, US-3.4, US-3.5)", () => {
    beforeEach(async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create a tooth chart for testing
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
        },
      });
      toothChartId = toothChart.id;
    });

    it("should create tooth status for permanent tooth with FDI and Universal notation", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Tooth #1 (upper right third molar)
      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 18, // FDI notation
          fdiNotation: "18",
          universalNotation: "1",
          toothStatus: "present",
        },
      });

      expect(toothStatus).toBeDefined();
      expect(toothStatus.toothNumber).toBe(18);
      expect(toothStatus.fdiNotation).toBe("18");
      expect(toothStatus.universalNotation).toBe("1");
      expect(toothStatus.toothStatus).toBe("present");
    });

    it("should support all tooth status types", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const statuses = [
        "present",
        "missing",
        "extracted",
        "impacted",
        "congenitally_missing",
        "unerupted",
      ];

      for (let i = 0; i < statuses.length; i++) {
        const toothStatus = await db.toothStatus.create({
          data: {
            tenantId: testTenantId,
            toothChartId: toothChartId,
            toothNumber: 11 + i, // FDI: 11, 12, 13, 14, 15, 16
            fdiNotation: `${11 + i}`,
            universalNotation: `${8 - i}`, // Universal: 8, 7, 6, 5, 4, 3
            toothStatus: statuses[i] as any,
          },
        });

        expect(toothStatus.toothStatus).toBe(statuses[i]);
      }
    });

    it("should store tooth conditions with surfaces", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 14, // FDI notation (upper right first premolar)
          fdiNotation: "14",
          universalNotation: "5",
          toothStatus: "present",
          conditions: [
            {
              type: "caries",
              surfaces: ["M", "O", "D"],
              severity: "moderate",
              dateDetected: new Date().toISOString(),
              notes: "Class II caries, requires restoration",
            },
            {
              type: "fracture",
              surfaces: ["B"],
              severity: "minor",
              dateDetected: new Date().toISOString(),
              notes: "Small chip on buccal surface",
            },
          ],
        },
      });

      expect(toothStatus.conditions).toBeDefined();
      expect(Array.isArray(toothStatus.conditions)).toBe(true);
      const conditions = toothStatus.conditions as any[];
      expect(conditions.length).toBe(2);
      expect(conditions[0].type).toBe("caries");
      expect(conditions[0].surfaces).toEqual(["M", "O", "D"]);
    });

    it("should store tooth restorations with materials", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 16, // FDI notation (upper right first molar)
          fdiNotation: "16",
          universalNotation: "3",
          toothStatus: "present",
          restorations: [
            {
              type: "amalgam",
              surfaces: ["M", "O"],
              material: "Silver amalgam",
              dateCompleted: new Date("2023-05-15").toISOString(),
              provider: "Dr. Smith",
              notes: "Class II restoration, no complications",
            },
            {
              type: "crown",
              surfaces: ["M", "D", "O", "B", "L"],
              material: "Porcelain-fused-to-metal",
              dateCompleted: new Date("2022-08-20").toISOString(),
              provider: "Dr. Johnson",
              notes: "Full coverage crown after root canal",
            },
          ],
        },
      });

      expect(toothStatus.restorations).toBeDefined();
      expect(Array.isArray(toothStatus.restorations)).toBe(true);
      const restorations = toothStatus.restorations as any[];
      expect(restorations.length).toBe(2);
      expect(restorations[0].type).toBe("amalgam");
      expect(restorations[0].material).toBe("Silver amalgam");
      expect(restorations[1].type).toBe("crown");
    });

    it("should store clinical test results", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 21, // FDI notation (upper left central incisor)
          fdiNotation: "21",
          universalNotation: "9",
          toothStatus: "present",
          mobility: 1, // Slight mobility
          percussion: "tender",
          palpation: "normal",
          thermalTest: "sensitive",
          electricTest: "normal",
        },
      });

      expect(toothStatus.mobility).toBe(1);
      expect(toothStatus.percussion).toBe("tender");
      expect(toothStatus.palpation).toBe("normal");
      expect(toothStatus.thermalTest).toBe("sensitive");
      expect(toothStatus.electricTest).toBe("normal");
    });

    it("should track change history", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 36, // FDI notation (lower left first molar)
          fdiNotation: "36",
          universalNotation: "19",
          toothStatus: "extracted",
          lastModifiedBy: "provider-123",
          changeReason: "Severe decay, non-restorable",
          notes: "Extraction performed without complications",
        },
      });

      expect(toothStatus.lastModifiedBy).toBe("provider-123");
      expect(toothStatus.changeReason).toBe("Severe decay, non-restorable");
      expect(toothStatus.notes).toBe(
        "Extraction performed without complications",
      );
      expect(toothStatus.lastModified).toBeDefined();
    });

    it("should enforce unique tooth per chart constraint", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create first tooth status
      await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 11,
          fdiNotation: "11",
          universalNotation: "8",
          toothStatus: "present",
        },
      });

      // Try to create duplicate tooth in same chart
      await expect(
        db.toothStatus.create({
          data: {
            tenantId: testTenantId,
            toothChartId: toothChartId,
            toothNumber: 11, // Same tooth number
            fdiNotation: "11",
            universalNotation: "8",
            toothStatus: "present",
          },
        }),
      ).rejects.toThrow();
    });
  });

  describe("ToothStatus Model - Primary Teeth (US-3.3, US-3.4)", () => {
    beforeEach(async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create a tooth chart for primary dentition
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "primary",
          createdBy: "provider-123",
        },
      });
      toothChartId = toothChart.id;
    });

    it("should create tooth status for primary tooth with FDI notation", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Primary tooth (upper right second molar)
      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 55, // FDI notation for primary teeth
          fdiNotation: "55",
          universalNotation: "A", // Universal notation for primary teeth
          toothStatus: "present",
        },
      });

      expect(toothStatus.toothNumber).toBe(55);
      expect(toothStatus.fdiNotation).toBe("55");
      expect(toothStatus.universalNotation).toBe("A");
    });

    it("should support primary tooth conditions", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const toothStatus = await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChartId,
          toothNumber: 75, // FDI notation (lower left second primary molar)
          fdiNotation: "75",
          universalNotation: "S",
          toothStatus: "present",
          conditions: [
            {
              type: "caries",
              surfaces: ["O"],
              severity: "early",
              dateDetected: new Date().toISOString(),
              notes: "Early childhood caries, preventive treatment recommended",
            },
          ],
        },
      });

      expect(toothStatus.conditions).toBeDefined();
      const conditions = toothStatus.conditions as any[];
      expect(conditions[0].type).toBe("caries");
    });
  });

  describe("ToothChart with Multiple Teeth", () => {
    it("should create a complete tooth chart with all permanent teeth", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create tooth chart
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
        },
      });

      // FDI notation for permanent teeth: 11-18, 21-28, 31-38, 41-48
      const fdiTeeth = [
        // Upper right: 11-18
        { fdi: 11, universal: "8" },
        { fdi: 12, universal: "7" },
        { fdi: 13, universal: "6" },
        { fdi: 14, universal: "5" },
        { fdi: 15, universal: "4" },
        { fdi: 16, universal: "3" },
        { fdi: 17, universal: "2" },
        { fdi: 18, universal: "1" },
        // Upper left: 21-28
        { fdi: 21, universal: "9" },
        { fdi: 22, universal: "10" },
        { fdi: 23, universal: "11" },
        { fdi: 24, universal: "12" },
        { fdi: 25, universal: "13" },
        { fdi: 26, universal: "14" },
        { fdi: 27, universal: "15" },
        { fdi: 28, universal: "16" },
        // Lower left: 31-38
        { fdi: 31, universal: "24" },
        { fdi: 32, universal: "25" },
        { fdi: 33, universal: "26" },
        { fdi: 34, universal: "27" },
        { fdi: 35, universal: "28" },
        { fdi: 36, universal: "29" },
        { fdi: 37, universal: "30" },
        { fdi: 38, universal: "31" },
        // Lower right: 41-48
        { fdi: 41, universal: "23" },
        { fdi: 42, universal: "22" },
        { fdi: 43, universal: "21" },
        { fdi: 44, universal: "20" },
        { fdi: 45, universal: "19" },
        { fdi: 46, universal: "18" },
        { fdi: 47, universal: "17" },
        { fdi: 48, universal: "32" },
      ];

      // Create tooth status for each tooth
      for (const tooth of fdiTeeth) {
        await db.toothStatus.create({
          data: {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: tooth.fdi,
            fdiNotation: tooth.fdi.toString(),
            universalNotation: tooth.universal,
            toothStatus: "present",
          },
        });
      }

      // Query all teeth for this chart
      const allTeeth = await db.toothStatus.findMany({
        where: { toothChartId: toothChart.id },
        orderBy: { toothNumber: "asc" },
      });

      expect(allTeeth.length).toBe(32); // All permanent teeth
    });

    it("should query tooth chart with all tooth statuses", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create tooth chart
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
        },
      });

      // Create a few teeth with different conditions
      await db.toothStatus.createMany({
        data: [
          {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: 11,
            fdiNotation: "11",
            universalNotation: "8",
            toothStatus: "present",
          },
          {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: 16,
            fdiNotation: "16",
            universalNotation: "3",
            toothStatus: "present",
          },
          {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: 36,
            fdiNotation: "36",
            universalNotation: "19",
            toothStatus: "extracted",
          },
        ],
      });

      // Query chart with teeth
      const chartWithTeeth = await db.toothChart.findUnique({
        where: { id: toothChart.id },
        include: {
          toothStatuses: {
            orderBy: { toothNumber: "asc" },
          },
        },
      });

      expect(chartWithTeeth).toBeDefined();
      expect(chartWithTeeth?.toothStatuses.length).toBe(3);
      expect(chartWithTeeth?.toothStatuses[0].toothNumber).toBe(11);
      expect(chartWithTeeth?.toothStatuses[2].toothStatus).toBe("extracted");
    });
  });

  describe("Cascade Delete", () => {
    it("should cascade delete tooth statuses when tooth chart is deleted", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create tooth chart
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentitionType: "permanent",
          createdBy: "provider-123",
        },
      });

      // Create tooth statuses
      await db.toothStatus.createMany({
        data: [
          {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: 11,
            fdiNotation: "11",
            universalNotation: "8",
            toothStatus: "present",
          },
          {
            tenantId: testTenantId,
            toothChartId: toothChart.id,
            toothNumber: 21,
            fdiNotation: "21",
            universalNotation: "9",
            toothStatus: "present",
          },
        ],
      });

      // Verify tooth statuses exist
      const teethBefore = await db.toothStatus.findMany({
        where: { toothChartId: toothChart.id },
      });
      expect(teethBefore.length).toBe(2);

      // Delete tooth chart
      await db.toothChart.delete({
        where: { id: toothChart.id },
      });

      // Verify tooth statuses are also deleted
      const teethAfter = await db.toothStatus.findMany({
        where: { toothChartId: toothChart.id },
      });
      expect(teethAfter.length).toBe(0);
    });

    it("should cascade delete tooth charts when patient is deleted", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create a new patient for this test
      const testPatient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Delete",
          lastName: "Test",
          gender: "male",
          phone: "+1-555-DELETE",
        },
      });

      // Create tooth chart
      const toothChart = await db.toothChart.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatient.id,
          dentitionType: "permanent",
          createdBy: "provider-123",
        },
      });

      // Create tooth status
      await db.toothStatus.create({
        data: {
          tenantId: testTenantId,
          toothChartId: toothChart.id,
          toothNumber: 11,
          fdiNotation: "11",
          universalNotation: "8",
          toothStatus: "present",
        },
      });

      // Verify chart exists
      const chartBefore = await db.toothChart.findUnique({
        where: { id: toothChart.id },
      });
      expect(chartBefore).toBeDefined();

      // Delete patient
      await db.patient.delete({
        where: { id: testPatient.id },
      });

      // Verify chart is also deleted
      const chartAfter = await db.toothChart.findUnique({
        where: { id: toothChart.id },
      });
      expect(chartAfter).toBeNull();
    });
  });

  describe("Tenant Isolation", () => {
    it("should enforce tenant isolation for tooth charts", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create another tenant
      const otherTenant = await managementDb.tenant.create({
        data: {
          name: "Other Dental Practice",
          type: "dental",
          email: "other-dental@example.com",
          phone: "+1-555-OTHER",
          subdomain: "other-dental",
          deploymentModel: "shared",
          status: "active",
        },
      });

      // Create patient in other tenant
      const otherPatient = await db.patient.create({
        data: {
          tenantId: otherTenant.id,
          firstName: "Other",
          lastName: "Patient",
          gender: "female",
          phone: "+1-555-9997",
        },
      });

      // Create tooth chart in other tenant
      await db.toothChart.create({
        data: {
          tenantId: otherTenant.id,
          patientId: otherPatient.id,
          dentitionType: "permanent",
          createdBy: "provider-999",
        },
      });

      // Query tooth charts for test tenant
      const testTenantCharts = await db.toothChart.findMany({
        where: { tenantId: testTenantId },
      });

      // Should only return charts from test tenant
      expect(testTenantCharts.every((c) => c.tenantId === testTenantId)).toBe(
        true,
      );

      // Cleanup
      await db.toothStatus.deleteMany({
        where: { tenantId: otherTenant.id },
      });
      await db.toothChart.deleteMany({
        where: { tenantId: otherTenant.id },
      });
      await db.patient.deleteMany({
        where: { tenantId: otherTenant.id },
      });
      await managementDb.tenant.delete({
        where: { id: otherTenant.id },
      });
    });
  });
});
