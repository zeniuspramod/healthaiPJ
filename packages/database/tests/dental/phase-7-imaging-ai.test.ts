import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Phase 7: Imaging & AI Infrastructure Models", () => {
  let tenantId: string;
  let patientId: string;
  let dentalImageId: string;
  let aiImagePredictionId: string;
  let aiTreatmentRecommendationId: string;
  let aiModelId: string;
  let treatmentPlanId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase7-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 7 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase7-test-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    tenantId = testTenant.id;

    // Clean up any leftover AI models from previous test runs
    const { db } = await getDentalTenantContext(tenantId);
    await db.aIModel.deleteMany({
      where: {
        OR: [
          { modelName: "CariesDetector" },
          { modelName: "TreatmentPlanner" },
          { modelName: "CariesDetectorV3" },
        ],
      },
    });

    // Create test patient
    const patient = await db.patient.create({
      data: {
        tenantId,
        firstName: "Michael",
        lastName: "Chen",
        dateOfBirth: new Date("1992-11-05"),
        gender: "male",
        phone: "555-0400",
        email: `michael.chen.${timestamp}@example.com`,
      },
    });
    patientId = patient.id;

    // Create treatment plan for AI recommendations
    const treatmentPlan = await db.treatmentPlan.create({
      data: {
        tenantId,
        patientId,
        planName: "Comprehensive Dental Care",
        status: "proposed",
        totalCost: 5000.0,
        insuranceCoverage: 2000.0,
        patientResponsibility: 3000.0,
        currency: "USD",
        createdBy: "provider-123",
        isAiGenerated: true,
      },
    });
    treatmentPlanId = treatmentPlan.id;
  });

  afterAll(async () => {
    // Cleanup dental data
    const { db } = await getDentalTenantContext(tenantId);

    // Delete AI models (no foreign key constraints)
    await db.aIModel.deleteMany({ where: { tenantId } });

    // Delete patients (cascades to related data)
    await db.patient.deleteMany({ where: { tenantId } });

    // Cleanup management tenant
    await managementDb.tenant.delete({ where: { id: tenantId } });
  });

  // ============================================
  // DENTAL IMAGING TESTS
  // ============================================

  describe("Dental Imaging Management", () => {
    it("should create DentalImage with S3 storage", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const image = await db.dentalImage.create({
        data: {
          tenantId,
          patientId,
          imageType: "periapical",
          toothNumbers: [14, 15],
          storageProvider: "s3",
          storageUrl: "https://s3.amazonaws.com/dental-images/image-123.jpg",
          storagePath: "dental-images/image-123.jpg",
          storageRegion: "us-west-2",
          fileName: "periapical-tooth-14-15.jpg",
          fileSize: 2048000,
          mimeType: "image/jpeg",
          width: 1920,
          height: 1080,
          thumbnailUrl: "https://s3.amazonaws.com/dental-images/thumb-123.jpg",
          thumbnailGenerated: true,
          isDicom: false,
          isCompressed: true,
          compressionFormat: "jpeg",
          originalFileSize: 4096000,
          capturedBy: "provider-123",
          orderedBy: "provider-123",
        },
      });

      expect(image).toBeDefined();
      expect(image.imageType).toBe("periapical");
      expect(image.storageProvider).toBe("s3");
      expect(image.isCompressed).toBe(true);
      dentalImageId = image.id;
    });

    it("should create DentalImage with DICOM metadata", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const dicomImage = await db.dentalImage.create({
        data: {
          tenantId,
          patientId,
          imageType: "cbct",
          storageProvider: "dicom_server",
          storageUrl: "dicom://server.example.com/study/123",
          storagePath: "/studies/123/series/456",
          fileName: "cbct-scan-123.dcm",
          fileSize: 52428800, // 50 MB
          mimeType: "application/dicom",
          isDicom: true,
          dicomStudyId: "STUDY-123",
          dicomSeriesId: "SERIES-456",
          dicomSopId: "SOP-789",
          dicomMetadata: {
            patientName: "Chen^Michael",
            studyDate: "20240315",
            modality: "CT",
            manufacturer: "Carestream",
            sliceThickness: 0.3,
            kvp: 90,
            exposureTime: 10.8,
          },
          capturedBy: "provider-123",
        },
      });

      expect(dicomImage).toBeDefined();
      expect(dicomImage.isDicom).toBe(true);
      expect(dicomImage.dicomStudyId).toBe("STUDY-123");
    });

    it("should create panoramic X-ray with annotations", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const panoramic = await db.dentalImage.create({
        data: {
          tenantId,
          patientId,
          imageType: "panoramic",
          toothNumbers: Array.from({ length: 32 }, (_, i) => i + 1), // All teeth
          storageProvider: "azure_blob",
          storageUrl: "https://storage.azure.com/dental/panoramic-123.jpg",
          storagePath: "dental/panoramic-123.jpg",
          fileName: "panoramic-full-mouth.jpg",
          fileSize: 3145728,
          mimeType: "image/jpeg",
          width: 2400,
          height: 1200,
          thumbnailGenerated: true,
          annotations: [
            {
              toothNumber: 14,
              finding: "Caries",
              severity: "moderate",
              coordinates: { x: 450, y: 300, width: 50, height: 50 },
            },
            {
              toothNumber: 19,
              finding: "Missing tooth",
              severity: "n/a",
              coordinates: { x: 1200, y: 350, width: 60, height: 60 },
            },
          ],
          capturedBy: "provider-123",
        },
      });

      expect(panoramic).toBeDefined();
      expect(panoramic.imageType).toBe("panoramic");
      expect(panoramic.annotations).toBeDefined();
    });
  });

  // ============================================
  // AI MODEL MANAGEMENT TESTS
  // ============================================

  describe("AI Model Management", () => {
    it("should create AIModel for caries detection", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const model = await db.aIModel.create({
        data: {
          tenantId,
          modelName: "CariesDetector",
          modelType: "image_analysis",
          modelVersion: "v2.1.0",
          description:
            "Deep learning model for automated caries detection in periapical X-rays",
          framework: "TensorFlow",
          architecture: "ResNet50",
          trainingDate: new Date("2024-01-15"),
          datasetSize: 50000,
          accuracy: 0.94,
          precision: 0.92,
          recall: 0.95,
          f1Score: 0.935,
          auc: 0.97,
          isExperimental: false,
          isActive: true,
          deploymentUrl: "https://api.example.com/models/caries-detector",
          totalInferences: 15000,
          successfulInferences: 14850,
          averageInferenceTime: 450.0,
        },
      });

      expect(model).toBeDefined();
      expect(model.modelType).toBe("image_analysis");
      expect(model.accuracy).toBe(0.94);
      aiModelId = model.id;
    });

    it("should create AIModel for treatment planning", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const model = await db.aIModel.create({
        data: {
          tenantId,
          modelName: "TreatmentPlanner",
          modelType: "treatment_recommendation",
          modelVersion: "v1.5.0",
          description: "AI model for generating evidence-based treatment plans",
          framework: "PyTorch",
          architecture: "Transformer",
          trainingDate: new Date("2024-02-01"),
          datasetSize: 100000,
          accuracy: 0.89,
          precision: 0.87,
          recall: 0.91,
          f1Score: 0.89,
          isExperimental: false,
          isActive: true,
          deploymentUrl: "https://api.example.com/models/treatment-planner",
          totalInferences: 8000,
          successfulInferences: 7920,
          averageInferenceTime: 1200.0,
        },
      });

      expect(model).toBeDefined();
      expect(model.modelType).toBe("treatment_recommendation");
    });

    it("should create experimental AIModel for A/B testing", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const experimentalModel = await db.aIModel.create({
        data: {
          tenantId,
          modelName: "CariesDetectorV3",
          modelType: "image_analysis",
          modelVersion: "v3.0.0-beta",
          description: "Experimental model with improved architecture",
          framework: "TensorFlow",
          architecture: "EfficientNetV2",
          trainingDate: new Date("2024-03-01"),
          datasetSize: 75000,
          accuracy: 0.96,
          precision: 0.95,
          recall: 0.97,
          f1Score: 0.96,
          auc: 0.98,
          isExperimental: true,
          abTestGroup: "variant_a",
          abTestStartDate: new Date("2024-03-15"),
          abTestEndDate: new Date("2024-04-15"),
          isActive: true,
          deploymentUrl: "https://api.example.com/models/caries-detector-v3",
          totalInferences: 500,
          successfulInferences: 495,
          averageInferenceTime: 380.0,
        },
      });

      expect(experimentalModel).toBeDefined();
      expect(experimentalModel.isExperimental).toBe(true);
      expect(experimentalModel.abTestGroup).toBe("variant_a");
    });
  });

  // ============================================
  // AI IMAGE PREDICTION TESTS
  // ============================================

  describe("AI Image Predictions", () => {
    it("should create AIImagePrediction for caries detection", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const prediction = await db.aIImagePrediction.create({
        data: {
          tenantId,
          dentalImageId,
          aiModelId,
          modelVersion: "v2.1.0",
          predictionType: "caries_detection",
          predictions: [
            {
              toothNumber: 14,
              finding: "Caries - distal surface",
              confidence: 0.92,
              boundingBox: { x: 450, y: 300, width: 50, height: 50 },
              severity: "moderate",
              recommendedAction: "Composite restoration recommended",
            },
            {
              toothNumber: 15,
              finding: "Caries - occlusal surface",
              confidence: 0.87,
              boundingBox: { x: 520, y: 310, width: 45, height: 45 },
              severity: "mild",
              recommendedAction: "Monitor or preventive sealant",
            },
          ],
          overallConfidence: 0.895,
          providerReviewed: false,
          providerAction: "pending_review",
          inferenceTime: 450.0,
        },
      });

      expect(prediction).toBeDefined();
      expect(prediction.predictionType).toBe("caries_detection");
      expect(prediction.overallConfidence).toBe(0.895);
      aiImagePredictionId = prediction.id;
    });

    it("should review and accept AI prediction", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const reviewedPrediction = await db.aIImagePrediction.update({
        where: { id: aiImagePredictionId },
        data: {
          providerReviewed: true,
          providerAction: "accepted",
          reviewedBy: "provider-123",
          reviewDate: new Date(),
          reviewNotes:
            "AI predictions are accurate. Proceeding with treatment plan.",
        },
      });

      expect(reviewedPrediction.providerReviewed).toBe(true);
      expect(reviewedPrediction.providerAction).toBe("accepted");
    });

    it("should create AIImagePrediction with provider modifications", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const prediction = await db.aIImagePrediction.create({
        data: {
          tenantId,
          dentalImageId,
          aiModelId,
          modelVersion: "v2.1.0",
          predictionType: "fracture_detection",
          predictions: [
            {
              toothNumber: 21,
              finding: "Vertical root fracture",
              confidence: 0.78,
              boundingBox: { x: 800, y: 400, width: 40, height: 60 },
              severity: "severe",
              recommendedAction: "Extraction recommended",
            },
          ],
          overallConfidence: 0.78,
          providerReviewed: true,
          providerAction: "modified",
          reviewedBy: "provider-123",
          reviewDate: new Date(),
          reviewNotes:
            "AI detected fracture, but clinical exam shows it is a crack, not a full fracture. Modified treatment to crown instead of extraction.",
          feedbackProvided: true,
          feedbackData: {
            correctedFinding: "Craze line, not fracture",
            correctedSeverity: "mild",
            correctedAction: "Crown for protection",
          },
          inferenceTime: 420.0,
        },
      });

      expect(prediction).toBeDefined();
      expect(prediction.providerAction).toBe("modified");
      expect(prediction.feedbackProvided).toBe(true);
    });
  });

  // ============================================
  // AI TREATMENT RECOMMENDATION TESTS
  // ============================================

  describe("AI Treatment Recommendations", () => {
    it("should create AITreatmentRecommendation", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const recommendation = await db.aITreatmentRecommendation.create({
        data: {
          tenantId,
          patientId,
          treatmentPlanId,
          aiModelId,
          modelVersion: "v1.5.0",
          diagnosis: "Multiple carious lesions, moderate periodontal disease",
          clinicalFindings: {
            caries: [
              { tooth: 14, surface: "distal", severity: "moderate" },
              { tooth: 15, surface: "occlusal", severity: "mild" },
              { tooth: 19, surface: "mesial", severity: "severe" },
            ],
            periodontal: {
              generalizedGingivitis: true,
              pocketDepths: { average: 4.2, max: 6 },
              bleedingOnProbing: "45%",
            },
          },
          recommendations: [
            {
              approach: "comprehensive",
              procedures: [
                {
                  code: "D2740",
                  name: "Crown",
                  toothNumber: 14,
                  priority: "high",
                },
                {
                  code: "D2391",
                  name: "Composite filling",
                  toothNumber: 15,
                  priority: "medium",
                },
                {
                  code: "D3310",
                  name: "Root canal",
                  toothNumber: 19,
                  priority: "urgent",
                },
                {
                  code: "D4341",
                  name: "Periodontal scaling",
                  priority: "high",
                },
              ],
              estimatedCost: 5000.0,
              estimatedDuration: 8,
              successProbability: 0.92,
              risks: [
                "Root canal may fail if infection is severe",
                "Periodontal disease may progress",
              ],
              benefits: [
                "Restore function",
                "Prevent tooth loss",
                "Improve oral health",
              ],
            },
            {
              approach: "moderate",
              procedures: [
                {
                  code: "D2391",
                  name: "Composite filling",
                  toothNumber: 14,
                  priority: "high",
                },
                {
                  code: "D2391",
                  name: "Composite filling",
                  toothNumber: 15,
                  priority: "medium",
                },
                {
                  code: "D3310",
                  name: "Root canal",
                  toothNumber: 19,
                  priority: "urgent",
                },
                {
                  code: "D4341",
                  name: "Periodontal scaling",
                  priority: "high",
                },
              ],
              estimatedCost: 3500.0,
              estimatedDuration: 6,
              successProbability: 0.85,
              risks: [
                "Tooth 14 may need crown later",
                "Periodontal disease may progress",
              ],
              benefits: [
                "Lower cost",
                "Faster treatment",
                "Address urgent issues",
              ],
            },
          ],
          reasoning:
            "Patient has multiple carious lesions requiring immediate attention. Tooth 19 shows signs of irreversible pulpitis and requires root canal therapy. Periodontal disease is moderate and requires scaling and root planing. Comprehensive approach provides best long-term outcomes.",
          evidenceReferences: [
            { title: "ADA Guidelines for Caries Management", year: 2023 },
            { title: "AAP Guidelines for Periodontal Therapy", year: 2022 },
          ],
          providerAction: "pending_review",
          inferenceTime: 1200.0,
        },
      });

      expect(recommendation).toBeDefined();
      expect(recommendation.recommendations).toBeDefined();
      expect(recommendation.providerAction).toBe("pending_review");
      aiTreatmentRecommendationId = recommendation.id;
    });

    it("should accept AI treatment recommendation", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const accepted = await db.aITreatmentRecommendation.update({
        where: { id: aiTreatmentRecommendationId },
        data: {
          providerAction: "accepted",
          reviewedBy: "provider-123",
          reviewDate: new Date(),
          selectedOption: 0, // Comprehensive approach
        },
      });

      expect(accepted.providerAction).toBe("accepted");
      expect(accepted.selectedOption).toBe(0);
    });
  });

  // ============================================
  // AI FEEDBACK LOOP TESTS
  // ============================================

  describe("AI Feedback Loop", () => {
    it("should create AIFeedbackLoop for accepted prediction", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const feedback = await db.aIFeedbackLoop.create({
        data: {
          tenantId,
          predictionId: aiImagePredictionId,
          predictionType: "image_analysis",
          aiModelId,
          providerId: "provider-123",
          feedbackAction: "accepted",
          actualOutcome:
            "Caries confirmed during treatment. Composite restoration completed successfully.",
          outcomeDate: new Date(),
          usedForRetraining: false,
        },
      });

      expect(feedback).toBeDefined();
      expect(feedback.feedbackAction).toBe("accepted");
    });

    it("should create AIFeedbackLoop with corrections", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const feedback = await db.aIFeedbackLoop.create({
        data: {
          tenantId,
          predictionId: "pred-456",
          predictionType: "image_analysis",
          aiModelId,
          providerId: "provider-123",
          feedbackAction: "modified",
          corrections: {
            originalPrediction: { finding: "Caries", confidence: 0.85 },
            correctedPrediction: {
              finding: "Stain, not caries",
              confidence: 1.0,
            },
            reason: "Clinical examination revealed staining, not decay",
          },
          actualOutcome:
            "No treatment needed. Patient educated on stain removal.",
          outcomeDate: new Date(),
          usedForRetraining: true,
          retrainingDate: new Date(),
          improvedModelVersion: "v2.2.0",
        },
      });

      expect(feedback).toBeDefined();
      expect(feedback.feedbackAction).toBe("modified");
      expect(feedback.usedForRetraining).toBe(true);
    });
  });

  // ============================================
  // CLINICAL EMBEDDINGS TESTS
  // ============================================

  describe("Clinical Embeddings for Semantic Search", () => {
    it("should create ClinicalEmbedding for clinical note", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const embeddingVector = Array(768)
        .fill(0)
        .map(() => Math.random()); // 768-dimensional vector

      const embedding = await db.clinicalEmbedding.create({
        data: {
          tenantId,
          sourceType: "clinical_note",
          sourceId: "note-123",
          patientId,
          content:
            "Patient presents with pain in upper right molar. Clinical examination reveals deep carious lesion on tooth 14. Recommend root canal therapy followed by crown restoration.",
          embedding: JSON.stringify(embeddingVector), // Store as JSON string
          embeddingDimension: 768,
          embeddingModel: "text-embedding-ada-002",
          vectorDBProvider: "pgvector",
          vectorDBId: "vec-123",
          metadata: {
            toothNumbers: [14],
            procedures: ["root_canal", "crown"],
            diagnosis: "irreversible_pulpitis",
          },
        },
      });

      expect(embedding).toBeDefined();
      expect(embedding.sourceType).toBe("clinical_note");
      const parsedEmbedding = JSON.parse(embedding.embedding);
      expect(parsedEmbedding).toHaveLength(768);
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: AI Infrastructure", () => {
    it("Property: AI prediction confidence is between 0 and 1", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const predictions = await db.aIImagePrediction.findMany({
        where: { tenantId },
      });

      for (const prediction of predictions) {
        expect(prediction.overallConfidence).toBeGreaterThanOrEqual(0);
        expect(prediction.overallConfidence).toBeLessThanOrEqual(1);
      }
    });

    it("Property: AI model performance metrics are valid", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const models = await db.aIModel.findMany({
        where: { tenantId },
      });

      for (const model of models) {
        if (model.accuracy !== null) {
          expect(model.accuracy).toBeGreaterThanOrEqual(0);
          expect(model.accuracy).toBeLessThanOrEqual(1);
        }
        if (model.precision !== null) {
          expect(model.precision).toBeGreaterThanOrEqual(0);
          expect(model.precision).toBeLessThanOrEqual(1);
        }
        if (model.recall !== null) {
          expect(model.recall).toBeGreaterThanOrEqual(0);
          expect(model.recall).toBeLessThanOrEqual(1);
        }
      }
    });

    it("Property: Reviewed predictions have reviewer and review date", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const reviewedPredictions = await db.aIImagePrediction.findMany({
        where: {
          tenantId,
          providerReviewed: true,
        },
      });

      for (const prediction of reviewedPredictions) {
        expect(prediction.reviewedBy).toBeDefined();
        expect(prediction.reviewDate).toBeDefined();
      }
    });
  });
});
