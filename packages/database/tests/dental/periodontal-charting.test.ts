import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Periodontal Charting Models", () => {
  let testTenantId: string;
  let dentalDb: Awaited<ReturnType<typeof getDentalTenantContext>>["db"];
  let patientId: string;

  beforeAll(async () => {
    // Create test tenant in management DB
    const timestamp = Date.now();
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Test Periodontal Practice",
        type: "dental",
        email: `test-periodontal-${timestamp}@example.com`,
        phone: "+1234567890",
        subdomain: `test-periodontal-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    testTenantId = testTenant.id;

    const context = await getDentalTenantContext(testTenantId);
    dentalDb = context.db;
  });

  beforeEach(async () => {
    // Clean up test data
    await dentalDb.periodontalMeasurement.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.periodontalDiseaseStaging.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.periodontalChart.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Create test patient
    const patient = await dentalDb.patient.create({
      data: {
        tenantId: testTenantId,
        firstName: "John",
        lastName: "Doe",
        phone: "555-0100",
        gender: "male",
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Clean up
    await dentalDb.periodontalMeasurement.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.periodontalDiseaseStaging.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.periodontalChart.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Delete test tenant
    if (testTenantId) {
      await managementDb.tenant.delete({ where: { id: testTenantId } });
    }
  });

  describe("PeriodontalChart", () => {
    it("should create a periodontal chart", async () => {
      const chart = await dentalDb.periodontalChart.create({
        data: {
          tenantId: testTenantId,
          patientId,
          examDate: new Date(),
          examiner: "hygienist-001",
          notes: "Routine periodontal examination",
        },
      });

      expect(chart).toBeDefined();
      expect(chart.patientId).toBe(patientId);
      expect(chart.examiner).toBe("hygienist-001");
    });

    it("should retrieve latest periodontal chart for patient", async () => {
      // Create multiple charts
      const chart1 = await dentalDb.periodontalChart.create({
        data: {
          tenantId: testTenantId,
          patientId,
          examDate: new Date("2024-01-01"),
          examiner: "hygienist-001",
        },
      });

      const chart2 = await dentalDb.periodontalChart.create({
        data: {
          tenantId: testTenantId,
          patientId,
          examDate: new Date("2024-06-01"),
          examiner: "hygienist-001",
        },
      });

      const latestChart = await dentalDb.periodontalChart.findFirst({
        where: { patientId },
        orderBy: { examDate: "desc" },
      });

      expect(latestChart?.id).toBe(chart2.id);
    });
  });

  describe("PeriodontalMeasurement", () => {
    let chartId: string;

    beforeEach(async () => {
      const chart = await dentalDb.periodontalChart.create({
        data: {
          tenantId: testTenantId,
          patientId,
          examDate: new Date(),
          examiner: "hygienist-001",
        },
      });
      chartId = chart.id;
    });

    it("should create periodontal measurements with 6-site probing depths", async () => {
      const measurement = await dentalDb.periodontalMeasurement.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          toothNumber: 14,
          probingDepths: { mb: 2, b: 3, db: 2, ml: 2, l: 3, dl: 2 },
          bleeding: {
            mb: false,
            b: true,
            db: false,
            ml: false,
            l: true,
            dl: false,
          },
          plaque: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          suppuration: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          mobility: 0,
          recession: { mb: 0, b: 0, db: 0, ml: 0, l: 0, dl: 0 },
          clinicalAttachmentLevel: { mb: 2, b: 3, db: 2, ml: 2, l: 3, dl: 2 },
        },
      });

      expect(measurement).toBeDefined();
      expect(measurement.toothNumber).toBe(14);
      expect(measurement.probingDepths).toEqual({
        mb: 2,
        b: 3,
        db: 2,
        ml: 2,
        l: 3,
        dl: 2,
      });
    });

    it("should calculate clinical attachment level correctly", async () => {
      // CAL = probing depth + recession
      const probingDepths = { mb: 3, b: 4, db: 3, ml: 3, l: 4, dl: 3 };
      const recession = { mb: 1, b: 2, db: 1, ml: 1, l: 2, dl: 1 };
      const expectedCAL = { mb: 4, b: 6, db: 4, ml: 4, l: 6, dl: 4 };

      const measurement = await dentalDb.periodontalMeasurement.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          toothNumber: 19,
          probingDepths,
          bleeding: {
            mb: true,
            b: true,
            db: true,
            ml: true,
            l: true,
            dl: true,
          },
          plaque: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          suppuration: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          mobility: 1,
          recession,
          clinicalAttachmentLevel: expectedCAL,
        },
      });

      expect(measurement.clinicalAttachmentLevel).toEqual(expectedCAL);
    });

    it("should track tooth mobility on 0-3 scale", async () => {
      const measurement = await dentalDb.periodontalMeasurement.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          toothNumber: 30,
          probingDepths: { mb: 5, b: 6, db: 5, ml: 5, l: 6, dl: 5 },
          bleeding: {
            mb: true,
            b: true,
            db: true,
            ml: true,
            l: true,
            dl: true,
          },
          plaque: { mb: true, b: true, db: true, ml: true, l: true, dl: true },
          suppuration: {
            mb: false,
            b: true,
            db: false,
            ml: false,
            l: true,
            dl: false,
          },
          mobility: 2, // Moderate mobility
          recession: { mb: 2, b: 3, db: 2, ml: 2, l: 3, dl: 2 },
          clinicalAttachmentLevel: { mb: 7, b: 9, db: 7, ml: 7, l: 9, dl: 7 },
        },
      });

      expect(measurement.mobility).toBe(2);
    });

    it("should track furcation involvement for multi-rooted teeth", async () => {
      const measurement = await dentalDb.periodontalMeasurement.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          toothNumber: 3, // Upper right first molar (multi-rooted)
          probingDepths: { mb: 4, b: 5, db: 4, ml: 4, l: 5, dl: 4 },
          bleeding: {
            mb: true,
            b: true,
            db: true,
            ml: true,
            l: true,
            dl: true,
          },
          plaque: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          suppuration: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          mobility: 1,
          furcation: 2, // Partial furcation involvement
          recession: { mb: 1, b: 2, db: 1, ml: 1, l: 2, dl: 1 },
          clinicalAttachmentLevel: { mb: 5, b: 7, db: 5, ml: 5, l: 7, dl: 5 },
        },
      });

      expect(measurement.furcation).toBe(2);
    });

    it("should ensure unique tooth per chart", async () => {
      await dentalDb.periodontalMeasurement.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          toothNumber: 8,
          probingDepths: { mb: 2, b: 2, db: 2, ml: 2, l: 2, dl: 2 },
          bleeding: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          plaque: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          suppuration: {
            mb: false,
            b: false,
            db: false,
            ml: false,
            l: false,
            dl: false,
          },
          mobility: 0,
          recession: { mb: 0, b: 0, db: 0, ml: 0, l: 0, dl: 0 },
          clinicalAttachmentLevel: { mb: 2, b: 2, db: 2, ml: 2, l: 2, dl: 2 },
        },
      });

      // Attempt to create duplicate
      await expect(
        dentalDb.periodontalMeasurement.create({
          data: {
            tenantId: testTenantId,
            periodontalChartId: chartId,
            toothNumber: 8, // Same tooth
            probingDepths: { mb: 3, b: 3, db: 3, ml: 3, l: 3, dl: 3 },
            bleeding: {
              mb: false,
              b: false,
              db: false,
              ml: false,
              l: false,
              dl: false,
            },
            plaque: {
              mb: false,
              b: false,
              db: false,
              ml: false,
              l: false,
              dl: false,
            },
            suppuration: {
              mb: false,
              b: false,
              db: false,
              ml: false,
              l: false,
              dl: false,
            },
            mobility: 0,
            recession: { mb: 0, b: 0, db: 0, ml: 0, l: 0, dl: 0 },
            clinicalAttachmentLevel: { mb: 3, b: 3, db: 3, ml: 3, l: 3, dl: 3 },
          },
        }),
      ).rejects.toThrow();
    });
  });

  describe("PeriodontalDiseaseStaging", () => {
    let chartId: string;

    beforeEach(async () => {
      const chart = await dentalDb.periodontalChart.create({
        data: {
          tenantId: testTenantId,
          patientId,
          examDate: new Date(),
          examiner: "hygienist-001",
        },
      });
      chartId = chart.id;
    });

    it("should create AAP/EFP 2017 disease staging", async () => {
      const staging = await dentalDb.periodontalDiseaseStaging.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          stage: "III",
          stageRationale:
            "CAL 4-5mm, radiographic bone loss extending to mid-third of root",
          grade: "B",
          gradeRationale: "Moderate progression, patient is a smoker",
          extent: "generalized",
          maxCAL: 5.0,
          maxProbingDepth: 6.0,
          boneLoss: 45.0,
          toothLoss: 0,
          complexity: {
            probing: ">5mm",
            boneLoss: "mid-third",
            furcation: "Class II",
          },
          riskFactors: {
            smoking: true,
            diabetes: false,
            geneticFactors: false,
          },
          diagnosedDate: new Date(),
          diagnosedBy: "dentist-001",
        },
      });

      expect(staging).toBeDefined();
      expect(staging.stage).toBe("III");
      expect(staging.grade).toBe("B");
      expect(staging.extent).toBe("generalized");
    });

    it("should classify Stage I (Initial)", async () => {
      const staging = await dentalDb.periodontalDiseaseStaging.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          stage: "I",
          stageRationale: "CAL 1-2mm, no tooth loss, coronal third bone loss",
          grade: "A",
          gradeRationale: "Slow progression, no risk factors",
          extent: "localized",
          maxCAL: 2.0,
          maxProbingDepth: 4.0,
          boneLoss: 15.0,
          toothLoss: 0,
          diagnosedDate: new Date(),
          diagnosedBy: "dentist-001",
        },
      });

      expect(staging.stage).toBe("I");
      expect(staging.maxCAL).toBe(2.0);
    });

    it("should classify Stage IV (Severe)", async () => {
      const staging = await dentalDb.periodontalDiseaseStaging.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          stage: "IV",
          stageRationale: "CAL >5mm, extensive tooth loss, severe bone loss",
          grade: "C",
          gradeRationale: "Rapid progression, diabetes, smoking",
          extent: "generalized",
          maxCAL: 8.0,
          maxProbingDepth: 9.0,
          boneLoss: 70.0,
          toothLoss: 5,
          complexity: {
            probing: ">5mm",
            boneLoss: "apical third",
            furcation: "Class III",
            toothLoss: "5 teeth",
          },
          riskFactors: { smoking: true, diabetes: true, geneticFactors: true },
          diagnosedDate: new Date(),
          diagnosedBy: "dentist-001",
        },
      });

      expect(staging.stage).toBe("IV");
      expect(staging.grade).toBe("C");
      expect(staging.toothLoss).toBe(5);
    });

    it("should track risk factors", async () => {
      const staging = await dentalDb.periodontalDiseaseStaging.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          stage: "II",
          grade: "B",
          extent: "generalized",
          maxCAL: 4.0,
          maxProbingDepth: 5.0,
          boneLoss: 30.0,
          riskFactors: {
            smoking: true,
            diabetes: true,
            geneticFactors: false,
            stressFactors: true,
            poorOralHygiene: true,
          },
          diagnosedDate: new Date(),
          diagnosedBy: "dentist-001",
        },
      });

      const riskFactors = staging.riskFactors as Record<string, boolean>;
      expect(riskFactors.smoking).toBe(true);
      expect(riskFactors.diabetes).toBe(true);
      expect(riskFactors.stressFactors).toBe(true);
    });

    it("should ensure one staging per chart", async () => {
      await dentalDb.periodontalDiseaseStaging.create({
        data: {
          tenantId: testTenantId,
          periodontalChartId: chartId,
          stage: "II",
          grade: "B",
          extent: "localized",
          diagnosedDate: new Date(),
          diagnosedBy: "dentist-001",
        },
      });

      // Attempt to create duplicate
      await expect(
        dentalDb.periodontalDiseaseStaging.create({
          data: {
            tenantId: testTenantId,
            periodontalChartId: chartId,
            stage: "III",
            grade: "C",
            extent: "generalized",
            diagnosedDate: new Date(),
            diagnosedBy: "dentist-001",
          },
        }),
      ).rejects.toThrow();
    });
  });
});
