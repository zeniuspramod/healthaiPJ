import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../../src/factories/dental-client";
import { managementDb } from "../../src/factories/client-factory";

describe("Phase 9: Practice Management & Analytics Models", () => {
  let tenantId: string;
  let patientId: string;
  let inventoryItemId: string;
  let inventoryUsageId: string;
  let treatmentProcedureId: string;
  let paymentPlanId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase9-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 9 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase9-test-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    tenantId = testTenant.id;

    // Create test patient
    const { db } = await getDentalTenantContext(tenantId);
    const patient = await db.patient.create({
      data: {
        tenantId,
        firstName: "Emily",
        lastName: "Rodriguez",
        dateOfBirth: new Date("1990-07-12"),
        gender: "female",
        phone: "555-0500",
        email: `emily.rodriguez.${timestamp}@example.com`,
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Cleanup dental data
    const { db } = await getDentalTenantContext(tenantId);
    await db.patient.deleteMany({ where: { tenantId } });

    // Cleanup management tenant
    await managementDb.tenant.delete({ where: { id: tenantId } });
  });

  // ============================================
  // INVENTORY MANAGEMENT TESTS
  // ============================================

  describe("Inventory Management", () => {
    it("should create InventoryItem for consumables", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const item = await db.inventoryItem.create({
        data: {
          tenantId,
          itemName: "Composite Resin - A2 Shade",
          itemCode: "COMP-A2-001",
          category: "consumables",
          subcategory: "Restorative Materials",
          description:
            "Universal composite resin for anterior and posterior restorations",
          supplierName: "3M Dental",
          supplierContact: "+1-800-634-2249",
          supplierEmail: "dental@3m.com",
          catalogNumber: "3M-FILTEK-A2",
          currentQuantity: 25,
          unit: "tube",
          minimumQuantity: 10,
          maximumQuantity: 50,
          unitCost: 45.5,
          currency: "USD",
          lastPurchasePrice: 45.5,
          lastPurchaseDate: new Date("2024-02-15"),
          reorderPoint: 10,
          reorderQuantity: 20,
          autoReorder: true,
          hasExpiry: true,
          expiryDate: new Date("2025-12-31"),
          daysBeforeExpiryAlert: 30,
          storageLocation: "Cabinet A, Shelf 2",
          storageConditions: "Room temperature, away from direct sunlight",
          isActive: true,
        },
      });

      expect(item).toBeDefined();
      expect(item.itemName).toBe("Composite Resin - A2 Shade");
      expect(item.category).toBe("consumables");
      expect(item.currentQuantity).toBe(25);
      expect(item.autoReorder).toBe(true);
      inventoryItemId = item.id;
    });

    it("should create InventoryItem for equipment", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const equipment = await db.inventoryItem.create({
        data: {
          tenantId,
          itemName: "Dental Handpiece - High Speed",
          itemCode: "EQUIP-HS-001",
          category: "equipment",
          subcategory: "Handpieces",
          description: "High-speed dental handpiece with fiber optic light",
          supplierName: "KaVo Dental",
          catalogNumber: "KAVO-6000B",
          currentQuantity: 5,
          unit: "piece",
          minimumQuantity: 3,
          maximumQuantity: 8,
          unitCost: 1250.0,
          currency: "USD",
          reorderPoint: 3,
          reorderQuantity: 2,
          autoReorder: false,
          hasExpiry: false,
          storageLocation: "Equipment Room, Drawer 1",
          isActive: true,
        },
      });

      expect(equipment).toBeDefined();
      expect(equipment.category).toBe("equipment");
      expect(equipment.unitCost).toBe(1250.0);
    });

    it("should create InventoryItem for medications", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const medication = await db.inventoryItem.create({
        data: {
          tenantId,
          itemName: "Lidocaine 2% with Epinephrine",
          itemCode: "MED-LIDO-001",
          category: "medications",
          subcategory: "Local Anesthetics",
          description: "Local anesthetic for dental procedures",
          supplierName: "Septodont",
          catalogNumber: "SEPTO-LIDO-2E",
          currentQuantity: 100,
          unit: "piece",
          minimumQuantity: 50,
          maximumQuantity: 200,
          unitCost: 2.5,
          currency: "USD",
          reorderPoint: 50,
          reorderQuantity: 100,
          autoReorder: true,
          hasExpiry: true,
          expiryDate: new Date("2025-06-30"),
          daysBeforeExpiryAlert: 60,
          batchNumber: "BATCH-2024-001",
          lotNumber: "LOT-456789",
          storageLocation: "Refrigerator, Shelf 1",
          storageConditions: "Refrigerated at 2-8°C",
          isActive: true,
        },
      });

      expect(medication).toBeDefined();
      expect(medication.category).toBe("medications");
      expect(medication.hasExpiry).toBe(true);
      expect(medication.storageConditions).toContain("Refrigerated");
    });

    it("should track InventoryUsage for procedure", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create a treatment procedure first
      const treatmentPlan = await db.treatmentPlan.create({
        data: {
          tenantId,
          patientId,
          planName: "Composite Filling",
          status: "in_progress",
          totalCost: 250.0,
          patientResponsibility: 250.0,
          currency: "USD",
          createdBy: "provider-123",
        },
      });

      const procedure = await db.treatmentProcedure.create({
        data: {
          tenantId,
          treatmentPlanId: treatmentPlan.id,
          procedureCode: "D2391",
          procedureName: "Composite - one surface, posterior",
          toothNumber: 14,
          surfaces: "O",
          status: "completed",
          fee: 250.0,
          completedDate: new Date(),
        },
      });
      treatmentProcedureId = procedure.id;

      const usage = await db.inventoryUsage.create({
        data: {
          tenantId,
          inventoryItemId,
          usageDate: new Date(),
          quantity: 1,
          usageType: "procedure",
          procedureId: treatmentProcedureId,
          procedureCode: "D2391",
          patientId,
          unitCost: 45.5,
          totalCost: 45.5,
          usedBy: "provider-123",
          notes: "Used for composite filling on tooth 14",
        },
      });

      expect(usage).toBeDefined();
      expect(usage.usageType).toBe("procedure");
      expect(usage.totalCost).toBe(45.5);
      inventoryUsageId = usage.id;

      // Update inventory quantity
      await db.inventoryItem.update({
        where: { id: inventoryItemId },
        data: { currentQuantity: 24 },
      });
    });

    it("should track inventory waste", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const waste = await db.inventoryUsage.create({
        data: {
          tenantId,
          inventoryItemId,
          usageDate: new Date(),
          quantity: 1,
          usageType: "waste",
          unitCost: 45.5,
          totalCost: 45.5,
          usedBy: "staff-456",
          notes: "Tube damaged during storage, discarded",
        },
      });

      expect(waste).toBeDefined();
      expect(waste.usageType).toBe("waste");
    });
  });

  // ============================================
  // PRACTICE ANALYTICS TESTS
  // ============================================

  describe("Practice Benchmarking", () => {
    it("should create PracticeBenchmark for revenue", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const benchmark = await db.practiceBenchmark.create({
        data: {
          tenantId,
          benchmarkType: "revenue",
          metricName: "monthly_production",
          period: "2024-03",
          practiceValue: 85000.0,
          networkAverage: 75000.0,
          networkMedian: 72000.0,
          networkMin: 45000.0,
          networkMax: 150000.0,
          percentile: 68,
          peerGroupSize: 250,
          peerGroupCriteria: {
            region: "West Coast",
            practiceSize: "solo",
            specialty: "general_dentistry",
          },
          previousPeriodValue: 80000.0,
          changePercentage: 6.25,
          trend: "improving",
          recommendations: [
            {
              category: "revenue_growth",
              suggestion:
                "Focus on high-value procedures like crowns and implants",
              priority: "high",
              expectedImpact: "+$10K/month",
            },
          ],
        },
      });

      expect(benchmark).toBeDefined();
      expect(benchmark.benchmarkType).toBe("revenue");
      expect(benchmark.percentile).toBe(68);
      expect(benchmark.trend).toBe("improving");
    });

    it("should create PracticeBenchmark for patient volume", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const benchmark = await db.practiceBenchmark.create({
        data: {
          tenantId,
          benchmarkType: "patient_volume",
          metricName: "new_patients_per_month",
          period: "2024-03",
          practiceValue: 35.0,
          networkAverage: 28.0,
          networkMedian: 25.0,
          networkMin: 10.0,
          networkMax: 80.0,
          percentile: 72,
          peerGroupSize: 250,
          peerGroupCriteria: {
            region: "West Coast",
            practiceSize: "solo",
          },
          previousPeriodValue: 30.0,
          changePercentage: 16.67,
          trend: "improving",
        },
      });

      expect(benchmark).toBeDefined();
      expect(benchmark.metricName).toBe("new_patients_per_month");
      expect(benchmark.practiceValue).toBe(35.0);
    });
  });

  describe("Patient Lifetime Value", () => {
    it("should create PatientLifetimeValue prediction", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const ltv = await db.patientLifetimeValue.create({
        data: {
          tenantId,
          patientId,
          predictedLTV: 12500.0,
          confidence: 0.85,
          historicalRevenue: 3500.0,
          averageVisitValue: 350.0,
          visitFrequency: 2.5,
          churnRisk: 0.15,
          churnRiskFactors: [
            { factor: "missed_last_recall", weight: 0.3 },
            { factor: "outstanding_balance", weight: 0.2 },
          ],
          retentionRecommendations: [
            {
              strategy: "Send personalized recall reminder",
              priority: "high",
              expectedImpact: "Reduce churn risk by 40%",
              cost: 5.0,
            },
            {
              strategy: "Offer payment plan for outstanding balance",
              priority: "medium",
              expectedImpact: "Improve payment compliance",
              cost: 0.0,
            },
          ],
          segment: "high_value",
          lastVisitDate: new Date("2024-01-15"),
          daysSinceLastVisit: 75,
          missedAppointments: 1,
          cancelledAppointments: 0,
          treatmentAcceptanceRate: 0.75,
          treatmentCompletionRate: 0.9,
          outstandingBalance: 250.0,
          referralCount: 2,
          referralRevenue: 1500.0,
        },
      });

      expect(ltv).toBeDefined();
      expect(ltv.predictedLTV).toBe(12500.0);
      expect(ltv.segment).toBe("high_value");
      expect(ltv.churnRisk).toBe(0.15);
    });

    it("should create PatientLifetimeValue for at-risk patient", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create another patient
      const timestamp = Date.now();
      const atRiskPatient = await db.patient.create({
        data: {
          tenantId,
          firstName: "John",
          lastName: "Smith",
          dateOfBirth: new Date("1985-05-20"),
          gender: "male",
          phone: "555-0501",
          email: `john.smith.${timestamp}@example.com`,
        },
      });

      const ltv = await db.patientLifetimeValue.create({
        data: {
          tenantId,
          patientId: atRiskPatient.id,
          predictedLTV: 2500.0,
          confidence: 0.7,
          historicalRevenue: 800.0,
          averageVisitValue: 200.0,
          visitFrequency: 0.8,
          churnRisk: 0.75,
          churnRiskFactors: [
            { factor: "no_visit_in_18_months", weight: 0.5 },
            { factor: "declined_treatment_plan", weight: 0.3 },
            { factor: "price_sensitivity", weight: 0.2 },
          ],
          retentionRecommendations: [
            {
              strategy: "Offer discount on next cleaning",
              priority: "urgent",
              expectedImpact: "Re-engage patient",
              cost: 50.0,
            },
          ],
          segment: "at_risk",
          lastVisitDate: new Date("2022-09-01"),
          daysSinceLastVisit: 550,
          missedAppointments: 3,
          cancelledAppointments: 2,
          treatmentAcceptanceRate: 0.2,
          treatmentCompletionRate: 0.5,
          outstandingBalance: 0.0,
          referralCount: 0,
          referralRevenue: 0.0,
        },
      });

      expect(ltv).toBeDefined();
      expect(ltv.segment).toBe("at_risk");
      expect(ltv.churnRisk).toBe(0.75);
    });
  });

  describe("Treatment Outcomes", () => {
    it("should create TreatmentOutcome for successful procedure", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const outcome = await db.treatmentOutcome.create({
        data: {
          tenantId,
          treatmentProcedureId: treatmentProcedureId || "proc-placeholder",
          patientId,
          procedureCode: "D2391",
          procedureName: "Composite - one surface, posterior",
          treatmentDate: new Date("2024-03-15"),
          providerId: "provider-123",
          followUpDate: new Date("2024-09-15"),
          outcomeStatus: "successful",
          outcomeNotes:
            "Composite restoration intact, no sensitivity, patient satisfied",
          clinicalSuccess: true,
          patientSatisfaction: 5,
          functionalSuccess: true,
          aestheticSuccess: true,
          hasComplications: false,
          expectedLongevity: 10,
          materialUsed: "Composite Resin",
          materialBrand: "3M Filtek",
          materialPerformance: "excellent",
          treatmentCost: 250.0,
          revisionRequired: false,
          patientFeedback:
            "Very happy with the result, no pain during or after procedure",
          wouldRecommend: true,
          sharedForResearch: true,
          anonymizedData: {
            procedureType: "composite_filling",
            toothType: "molar",
            success: true,
            longevity: "ongoing",
          },
        },
      });

      expect(outcome).toBeDefined();
      expect(outcome.outcomeStatus).toBe("successful");
      expect(outcome.clinicalSuccess).toBe(true);
      expect(outcome.patientSatisfaction).toBe(5);
    });

    it("should create TreatmentOutcome with complications", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const outcome = await db.treatmentOutcome.create({
        data: {
          tenantId,
          treatmentProcedureId: "proc-456",
          patientId,
          procedureCode: "D3310",
          procedureName: "Root canal - anterior",
          treatmentDate: new Date("2024-02-01"),
          providerId: "provider-123",
          followUpDate: new Date("2024-02-15"),
          outcomeStatus: "complication",
          outcomeNotes:
            "Patient experienced persistent pain, additional treatment required",
          clinicalSuccess: false,
          patientSatisfaction: 2,
          functionalSuccess: false,
          aestheticSuccess: true,
          hasComplications: true,
          complications: [
            {
              type: "persistent_pain",
              severity: "moderate",
              onset: "3 days post-treatment",
              resolution: "Additional endodontic therapy required",
            },
            {
              type: "incomplete_canal_obturation",
              severity: "mild",
              onset: "Discovered on follow-up X-ray",
              resolution: "Retreatment scheduled",
            },
          ],
          expectedLongevity: 15,
          actualLongevity: 0,
          failureReason: "Incomplete canal cleaning, persistent infection",
          materialUsed: "Gutta-percha",
          materialBrand: "Dentsply",
          materialPerformance: "fair",
          treatmentCost: 800.0,
          revisionRequired: true,
          revisionCost: 400.0,
          patientFeedback:
            "Still experiencing pain, not satisfied with outcome",
          wouldRecommend: false,
          sharedForResearch: true,
        },
      });

      expect(outcome).toBeDefined();
      expect(outcome.hasComplications).toBe(true);
      expect(outcome.revisionRequired).toBe(true);
    });
  });

  describe("Cross-Practice Insights", () => {
    it("should create CrossPracticeInsight for best practices", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const insight = await db.crossPracticeInsight.create({
        data: {
          tenantId,
          insightType: "best_practice",
          title:
            "Optimal Composite Material Selection for Posterior Restorations",
          description:
            "Analysis of 10,000+ posterior composite restorations across 150 practices reveals best material choices for longevity",
          practiceCount: 150,
          patientCount: 8500,
          procedureCount: 10250,
          findings: {
            topPerformingMaterials: [
              { brand: "3M Filtek", successRate: 0.96, avgLongevity: 12.5 },
              {
                brand: "Dentsply Ceram.X",
                successRate: 0.94,
                avgLongevity: 11.8,
              },
            ],
            keyFactors: [
              "Proper isolation technique",
              "Incremental layering",
              "Adequate curing time",
            ],
          },
          recommendations: [
            {
              recommendation:
                "Use bulk-fill composites for posterior restorations >3mm depth",
              evidence: "Reduces polymerization shrinkage by 40%",
              adoptionRate: 0.65,
            },
            {
              recommendation:
                "Implement rubber dam isolation for all composite procedures",
              evidence: "Improves success rate from 89% to 96%",
              adoptionRate: 0.78,
            },
          ],
          evidenceLevel: "high",
          confidenceScore: 0.92,
          applicableSpecialties: ["general_dentistry", "restorative"],
          applicableRegions: ["North America", "Europe"],
          isPublic: true,
          viewCount: 450,
          implementationCount: 85,
        },
      });

      expect(insight).toBeDefined();
      expect(insight.insightType).toBe("best_practice");
      expect(insight.practiceCount).toBe(150);
      expect(insight.evidenceLevel).toBe("high");
    });

    it("should create CrossPracticeInsight for material performance", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const insight = await db.crossPracticeInsight.create({
        data: {
          insightType: "material_performance",
          title: "Comparative Analysis of Crown Materials: 5-Year Outcomes",
          description:
            "Long-term performance comparison of PFM, all-ceramic, and zirconia crowns",
          practiceCount: 200,
          patientCount: 15000,
          procedureCount: 18500,
          findings: {
            materialComparison: [
              {
                material: "Zirconia",
                successRate: 0.97,
                avgLongevity: 15.2,
                complicationRate: 0.03,
                patientSatisfaction: 4.8,
              },
              {
                material: "All-Ceramic (e.max)",
                successRate: 0.95,
                avgLongevity: 14.5,
                complicationRate: 0.05,
                patientSatisfaction: 4.9,
              },
              {
                material: "PFM",
                successRate: 0.92,
                avgLongevity: 13.8,
                complicationRate: 0.08,
                patientSatisfaction: 4.3,
              },
            ],
          },
          recommendations: [
            {
              recommendation: "Prefer zirconia for posterior crowns in bruxers",
              evidence: "40% lower fracture rate vs all-ceramic",
              adoptionRate: 0.72,
            },
          ],
          materialAnalysis: {
            costEffectiveness:
              "Zirconia has higher upfront cost but lower revision rate",
            aestheticPerformance:
              "All-ceramic superior for anterior, zirconia for posterior",
            durability:
              "Zirconia most durable, especially for high-stress areas",
          },
          evidenceLevel: "high",
          confidenceScore: 0.94,
          isPublic: true,
          viewCount: 820,
          implementationCount: 165,
        },
      });

      expect(insight).toBeDefined();
      expect(insight.insightType).toBe("material_performance");
      expect(insight.materialAnalysis).toBeDefined();
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: Practice Management", () => {
    it("Property: Inventory quantity is non-negative", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const items = await db.inventoryItem.findMany({
        where: { tenantId },
      });

      for (const item of items) {
        expect(item.currentQuantity).toBeGreaterThanOrEqual(0);
        expect(item.minimumQuantity).toBeGreaterThanOrEqual(0);
      }
    });

    it("Property: Inventory usage cost calculation is correct", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const usages = await db.inventoryUsage.findMany({
        where: { tenantId },
      });

      for (const usage of usages) {
        const expectedTotal = usage.unitCost * usage.quantity;
        expect(usage.totalCost).toBeCloseTo(expectedTotal, 2);
      }
    });

    it("Property: Practice benchmark percentile is between 0 and 100", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const benchmarks = await db.practiceBenchmark.findMany({
        where: { tenantId },
      });

      for (const benchmark of benchmarks) {
        expect(benchmark.percentile).toBeGreaterThanOrEqual(0);
        expect(benchmark.percentile).toBeLessThanOrEqual(100);
      }
    });

    it("Property: Patient LTV churn risk is between 0 and 1", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const ltvRecords = await db.patientLifetimeValue.findMany({
        where: { tenantId },
      });

      for (const ltv of ltvRecords) {
        expect(ltv.churnRisk).toBeGreaterThanOrEqual(0);
        expect(ltv.churnRisk).toBeLessThanOrEqual(1);
        expect(ltv.confidence).toBeGreaterThanOrEqual(0);
        expect(ltv.confidence).toBeLessThanOrEqual(1);
      }
    });

    it("Property: Treatment outcome satisfaction is between 1 and 5", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const outcomes = await db.treatmentOutcome.findMany({
        where: {
          tenantId,
          patientSatisfaction: { not: null },
        },
      });

      for (const outcome of outcomes) {
        if (outcome.patientSatisfaction !== null) {
          expect(outcome.patientSatisfaction).toBeGreaterThanOrEqual(1);
          expect(outcome.patientSatisfaction).toBeLessThanOrEqual(5);
        }
      }
    });

    it("Property: Cross-practice insight confidence is between 0 and 1", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const insights = await db.crossPracticeInsight.findMany({});

      for (const insight of insights) {
        expect(insight.confidenceScore).toBeGreaterThanOrEqual(0);
        expect(insight.confidenceScore).toBeLessThanOrEqual(1);
      }
    });
  });
});
