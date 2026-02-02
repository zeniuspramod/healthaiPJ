import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Patient Management Models - Task 4", () => {
  let testTenantId: string;
  let patientId: string;

  beforeAll(async () => {
    // Clean up any existing test tenant first
    const existingTenant = await managementDb.tenant.findUnique({
      where: { email: "patient-mgmt-test@example.com" },
    });

    if (existingTenant) {
      // Clean up dental data first
      const { db } = await getDentalTenantContext(existingTenant.id);
      await db.patientComfortPreferences.deleteMany({
        where: { tenantId: existingTenant.id },
      });
      await db.medicalHistory.deleteMany({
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
        name: "Patient Management Test Practice",
        type: "dental",
        email: "patient-mgmt-test@example.com",
        phone: "+1234567890",
        subdomain: "patient-mgmt-test",
        deploymentModel: "shared",
        status: "active",
      },
    });
    testTenantId = testTenant.id;
  });

  afterAll(async () => {
    // Cleanup all test data
    if (testTenantId) {
      const { db } = await getDentalTenantContext(testTenantId);

      // Delete in correct order due to foreign key constraints
      await db.patientComfortPreferences.deleteMany({
        where: { tenantId: testTenantId },
      });

      await db.medicalHistory.deleteMany({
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
    // Clean up any existing test patients before each test
    const { db } = await getDentalTenantContext(testTenantId);
    await db.patientComfortPreferences.deleteMany({
      where: { tenantId: testTenantId },
    });
    await db.medicalHistory.deleteMany({
      where: { tenantId: testTenantId },
    });
    await db.patient.deleteMany({
      where: { tenantId: testTenantId },
    });
  });

  describe("Patient Model - Demographics (US-2.1, US-2.2, US-2.3)", () => {
    it("should create a patient with basic demographics", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "John",
          lastName: "Doe",
          dateOfBirth: new Date("1990-01-15"),
          age: 34,
          gender: "male",
          phone: "+1-555-0123",
          email: "john.doe@example.com",
          addressLine1: "123 Main St",
          city: "New York",
          state: "NY",
          postalCode: "10001",
          country: "US",
        },
      });

      expect(patient).toBeDefined();
      expect(patient.id).toBeDefined();
      expect(patient.firstName).toBe("John");
      expect(patient.lastName).toBe("Doe");
      expect(patient.gender).toBe("male");
      expect(patient.phone).toBe("+1-555-0123");
      expect(patient.email).toBe("john.doe@example.com");
      expect(patient.tenantId).toBe(testTenantId);
    });

    it("should create a patient with emergency contact information", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Jane",
          lastName: "Smith",
          dateOfBirth: new Date("1985-05-20"),
          gender: "female",
          phone: "+1-555-0456",
          emergencyContactName: "Robert Smith",
          emergencyContactRelationship: "Spouse",
          emergencyContactPhone: "+1-555-0789",
          emergencyContactEmail: "robert.smith@example.com",
        },
      });

      expect(patient.emergencyContactName).toBe("Robert Smith");
      expect(patient.emergencyContactRelationship).toBe("Spouse");
      expect(patient.emergencyContactPhone).toBe("+1-555-0789");
      expect(patient.emergencyContactEmail).toBe("robert.smith@example.com");
    });

    it("should support multi-region configuration", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // US patient
      const usPatient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Alice",
          lastName: "Johnson",
          gender: "female",
          phone: "+1-555-1111",
          region: "north_america",
          currency: "USD",
          timezone: "America/New_York",
          country: "US",
        },
      });

      expect(usPatient.region).toBe("north_america");
      expect(usPatient.currency).toBe("USD");
      expect(usPatient.timezone).toBe("America/New_York");

      // India patient
      const indiaPatient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Priya",
          lastName: "Sharma",
          gender: "female",
          phone: "+91-9876543210",
          region: "india",
          currency: "INR",
          timezone: "Asia/Kolkata",
          country: "IN",
          preferredLanguage: "hi",
        },
      });

      expect(indiaPatient.region).toBe("india");
      expect(indiaPatient.currency).toBe("INR");
      expect(indiaPatient.timezone).toBe("Asia/Kolkata");
      expect(indiaPatient.preferredLanguage).toBe("hi");
    });

    it("should support communication preferences", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Michael",
          lastName: "Brown",
          gender: "male",
          phone: "+1-555-2222",
          preferredContactMethod: "email",
          preferredLanguage: "en",
          appointmentReminders: true,
          marketingConsent: false,
        },
      });

      expect(patient.preferredContactMethod).toBe("email");
      expect(patient.preferredLanguage).toBe("en");
      expect(patient.appointmentReminders).toBe(true);
      expect(patient.marketingConsent).toBe(false);
    });

    it("should support patient status management", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Sarah",
          lastName: "Wilson",
          gender: "female",
          phone: "+1-555-3333",
          status: "active",
        },
      });

      expect(patient.status).toBe("active");

      // Update status to inactive
      const updatedPatient = await db.patient.update({
        where: { id: patient.id },
        data: { status: "inactive" },
      });

      expect(updatedPatient.status).toBe("inactive");
    });

    it("should support all gender options", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const genders = ["male", "female", "other", "prefer_not_to_say"];

      for (const gender of genders) {
        const patient = await db.patient.create({
          data: {
            tenantId: testTenantId,
            firstName: "Test",
            lastName: `Gender-${gender}`,
            gender: gender as any,
            phone: `+1-555-${Math.floor(Math.random() * 10000)}`,
          },
        });

        expect(patient.gender).toBe(gender);
      }
    });
  });

  describe("MedicalHistory Model (US-2.4, US-2.5)", () => {
    beforeEach(async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create a test patient for medical history tests
      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Medical",
          lastName: "History",
          gender: "male",
          phone: "+1-555-9999",
        },
      });
      patientId = patient.id;
    });

    it("should create medical history with chief complaints", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          chiefComplaints: [
            {
              complaint: "Tooth pain",
              date: new Date().toISOString(),
              description: "Sharp pain in upper right molar",
            },
            {
              complaint: "Bleeding gums",
              date: new Date().toISOString(),
              description: "Gums bleed when brushing",
            },
          ],
        },
      });

      expect(medicalHistory).toBeDefined();
      expect(medicalHistory.chiefComplaints).toBeDefined();
      expect(Array.isArray(medicalHistory.chiefComplaints)).toBe(true);
    });

    it("should store medical conditions", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          medicalConditions: [
            {
              condition: "Diabetes Type 2",
              diagnosedDate: "2020-01-15",
              status: "controlled",
              notes: "On medication, HbA1c 6.5%",
            },
            {
              condition: "Hypertension",
              diagnosedDate: "2018-06-20",
              status: "controlled",
              notes: "Blood pressure 130/80",
            },
          ],
        },
      });

      expect(medicalHistory.medicalConditions).toBeDefined();
      expect(Array.isArray(medicalHistory.medicalConditions)).toBe(true);
    });

    it("should store allergies with severity levels", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          allergies: [
            {
              allergen: "Penicillin",
              severity: "severe",
              reactionType: "anaphylaxis",
              notes: "Requires EpiPen",
            },
            {
              allergen: "Latex",
              severity: "moderate",
              reactionType: "skin rash",
              notes: "Use non-latex gloves",
            },
          ],
        },
      });

      expect(medicalHistory.allergies).toBeDefined();
      expect(Array.isArray(medicalHistory.allergies)).toBe(true);
    });

    it("should store current medications", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          currentMedications: [
            {
              medication: "Metformin",
              dosage: "500mg",
              frequency: "twice daily",
              startDate: "2020-01-15",
              prescribedBy: "Dr. Smith",
            },
            {
              medication: "Lisinopril",
              dosage: "10mg",
              frequency: "once daily",
              startDate: "2018-06-20",
              prescribedBy: "Dr. Johnson",
            },
          ],
        },
      });

      expect(medicalHistory.currentMedications).toBeDefined();
      expect(Array.isArray(medicalHistory.currentMedications)).toBe(true);
    });

    it("should store contraindications for dental procedures", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          contraindications: [
            {
              procedure: "Extraction",
              reason: "On blood thinners",
              severity: "high",
              alternatives: ["Consult with physician", "Adjust medication"],
            },
            {
              procedure: "Implant placement",
              reason: "Uncontrolled diabetes",
              severity: "moderate",
              alternatives: [
                "Stabilize blood sugar first",
                "Consider dentures",
              ],
            },
          ],
        },
      });

      expect(medicalHistory.contraindications).toBeDefined();
      expect(Array.isArray(medicalHistory.contraindications)).toBe(true);
    });

    it("should store dental history", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          previousDentalTreatments: [
            {
              treatment: "Root canal",
              date: "2019-03-15",
              provider: "Dr. Williams",
              notes: "Tooth #14, no complications",
            },
          ],
          dentalTrauma: [
            {
              incident: "Sports injury",
              date: "2015-08-20",
              affectedTeeth: ["11", "12"],
              treatment: "Crown placement",
            },
          ],
          orthodonticHistory: {
            hadBraces: true,
            duration: "2 years",
            completionDate: "2010-06-30",
            notes: "Retainer worn nightly",
          },
        },
      });

      expect(medicalHistory.previousDentalTreatments).toBeDefined();
      expect(medicalHistory.dentalTrauma).toBeDefined();
      expect(medicalHistory.orthodonticHistory).toBeDefined();
    });

    it("should store lifestyle factors", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          smokingStatus: "former",
          alcoholUse: "occasional",
          substanceUse: "none",
          dietaryHabits: {
            sugarIntake: "moderate",
            acidicFoods: true,
            notes: "Drinks soda daily",
          },
        },
      });

      expect(medicalHistory.smokingStatus).toBe("former");
      expect(medicalHistory.alcoholUse).toBe("occasional");
      expect(medicalHistory.dietaryHabits).toBeDefined();
    });

    it("should track pregnancy and nursing status", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          isPregnant: true,
          pregnancyDueDate: new Date("2024-09-15"),
          isNursing: false,
        },
      });

      expect(medicalHistory.isPregnant).toBe(true);
      expect(medicalHistory.pregnancyDueDate).toBeDefined();
      expect(medicalHistory.isNursing).toBe(false);
    });

    it("should track update history", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const medicalHistory = await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          lastUpdatedBy: "provider-123",
          lastReviewDate: new Date(),
        },
      });

      expect(medicalHistory.lastUpdatedBy).toBe("provider-123");
      expect(medicalHistory.lastReviewDate).toBeDefined();
    });

    it("should cascade delete when patient is deleted", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create medical history
      await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          smokingStatus: "never",
        },
      });

      // Verify medical history exists
      const historyBefore = await db.medicalHistory.findUnique({
        where: { patientId: patientId },
      });
      expect(historyBefore).toBeDefined();

      // Delete patient
      await db.patient.delete({
        where: { id: patientId },
      });

      // Verify medical history is also deleted
      const historyAfter = await db.medicalHistory.findUnique({
        where: { patientId: patientId },
      });
      expect(historyAfter).toBeNull();
    });
  });

  describe("PatientComfortPreferences Model (US-2.6, US-2.7)", () => {
    beforeEach(async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create a test patient for comfort preferences tests
      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Comfort",
          lastName: "Test",
          gender: "female",
          phone: "+1-555-8888",
        },
      });
      patientId = patient.id;
    });

    it("should track dental anxiety levels", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentalAnxietyLevel: 7,
          anxietyTriggers: ["needles", "drilling sounds", "gagging"],
          previousBadExperience: "Had a painful extraction as a child",
          copingStrategies: ["deep breathing", "music", "breaks"],
        },
      });

      expect(preferences.dentalAnxietyLevel).toBe(7);
      expect(preferences.anxietyTriggers).toBeDefined();
      expect(Array.isArray(preferences.anxietyTriggers)).toBe(true);
      expect(preferences.previousBadExperience).toBeDefined();
      expect(preferences.copingStrategies).toBeDefined();
    });

    it("should store sedation preferences", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          sedationPreference: "nitrous_oxide",
          sedationHistory: [
            {
              type: "nitrous_oxide",
              date: "2023-05-15",
              experience: "positive",
              notes: "Felt relaxed and comfortable",
            },
          ],
          sedationAllergies: "None",
        },
      });

      expect(preferences.sedationPreference).toBe("nitrous_oxide");
      expect(preferences.sedationHistory).toBeDefined();
      expect(preferences.sedationAllergies).toBe("None");
    });

    it("should store comfort amenity preferences", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          preferredMusicGenre: "classical",
          prefersHeadphones: true,
          prefersWeightedBlanket: true,
          prefersDimLights: true,
          prefersBreaksDuring: true,
          breakFrequencyMinutes: 15,
        },
      });

      expect(preferences.preferredMusicGenre).toBe("classical");
      expect(preferences.prefersHeadphones).toBe(true);
      expect(preferences.prefersWeightedBlanket).toBe(true);
      expect(preferences.prefersDimLights).toBe(true);
      expect(preferences.prefersBreaksDuring).toBe(true);
      expect(preferences.breakFrequencyMinutes).toBe(15);
    });

    it("should store communication preferences", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          wantsDetailedExplanations: true,
          prefersVisualAids: true,
          needsInterpreter: true,
          interpreterLanguage: "Spanish",
        },
      });

      expect(preferences.wantsDetailedExplanations).toBe(true);
      expect(preferences.prefersVisualAids).toBe(true);
      expect(preferences.needsInterpreter).toBe(true);
      expect(preferences.interpreterLanguage).toBe("Spanish");
    });

    it("should track special needs", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          hasSpecialNeeds: true,
          specialNeedsDetails:
            "Autism spectrum disorder, sensitive to loud noises",
          wheelchairAccess: false,
          hearingImpaired: false,
          visuallyImpaired: true,
        },
      });

      expect(preferences.hasSpecialNeeds).toBe(true);
      expect(preferences.specialNeedsDetails).toBeDefined();
      expect(preferences.visuallyImpaired).toBe(true);
    });

    it("should support cultural and religious considerations", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const preferences = await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          culturalConsiderations: "Prefers modest draping during treatment",
          religiousRestrictions: [
            {
              type: "dietary",
              description: "Halal medications only",
            },
          ],
          genderPreference: "female_provider",
        },
      });

      expect(preferences.culturalConsiderations).toBeDefined();
      expect(preferences.religiousRestrictions).toBeDefined();
      expect(preferences.genderPreference).toBe("female_provider");
    });

    it("should cascade delete when patient is deleted", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create comfort preferences
      await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patientId,
          dentalAnxietyLevel: 5,
        },
      });

      // Verify preferences exist
      const preferencesBefore = await db.patientComfortPreferences.findUnique({
        where: { patientId: patientId },
      });
      expect(preferencesBefore).toBeDefined();

      // Delete patient
      await db.patient.delete({
        where: { id: patientId },
      });

      // Verify preferences are also deleted
      const preferencesAfter = await db.patientComfortPreferences.findUnique({
        where: { patientId: patientId },
      });
      expect(preferencesAfter).toBeNull();
    });
  });

  describe("Patient Search and Filtering", () => {
    beforeEach(async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create multiple test patients
      await db.patient.createMany({
        data: [
          {
            tenantId: testTenantId,
            firstName: "Alice",
            lastName: "Anderson",
            gender: "female",
            phone: "+1-555-1001",
            email: "alice@example.com",
            status: "active",
          },
          {
            tenantId: testTenantId,
            firstName: "Bob",
            lastName: "Brown",
            gender: "male",
            phone: "+1-555-1002",
            email: "bob@example.com",
            status: "active",
          },
          {
            tenantId: testTenantId,
            firstName: "Charlie",
            lastName: "Clark",
            gender: "male",
            phone: "+1-555-1003",
            email: "charlie@example.com",
            status: "inactive",
          },
        ],
      });
    });

    it("should search patients by name", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patients = await db.patient.findMany({
        where: {
          tenantId: testTenantId,
          OR: [
            { firstName: { contains: "Alice", mode: "insensitive" } },
            { lastName: { contains: "Alice", mode: "insensitive" } },
          ],
        },
      });

      expect(patients.length).toBeGreaterThan(0);
      expect(patients[0].firstName).toBe("Alice");
    });

    it("should search patients by phone", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.findFirst({
        where: {
          tenantId: testTenantId,
          phone: "+1-555-1002",
        },
      });

      expect(patient).toBeDefined();
      expect(patient?.firstName).toBe("Bob");
    });

    it("should search patients by email", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const patient = await db.patient.findFirst({
        where: {
          tenantId: testTenantId,
          email: "charlie@example.com",
        },
      });

      expect(patient).toBeDefined();
      expect(patient?.firstName).toBe("Charlie");
    });

    it("should filter patients by status", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const activePatients = await db.patient.findMany({
        where: {
          tenantId: testTenantId,
          status: "active",
        },
      });

      expect(activePatients.length).toBe(2);

      const inactivePatients = await db.patient.findMany({
        where: {
          tenantId: testTenantId,
          status: "inactive",
        },
      });

      expect(inactivePatients.length).toBe(1);
    });

    it("should enforce tenant isolation", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create another tenant
      const otherTenant = await managementDb.tenant.create({
        data: {
          name: "Other Practice",
          type: "dental",
          email: "other@example.com",
          phone: "+1-555-9999",
          subdomain: "other-practice",
          deploymentModel: "shared",
          status: "active",
        },
      });

      // Create patient in other tenant
      await db.patient.create({
        data: {
          tenantId: otherTenant.id,
          firstName: "Other",
          lastName: "Patient",
          gender: "male",
          phone: "+1-555-9998",
        },
      });

      // Query patients for test tenant
      const testTenantPatients = await db.patient.findMany({
        where: { tenantId: testTenantId },
      });

      // Should only return patients from test tenant
      expect(testTenantPatients.every((p) => p.tenantId === testTenantId)).toBe(
        true,
      );

      // Cleanup
      await db.patient.deleteMany({
        where: { tenantId: otherTenant.id },
      });
      await managementDb.tenant.delete({
        where: { id: otherTenant.id },
      });
    });
  });

  describe("Patient with Related Data", () => {
    it("should create patient with medical history and comfort preferences", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Create patient
      const patient = await db.patient.create({
        data: {
          tenantId: testTenantId,
          firstName: "Complete",
          lastName: "Record",
          gender: "male",
          phone: "+1-555-7777",
        },
      });

      // Create medical history
      await db.medicalHistory.create({
        data: {
          tenantId: testTenantId,
          patientId: patient.id,
          smokingStatus: "never",
          allergies: [
            {
              allergen: "Penicillin",
              severity: "moderate",
              reactionType: "rash",
              notes: "Avoid penicillin-based antibiotics",
            },
          ],
        },
      });

      // Create comfort preferences
      await db.patientComfortPreferences.create({
        data: {
          tenantId: testTenantId,
          patientId: patient.id,
          dentalAnxietyLevel: 6,
          sedationPreference: "nitrous_oxide",
        },
      });

      // Query patient with related data
      const completePatient = await db.patient.findUnique({
        where: { id: patient.id },
        include: {
          medicalHistory: true,
          comfortPreferences: true,
        },
      });

      expect(completePatient).toBeDefined();
      expect(completePatient?.medicalHistory).toBeDefined();
      expect(completePatient?.medicalHistory?.smokingStatus).toBe("never");
      expect(completePatient?.comfortPreferences).toBeDefined();
      expect(completePatient?.comfortPreferences?.dentalAnxietyLevel).toBe(6);
    });
  });
});
