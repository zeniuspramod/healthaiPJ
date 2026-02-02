import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Endodontic Treatment Models", () => {
  let testTenantId: string;
  let dentalDb: Awaited<ReturnType<typeof getDentalTenantContext>>["db"];
  let patientId: string;

  beforeAll(async () => {
    // Create test tenant in management DB
    const timestamp = Date.now();
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Test Endodontic Practice",
        type: "dental",
        email: `test-endodontic-${timestamp}@example.com`,
        phone: "+1234567890",
        subdomain: `test-endodontic-${timestamp}`,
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
    await dentalDb.endodonticTreatment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Create test patient
    const patient = await dentalDb.patient.create({
      data: {
        tenantId: testTenantId,
        firstName: "Jane",
        lastName: "Smith",
        phone: "555-0200",
        gender: "female",
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Clean up
    await dentalDb.endodonticTreatment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Delete test tenant
    if (testTenantId) {
      await managementDb.tenant.delete({ where: { id: testTenantId } });
    }
  });

  describe("EndodonticTreatment", () => {
    it("should create root canal treatment record", async () => {
      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 19,
          pulpalDiagnosis: "Irreversible Pulpitis",
          periapicalDiagnosis: "Symptomatic Apical Periodontitis",
          diagnosisNotes: "Patient reports severe pain to cold and hot",
          numberOfCanals: 2,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 21.5,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%", "EDTA 17%", "Chlorhexidine 2%"],
              medicaments: ["Calcium Hydroxide"],
              notes: "Mesial canal",
            },
            {
              canalNumber: 2,
              workingLength: 20.0,
              apicalSize: "30",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%", "EDTA 17%"],
              medicaments: [],
              notes: "Distal canal",
            },
          ],
          workingLengthMethod: "both",
          masterConeType: "25/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          sealerBatch: "BATCH-2024-001",
          postSpacePreparation: false,
          temporaryRestoration: "Cavit",
          treatmentDate: new Date(),
          completedBy: "dentist-001",
          visitNumber: 1,
          isComplete: false,
        },
      });

      expect(treatment).toBeDefined();
      expect(treatment.toothNumber).toBe(19);
      expect(treatment.pulpalDiagnosis).toBe("Irreversible Pulpitis");
      expect(treatment.numberOfCanals).toBe(2);
    });

    it("should track canal details with working lengths", async () => {
      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 14,
          pulpalDiagnosis: "Pulp Necrosis",
          periapicalDiagnosis: "Asymptomatic Apical Periodontitis",
          numberOfCanals: 3,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 20.5,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Mesiobuccal canal",
            },
            {
              canalNumber: 2,
              workingLength: 20.0,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Distobuccal canal",
            },
            {
              canalNumber: 3,
              workingLength: 21.0,
              apicalSize: "30",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Palatal canal",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "25/04",
          obturationTechnique: "lateral_condensation",
          sealer: "Endosequence BC Sealer",
          treatmentDate: new Date(),
          completedBy: "dentist-002",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date(),
        },
      });

      const canalDetails = treatment.canalDetails as Array<{
        canalNumber: number;
        workingLength: number;
      }>;
      expect(canalDetails).toHaveLength(3);
      expect(canalDetails[0].workingLength).toBe(20.5);
      expect(canalDetails[1].workingLength).toBe(20.0);
      expect(canalDetails[2].workingLength).toBe(21.0);
    });

    it("should track complications during treatment", async () => {
      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 30,
          pulpalDiagnosis: "Irreversible Pulpitis",
          periapicalDiagnosis: "Normal",
          numberOfCanals: 2,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 22.0,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Mesial canal",
            },
            {
              canalNumber: 2,
              workingLength: 21.5,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Distal canal",
            },
          ],
          workingLengthMethod: "radiographic",
          masterConeType: "25/06",
          obturationTechnique: "vertical_condensation",
          sealer: "GuttaFlow",
          complications: "File separation in mesial canal at 15mm",
          complicationDate: new Date(),
          complicationNotes:
            "Separated file bypassed and canal obturated to working length",
          treatmentDate: new Date(),
          completedBy: "dentist-001",
          visitNumber: 2,
          isComplete: true,
          completionDate: new Date(),
        },
      });

      expect(treatment.complications).toContain("File separation");
      expect(treatment.complicationNotes).toContain("bypassed");
    });

    it("should track radiographs with types", async () => {
      const radiographs = [
        { imageId: "img-001", type: "pre_op", date: new Date("2024-01-01") },
        {
          imageId: "img-002",
          type: "working_length",
          date: new Date("2024-01-01"),
        },
        {
          imageId: "img-003",
          type: "master_cone",
          date: new Date("2024-01-01"),
        },
        { imageId: "img-004", type: "post_op", date: new Date("2024-01-01") },
      ];

      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 8,
          pulpalDiagnosis: "Pulp Necrosis",
          periapicalDiagnosis: "Chronic Apical Abscess",
          numberOfCanals: 1,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 23.0,
              apicalSize: "30",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%", "EDTA 17%"],
              medicaments: ["Triple Antibiotic Paste"],
              notes: "Single canal",
            },
          ],
          workingLengthMethod: "both",
          masterConeType: "30/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          radiographs,
          treatmentDate: new Date(),
          completedBy: "dentist-003",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date(),
        },
      });

      const storedRadiographs = treatment.radiographs as Array<{
        imageId: string;
        type: string;
      }>;
      expect(storedRadiographs).toHaveLength(4);
      expect(storedRadiographs[0].type).toBe("pre_op");
      expect(storedRadiographs[3].type).toBe("post_op");
    });

    it("should schedule follow-up appointments", async () => {
      const followUpDate = new Date("2024-07-01");

      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 3,
          pulpalDiagnosis: "Irreversible Pulpitis",
          periapicalDiagnosis: "Symptomatic Apical Periodontitis",
          numberOfCanals: 4,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 20.0,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "MB1",
            },
            {
              canalNumber: 2,
              workingLength: 19.5,
              apicalSize: "20",
              taperSize: "04",
              fileSequence: ["10", "15", "20"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "MB2",
            },
            {
              canalNumber: 3,
              workingLength: 20.5,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "DB",
            },
            {
              canalNumber: 4,
              workingLength: 21.0,
              apicalSize: "30",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Palatal",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "25/04",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          followUpRequired: true,
          followUpDate,
          followUpNotes: "6-month follow-up to assess healing",
          treatmentDate: new Date(),
          completedBy: "dentist-001",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date(),
        },
      });

      expect(treatment.followUpRequired).toBe(true);
      expect(treatment.followUpDate).toEqual(followUpDate);
    });

    it("should track multi-visit treatments", async () => {
      // Visit 1: Access and cleaning
      const visit1 = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 21,
          pulpalDiagnosis: "Pulp Necrosis",
          periapicalDiagnosis: "Acute Apical Abscess",
          numberOfCanals: 1,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 22.5,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%", "EDTA 17%"],
              medicaments: ["Calcium Hydroxide"],
              notes: "Medicament placed, temporary restoration",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "25/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          temporaryRestoration: "Cavit",
          treatmentDate: new Date("2024-01-01"),
          completedBy: "dentist-001",
          visitNumber: 1,
          isComplete: false,
        },
      });

      // Visit 2: Obturation
      const visit2 = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 21,
          pulpalDiagnosis: "Pulp Necrosis",
          periapicalDiagnosis: "Asymptomatic Apical Periodontitis",
          numberOfCanals: 1,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 22.5,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Canal obturated",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "25/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          treatmentDate: new Date("2024-01-08"),
          completedBy: "dentist-001",
          visitNumber: 2,
          isComplete: true,
          completionDate: new Date("2024-01-08"),
        },
      });

      expect(visit1.visitNumber).toBe(1);
      expect(visit1.isComplete).toBe(false);
      expect(visit2.visitNumber).toBe(2);
      expect(visit2.isComplete).toBe(true);
    });

    it("should track treatment outcomes", async () => {
      const treatment = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 15,
          pulpalDiagnosis: "Irreversible Pulpitis",
          periapicalDiagnosis: "Normal",
          numberOfCanals: 3,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 20.0,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "MB",
            },
            {
              canalNumber: 2,
              workingLength: 20.5,
              apicalSize: "25",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "DB",
            },
            {
              canalNumber: 3,
              workingLength: 21.0,
              apicalSize: "30",
              taperSize: "04",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Palatal",
            },
          ],
          workingLengthMethod: "both",
          masterConeType: "25/04",
          obturationTechnique: "lateral_condensation",
          sealer: "Endosequence BC Sealer",
          treatmentDate: new Date("2024-01-01"),
          completedBy: "dentist-002",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date("2024-01-01"),
          outcomeStatus: "successful",
          outcomeDate: new Date("2024-07-01"),
          outcomeNotes: "6-month follow-up shows complete healing, no symptoms",
        },
      });

      expect(treatment.outcomeStatus).toBe("successful");
      expect(treatment.outcomeNotes).toContain("complete healing");
    });

    it("should retrieve latest RCT for a tooth", async () => {
      // Create multiple treatments for same tooth
      const treatment1 = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 19,
          pulpalDiagnosis: "Irreversible Pulpitis",
          periapicalDiagnosis: "Normal",
          numberOfCanals: 2,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 21.0,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Mesial",
            },
            {
              canalNumber: 2,
              workingLength: 20.5,
              apicalSize: "25",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Distal",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "25/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          treatmentDate: new Date("2024-01-01"),
          completedBy: "dentist-001",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date("2024-01-01"),
        },
      });

      const treatment2 = await dentalDb.endodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          toothNumber: 19,
          pulpalDiagnosis: "Pulp Necrosis",
          periapicalDiagnosis: "Chronic Apical Abscess",
          numberOfCanals: 2,
          canalDetails: [
            {
              canalNumber: 1,
              workingLength: 21.0,
              apicalSize: "30",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Retreatment - Mesial",
            },
            {
              canalNumber: 2,
              workingLength: 20.5,
              apicalSize: "30",
              taperSize: "06",
              fileSequence: ["10", "15", "20", "25", "30"],
              irrigants: ["NaOCl 5.25%"],
              medicaments: [],
              notes: "Retreatment - Distal",
            },
          ],
          workingLengthMethod: "electronic",
          masterConeType: "30/06",
          obturationTechnique: "warm_vertical",
          sealer: "AH Plus",
          treatmentDate: new Date("2025-01-01"),
          completedBy: "dentist-001",
          visitNumber: 1,
          isComplete: true,
          completionDate: new Date("2025-01-01"),
        },
      });

      const latestTreatment = await dentalDb.endodonticTreatment.findFirst({
        where: { patientId, toothNumber: 19 },
        orderBy: { treatmentDate: "desc" },
      });

      expect(latestTreatment?.id).toBe(treatment2.id);
    });
  });
});
