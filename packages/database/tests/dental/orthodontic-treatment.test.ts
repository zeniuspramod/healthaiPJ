import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Orthodontic Treatment Models", () => {
  let testTenantId: string;
  let dentalDb: Awaited<ReturnType<typeof getDentalTenantContext>>["db"];
  let patientId: string;

  beforeAll(async () => {
    // Create test tenant in management DB
    const timestamp = Date.now();
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Test Orthodontic Practice",
        type: "dental",
        email: `test-orthodontic-${timestamp}@example.com`,
        phone: "+1234567890",
        subdomain: `test-orthodontic-${timestamp}`,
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
    await dentalDb.cephalometricAnalysis.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.orthodonticAppointment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.orthodonticTreatment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Create test patient
    const patient = await dentalDb.patient.create({
      data: {
        tenantId: testTenantId,
        firstName: "Alex",
        lastName: "Johnson",
        phone: "555-0300",
        gender: "other",
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Clean up
    await dentalDb.cephalometricAnalysis.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.orthodonticAppointment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.orthodonticTreatment.deleteMany({
      where: { tenantId: testTenantId },
    });
    await dentalDb.patient.deleteMany({ where: { tenantId: testTenantId } });

    // Delete test tenant
    if (testTenantId) {
      await managementDb.tenant.delete({ where: { id: testTenantId } });
    }
  });

  describe("OrthodonticTreatment", () => {
    it("should create orthodontic treatment plan", async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Crowded teeth and overbite",
          diagnosis:
            "Class II Division 1 malocclusion, skeletal Class II, moderate crowding",
          treatmentGoals: [
            {
              goal: "Correct overbite",
              priority: "high",
              achievable: true,
              notes: "Reduce overjet to 2-3mm",
            },
            {
              goal: "Align crowded teeth",
              priority: "high",
              achievable: true,
              notes: "Create space through IPR",
            },
            {
              goal: "Improve smile aesthetics",
              priority: "medium",
              achievable: true,
              notes: "Patient primary concern",
            },
          ],
          estimatedDuration: 24,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2026-01-01"),
          status: "active",
          applianceType: "fixed_braces",
          upperArchWire: "0.016 NiTi",
          lowerArchWire: "0.016 NiTi",
          elasticConfiguration: "Class II elastics",
          iprRequired: true,
          iprPlan: [
            {
              toothNumber: 7,
              surfaces: ["M", "D"],
              amount: 0.3,
              reason: "Create space for alignment",
            },
            {
              toothNumber: 10,
              surfaces: ["M", "D"],
              amount: 0.3,
              reason: "Create space for alignment",
            },
          ],
          extractionPlan: [
            {
              toothNumber: 5,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: true,
              completionDate: new Date("2023-12-15"),
            },
            {
              toothNumber: 12,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: true,
              completionDate: new Date("2023-12-15"),
            },
          ],
          anchorageType: "Maximum anchorage",
          retentionPlan:
            "Fixed lingual retainer on lower anteriors, removable Hawley retainer on upper arch",
          treatingOrthodontist: "orthodontist-001",
          clinicalNotes: "Patient is compliant and motivated",
        },
      });

      expect(treatment).toBeDefined();
      expect(treatment.status).toBe("active");
      expect(treatment.applianceType).toBe("fixed_braces");
      expect(treatment.estimatedDuration).toBe(24);
    });

    it("should track treatment goals with priorities", async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Spacing between front teeth",
          diagnosis: "Class I malocclusion with anterior spacing",
          treatmentGoals: [
            {
              goal: "Close anterior spacing",
              priority: "high",
              achievable: true,
              notes: "Primary concern",
            },
            {
              goal: "Maintain posterior occlusion",
              priority: "high",
              achievable: true,
              notes: "Already ideal",
            },
            {
              goal: "Improve midline",
              priority: "medium",
              achievable: true,
              notes: "Minor deviation",
            },
          ],
          estimatedDuration: 12,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2025-01-01"),
          status: "planning",
          applianceType: "clear_aligners",
          treatingOrthodontist: "orthodontist-002",
        },
      });

      const goals = treatment.treatmentGoals as Array<{
        goal: string;
        priority: string;
      }>;
      expect(goals).toHaveLength(3);
      expect(goals[0].priority).toBe("high");
      expect(goals[2].priority).toBe("medium");
    });

    it("should track IPR plan", async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Mild crowding",
          diagnosis: "Class I malocclusion with mild anterior crowding",
          treatmentGoals: [
            {
              goal: "Align teeth",
              priority: "high",
              achievable: true,
              notes: "",
            },
          ],
          estimatedDuration: 18,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2025-07-01"),
          status: "active",
          applianceType: "clear_aligners",
          iprRequired: true,
          iprPlan: [
            {
              toothNumber: 8,
              surfaces: ["M", "D"],
              amount: 0.2,
              reason: "Create space",
            },
            {
              toothNumber: 9,
              surfaces: ["M", "D"],
              amount: 0.2,
              reason: "Create space",
            },
            {
              toothNumber: 24,
              surfaces: ["M", "D"],
              amount: 0.2,
              reason: "Create space",
            },
            {
              toothNumber: 25,
              surfaces: ["M", "D"],
              amount: 0.2,
              reason: "Create space",
            },
          ],
          treatingOrthodontist: "orthodontist-001",
        },
      });

      const iprPlan = treatment.iprPlan as Array<{
        toothNumber: number;
        amount: number;
      }>;
      expect(iprPlan).toHaveLength(4);
      expect(iprPlan[0].amount).toBe(0.2);
    });

    it("should track extraction plan with completion status", async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Severe crowding and protrusion",
          diagnosis: "Class II Division 1 malocclusion with severe crowding",
          treatmentGoals: [
            {
              goal: "Reduce protrusion and align teeth",
              priority: "high",
              achievable: true,
              notes: "",
            },
          ],
          estimatedDuration: 30,
          startDate: new Date("2024-02-01"),
          expectedEndDate: new Date("2026-08-01"),
          status: "planning",
          applianceType: "fixed_braces",
          extractionPlan: [
            {
              toothNumber: 5,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: false,
              completionDate: null,
            },
            {
              toothNumber: 12,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: false,
              completionDate: null,
            },
            {
              toothNumber: 21,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: false,
              completionDate: null,
            },
            {
              toothNumber: 28,
              reason: "Severe crowding",
              timing: "before_treatment",
              completed: false,
              completionDate: null,
            },
          ],
          anchorageType: "Maximum anchorage",
          treatingOrthodontist: "orthodontist-001",
        },
      });

      const extractionPlan = treatment.extractionPlan as Array<{
        toothNumber: number;
        completed: boolean;
      }>;
      expect(extractionPlan).toHaveLength(4);
      expect(extractionPlan.every((e) => !e.completed)).toBe(true);
    });

    it("should update treatment status through lifecycle", async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Crossbite",
          diagnosis: "Posterior crossbite",
          treatmentGoals: [
            {
              goal: "Correct crossbite",
              priority: "high",
              achievable: true,
              notes: "",
            },
          ],
          estimatedDuration: 12,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2025-01-01"),
          status: "planning",
          applianceType: "removable",
          treatingOrthodontist: "orthodontist-002",
        },
      });

      // Update to active
      const activeTreatment = await dentalDb.orthodonticTreatment.update({
        where: { id: treatment.id },
        data: { status: "active" },
      });
      expect(activeTreatment.status).toBe("active");

      // Update to retention
      const retentionTreatment = await dentalDb.orthodonticTreatment.update({
        where: { id: treatment.id },
        data: { status: "retention", actualEndDate: new Date("2024-12-15") },
      });
      expect(retentionTreatment.status).toBe("retention");
      expect(retentionTreatment.actualEndDate).toBeDefined();
    });
  });

  describe("OrthodonticAppointment", () => {
    let treatmentId: string;

    beforeEach(async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Crowding",
          diagnosis: "Class I malocclusion with crowding",
          treatmentGoals: [
            {
              goal: "Align teeth",
              priority: "high",
              achievable: true,
              notes: "",
            },
          ],
          estimatedDuration: 18,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2025-07-01"),
          status: "active",
          applianceType: "fixed_braces",
          treatingOrthodontist: "orthodontist-001",
        },
      });
      treatmentId = treatment.id;
    });

    it("should create orthodontic appointment with adjustments", async () => {
      const appointment = await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 1,
          visitDate: new Date("2024-01-15"),
          adjustmentsMade:
            "Initial bracket placement on upper and lower arches",
          wireChange: true,
          upperArchWire: "0.014 NiTi",
          lowerArchWire: "0.014 NiTi",
          bracketsPlaced: [6, 7, 8, 9, 10, 11, 22, 23, 24, 25, 26, 27],
          progressNotes:
            "Patient tolerated procedure well. Instructed on oral hygiene.",
          nextAppointmentInterval: 6,
          performedBy: "orthodontist-001",
        },
      });

      expect(appointment).toBeDefined();
      expect(appointment.visitNumber).toBe(1);
      expect(appointment.wireChange).toBe(true);
    });

    it("should track wire changes", async () => {
      const appointment = await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 3,
          visitDate: new Date("2024-03-15"),
          adjustmentsMade: "Wire progression to rectangular wire",
          wireChange: true,
          upperArchWire: "0.016x0.022 NiTi",
          lowerArchWire: "0.016x0.022 NiTi",
          progressNotes:
            "Good alignment progress. Continue with current mechanics.",
          nextAppointmentInterval: 8,
          performedBy: "orthodontist-001",
        },
      });

      expect(appointment.upperArchWire).toBe("0.016x0.022 NiTi");
      expect(appointment.lowerArchWire).toBe("0.016x0.022 NiTi");
    });

    it("should track bracket management", async () => {
      const appointment = await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 2,
          visitDate: new Date("2024-02-15"),
          adjustmentsMade:
            "Rebonded loose brackets, placed additional brackets",
          wireChange: false,
          bracketsPlaced: [5, 13],
          bracketsRebonded: [
            { toothNumber: 8, reason: "Patient reported loose bracket" },
            { toothNumber: 25, reason: "Debonded during eating" },
          ],
          progressNotes: "Reinforced dietary restrictions.",
          nextAppointmentInterval: 6,
          performedBy: "orthodontist-001",
        },
      });

      const bracketsPlaced = appointment.bracketsPlaced as number[];
      const bracketsRebonded = appointment.bracketsRebonded as Array<{
        toothNumber: number;
      }>;
      expect(bracketsPlaced).toHaveLength(2);
      expect(bracketsRebonded).toHaveLength(2);
    });

    it("should track IPR performed", async () => {
      const appointment = await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 5,
          visitDate: new Date("2024-05-15"),
          adjustmentsMade: "IPR performed on lower anteriors",
          wireChange: false,
          iprPerformed: [
            {
              toothNumber: 24,
              surfaces: ["M", "D"],
              amount: 0.3,
              technique: "Diamond strip",
            },
            {
              toothNumber: 25,
              surfaces: ["M", "D"],
              amount: 0.3,
              technique: "Diamond strip",
            },
            {
              toothNumber: 26,
              surfaces: ["M", "D"],
              amount: 0.3,
              technique: "Diamond strip",
            },
          ],
          progressNotes:
            "IPR completed as planned. Space created for final alignment.",
          nextAppointmentInterval: 6,
          performedBy: "orthodontist-001",
        },
      });

      const iprPerformed = appointment.iprPerformed as Array<{
        toothNumber: number;
        amount: number;
      }>;
      expect(iprPerformed).toHaveLength(3);
      expect(iprPerformed[0].amount).toBe(0.3);
    });

    it("should track progress photos", async () => {
      const appointment = await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 6,
          visitDate: new Date("2024-06-15"),
          adjustmentsMade: "Routine adjustment",
          wireChange: false,
          progressPhotos: [
            {
              imageId: "img-001",
              type: "frontal",
              date: new Date("2024-06-15"),
            },
            {
              imageId: "img-002",
              type: "lateral",
              date: new Date("2024-06-15"),
            },
            {
              imageId: "img-003",
              type: "occlusal_upper",
              date: new Date("2024-06-15"),
            },
            {
              imageId: "img-004",
              type: "occlusal_lower",
              date: new Date("2024-06-15"),
            },
            { imageId: "img-005", type: "smile", date: new Date("2024-06-15") },
          ],
          progressNotes:
            "Excellent progress. Patient very happy with results so far.",
          nextAppointmentInterval: 8,
          performedBy: "orthodontist-001",
        },
      });

      const progressPhotos = appointment.progressPhotos as Array<{
        imageId: string;
        type: string;
      }>;
      expect(progressPhotos).toHaveLength(5);
      expect(progressPhotos.map((p) => p.type)).toContain("frontal");
      expect(progressPhotos.map((p) => p.type)).toContain("smile");
    });

    it("should retrieve appointments in chronological order", async () => {
      await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 1,
          visitDate: new Date("2024-01-15"),
          adjustmentsMade: "Initial placement",
          progressNotes: "Visit 1",
          performedBy: "orthodontist-001",
        },
      });

      await dentalDb.orthodonticAppointment.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          visitNumber: 2,
          visitDate: new Date("2024-02-15"),
          adjustmentsMade: "First adjustment",
          progressNotes: "Visit 2",
          performedBy: "orthodontist-001",
        },
      });

      const appointments = await dentalDb.orthodonticAppointment.findMany({
        where: { orthodonticTreatmentId: treatmentId },
        orderBy: { visitDate: "asc" },
      });

      expect(appointments).toHaveLength(2);
      expect(appointments[0].visitNumber).toBe(1);
      expect(appointments[1].visitNumber).toBe(2);
    });
  });

  describe("CephalometricAnalysis", () => {
    let treatmentId: string;

    beforeEach(async () => {
      const treatment = await dentalDb.orthodonticTreatment.create({
        data: {
          tenantId: testTenantId,
          patientId,
          chiefComplaint: "Overbite",
          diagnosis: "Class II Division 1 malocclusion",
          treatmentGoals: [
            {
              goal: "Correct overbite",
              priority: "high",
              achievable: true,
              notes: "",
            },
          ],
          estimatedDuration: 24,
          startDate: new Date("2024-01-01"),
          expectedEndDate: new Date("2026-01-01"),
          status: "planning",
          applianceType: "fixed_braces",
          treatingOrthodontist: "orthodontist-001",
        },
      });
      treatmentId = treatment.id;
    });

    it("should create cephalometric analysis with measurements", async () => {
      const analysis = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-05"),
          analysisType: "lateral",
          measurements: {
            sna: 82.0,
            snb: 76.0,
            anb: 6.0,
            wits: 4.0,
            fma: 28.0,
            sn_mp: 35.0,
            gogn_sn: 32.0,
            u1_sn: 110.0,
            impa: 95.0,
            interincisal_angle: 120.0,
            nasolabial_angle: 100.0,
            upper_lip_to_e_line: 2.0,
            lower_lip_to_e_line: 4.0,
          },
          skeletalPattern: "class_II",
          growthPattern: "average",
          aiAssisted: false,
          interpretation:
            "Skeletal Class II with increased overjet. Dental compensation present.",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(analysis).toBeDefined();
      expect(analysis.skeletalPattern).toBe("class_II");
      expect(analysis.growthPattern).toBe("average");
    });

    it("should track AI-assisted analysis with predictions", async () => {
      const analysis = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-05"),
          analysisType: "both",
          measurements: {
            sna: 80.0,
            snb: 78.0,
            anb: 2.0,
            wits: 0.0,
            fma: 25.0,
            sn_mp: 32.0,
            gogn_sn: 30.0,
            u1_sn: 105.0,
            impa: 92.0,
            interincisal_angle: 130.0,
          },
          skeletalPattern: "class_I",
          growthPattern: "horizontal",
          aiAssisted: true,
          aiPredictions: {
            landmarks: {
              sella: { x: 100, y: 150, confidence: 0.98 },
              nasion: { x: 120, y: 100, confidence: 0.99 },
              a_point: { x: 140, y: 180, confidence: 0.95 },
              b_point: { x: 135, y: 200, confidence: 0.96 },
            },
            modelVersion: "ceph-ai-v2.1",
            inferenceTime: 1250,
          },
          interpretation:
            "Skeletal Class I with balanced growth pattern. Ideal for non-extraction treatment.",
          analyzedBy: "orthodontist-002",
        },
      });

      expect(analysis.aiAssisted).toBe(true);
      const predictions = analysis.aiPredictions as {
        modelVersion: string;
        inferenceTime: number;
      };
      expect(predictions.modelVersion).toBe("ceph-ai-v2.1");
      expect(predictions.inferenceTime).toBe(1250);
    });

    it("should track manual adjustments to AI predictions", async () => {
      const analysis = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-05"),
          analysisType: "lateral",
          measurements: {
            sna: 78.0,
            snb: 80.0,
            anb: -2.0,
            wits: -4.0,
            fma: 30.0,
            sn_mp: 38.0,
            gogn_sn: 35.0,
            u1_sn: 100.0,
            impa: 88.0,
            interincisal_angle: 135.0,
          },
          skeletalPattern: "class_III",
          growthPattern: "vertical",
          aiAssisted: true,
          aiPredictions: {
            landmarks: {
              a_point: { x: 140, y: 180, confidence: 0.85 },
              b_point: { x: 145, y: 195, confidence: 0.9 },
            },
            modelVersion: "ceph-ai-v2.1",
            inferenceTime: 1100,
          },
          manualAdjustments: {
            adjustedLandmarks: {
              a_point: {
                original: { x: 140, y: 180 },
                adjusted: { x: 142, y: 182 },
                reason:
                  "AI landmark slightly posterior to actual anatomical point",
              },
            },
          },
          interpretation:
            "Skeletal Class III with vertical growth pattern. Surgical case.",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(analysis.manualAdjustments).toBeDefined();
      const adjustments = analysis.manualAdjustments as {
        adjustedLandmarks: Record<string, { reason: string }>;
      };
      expect(adjustments.adjustedLandmarks.a_point.reason).toContain(
        "AI landmark",
      );
    });

    it("should classify skeletal patterns correctly", async () => {
      // Class I
      const classI = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-05"),
          analysisType: "lateral",
          measurements: { sna: 82.0, snb: 80.0, anb: 2.0 },
          skeletalPattern: "class_I",
          growthPattern: "average",
          interpretation: "Normal skeletal relationship",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(classI.skeletalPattern).toBe("class_I");

      // Class II
      const classII = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-06"),
          analysisType: "lateral",
          measurements: { sna: 84.0, snb: 78.0, anb: 6.0 },
          skeletalPattern: "class_II",
          growthPattern: "average",
          interpretation: "Skeletal Class II",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(classII.skeletalPattern).toBe("class_II");

      // Class III
      const classIII = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-07"),
          analysisType: "lateral",
          measurements: { sna: 78.0, snb: 82.0, anb: -4.0 },
          skeletalPattern: "class_III",
          growthPattern: "average",
          interpretation: "Skeletal Class III",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(classIII.skeletalPattern).toBe("class_III");
    });

    it("should classify growth patterns", async () => {
      // Horizontal
      const horizontal = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-05"),
          analysisType: "lateral",
          measurements: { fma: 20.0, sn_mp: 28.0 },
          skeletalPattern: "class_I",
          growthPattern: "horizontal",
          interpretation: "Horizontal growth pattern",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(horizontal.growthPattern).toBe("horizontal");

      // Vertical
      const vertical = await dentalDb.cephalometricAnalysis.create({
        data: {
          tenantId: testTenantId,
          orthodonticTreatmentId: treatmentId,
          analysisDate: new Date("2024-01-06"),
          analysisType: "lateral",
          measurements: { fma: 35.0, sn_mp: 42.0 },
          skeletalPattern: "class_I",
          growthPattern: "vertical",
          interpretation: "Vertical growth pattern",
          analyzedBy: "orthodontist-001",
        },
      });

      expect(vertical.growthPattern).toBe("vertical");
    });
  });
});
