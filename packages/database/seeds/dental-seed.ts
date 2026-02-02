/**
 * Dental EHR Seed Data
 *
 * This file contains seed data for the dental EHR system.
 * It creates initial configuration and test data for development.
 *
 * Usage:
 *   npm run seed:dental
 *
 * Or programmatically:
 *   import { seedDentalData } from './seeds/dental-seed';
 *   await seedDentalData(tenantId);
 */

import { sharedDentalDb } from "../src/dental-client";

/**
 * Seeds initial dental data for a tenant
 */
export async function seedDentalData(tenantId: string) {
  console.log(`[Dental Seed] Starting seed for tenant: ${tenantId}`);

  try {
    // 1. Create Tenant Configuration
    await seedTenantConfiguration(tenantId);

    // 2. Create Regional Compliance Records
    await seedRegionalCompliance(tenantId);

    // 3. Create Localization Content
    await seedLocalizationContent(tenantId);

    // 4. Create Sample Patients (for development/testing)
    if (process.env.NODE_ENV === "development") {
      await seedSamplePatients(tenantId);
    }

    console.log(
      `[Dental Seed] ✅ Seed completed successfully for tenant: ${tenantId}`,
    );
  } catch (error) {
    console.error(
      `[Dental Seed] ❌ Seed failed for tenant: ${tenantId}`,
      error,
    );
    throw error;
  }
}

/**
 * Seeds tenant configuration
 */
async function seedTenantConfiguration(tenantId: string) {
  console.log("[Dental Seed] Creating tenant configuration...");

  const config = await sharedDentalDb.tenantConfiguration.upsert({
    where: { tenantId },
    create: {
      tenantId,
      practiceName: "Demo Dental Practice",
      addressLine1: "123 Main Street",
      city: "New York",
      state: "NY",
      postalCode: "10001",
      country: "US",
      phone: "+1-555-0100",
      email: "contact@demodental.com",
      region: "north_america",
      currency: "USD",
      language: "en",
      timezone: "America/New_York",
      hipaaCompliant: true,
      workingHoursStart: "09:00",
      workingHoursEnd: "17:00",
      operatoryCount: 3,
      defaultLanguage: "en",
      dateFormat: "MM/DD/YYYY",
      toothNotation: "universal",
      taxRate: 0.0,
      aiEnabled: true,
      voiceDocumentation: true,
      patientPortalEnabled: true,
      onlineBookingEnabled: true,
    },
    update: {
      practiceName: "Demo Dental Practice",
    },
  });

  console.log(`[Dental Seed] ✅ Tenant configuration created: ${config.id}`);
}

/**
 * Seeds regional compliance records
 */
async function seedRegionalCompliance(tenantId: string) {
  console.log("[Dental Seed] Creating regional compliance records...");

  const complianceRecords = [
    {
      tenantId,
      region: "north_america" as const,
      regulatoryBody: "HIPAA",
      complianceStatus: "compliant",
      notes: "HIPAA compliance verified",
    },
    {
      tenantId,
      region: "north_america" as const,
      regulatoryBody: "ADA",
      complianceStatus: "compliant",
      notes: "American Dental Association standards",
    },
  ];

  for (const record of complianceRecords) {
    await sharedDentalDb.regionalCompliance.create({
      data: record,
    });
  }

  console.log(
    `[Dental Seed] ✅ Created ${complianceRecords.length} compliance records`,
  );
}

/**
 * Seeds localization content
 */
async function seedLocalizationContent(tenantId: string) {
  console.log("[Dental Seed] Creating localization content...");

  const localizationContent = [
    {
      tenantId,
      language: "en",
      contentKey: "welcome_message",
      contentType: "text",
      content: "Welcome to our dental practice!",
      isRtl: false,
    },
    {
      tenantId,
      language: "en",
      contentKey: "appointment_confirmation",
      contentType: "template",
      content: "Your appointment is confirmed for {date} at {time}.",
      isRtl: false,
    },
    {
      tenantId,
      language: "es",
      contentKey: "welcome_message",
      contentType: "text",
      content: "¡Bienvenido a nuestra práctica dental!",
      isRtl: false,
    },
    {
      tenantId,
      language: "hi",
      contentKey: "welcome_message",
      contentType: "text",
      content: "हमारे डेंटल प्रैक्टिस में आपका स्वागत है!",
      isRtl: false,
    },
  ];

  for (const content of localizationContent) {
    await sharedDentalDb.localizationContent.upsert({
      where: {
        tenantId_language_contentKey: {
          tenantId: content.tenantId,
          language: content.language,
          contentKey: content.contentKey,
        },
      },
      create: content,
      update: {
        content: content.content,
      },
    });
  }

  console.log(
    `[Dental Seed] ✅ Created ${localizationContent.length} localization entries`,
  );
}

/**
 * Seeds sample patients for development/testing
 */
async function seedSamplePatients(tenantId: string) {
  console.log("[Dental Seed] Creating sample patients...");

  const samplePatients = [
    {
      tenantId,
      firstName: "John",
      middleName: "Michael",
      lastName: "Doe",
      dateOfBirth: new Date("1985-06-15"),
      age: 39,
      gender: "male" as const,
      phone: "+1-555-0101",
      email: "john.doe@example.com",
      addressLine1: "456 Oak Avenue",
      addressLine2: "Apt 3B",
      city: "New York",
      state: "NY",
      postalCode: "10002",
      country: "US",
      emergencyContactName: "Mary Doe",
      emergencyContactRelationship: "Spouse",
      emergencyContactPhone: "+1-555-0103",
      emergencyContactEmail: "mary.doe@example.com",
      preferredContactMethod: "email",
      preferredLanguage: "en",
      appointmentReminders: true,
      marketingConsent: false,
      region: "north_america" as const,
      currency: "USD",
      timezone: "America/New_York",
      status: "active" as const,
    },
    {
      tenantId,
      firstName: "Jane",
      lastName: "Smith",
      dateOfBirth: new Date("1990-03-22"),
      age: 34,
      gender: "female" as const,
      phone: "+1-555-0102",
      email: "jane.smith@example.com",
      addressLine1: "789 Elm Street",
      city: "Brooklyn",
      state: "NY",
      postalCode: "11201",
      country: "US",
      emergencyContactName: "Robert Smith",
      emergencyContactRelationship: "Father",
      emergencyContactPhone: "+1-555-0104",
      preferredContactMethod: "sms",
      preferredLanguage: "en",
      appointmentReminders: true,
      marketingConsent: true,
      region: "north_america" as const,
      currency: "USD",
      timezone: "America/New_York",
      status: "active" as const,
    },
    {
      tenantId,
      firstName: "Priya",
      lastName: "Sharma",
      dateOfBirth: new Date("1988-11-10"),
      age: 36,
      gender: "female" as const,
      phone: "+91-98765-43210",
      email: "priya.sharma@example.com",
      addressLine1: "Flat 301, Sunrise Apartments",
      addressLine2: "Andheri West",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400058",
      country: "IN",
      emergencyContactName: "Rajesh Sharma",
      emergencyContactRelationship: "Husband",
      emergencyContactPhone: "+91-98765-43211",
      preferredContactMethod: "whatsapp",
      preferredLanguage: "hi",
      appointmentReminders: true,
      marketingConsent: false,
      region: "india" as const,
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "active" as const,
    },
  ];

  for (const patientData of samplePatients) {
    const patient = await sharedDentalDb.patient.create({
      data: patientData,
    });

    // Create medical history for each patient
    await seedMedicalHistory(patient.id, tenantId);

    // Create comfort preferences for each patient
    await seedComfortPreferences(patient.id, tenantId);
  }

  console.log(
    `[Dental Seed] ✅ Created ${samplePatients.length} sample patients with medical history and comfort preferences`,
  );
}

/**
 * Seeds medical history for a patient
 */
async function seedMedicalHistory(patientId: string, tenantId: string) {
  const medicalHistories = [
    {
      patientId,
      tenantId,
      chiefComplaints: [
        {
          complaint: "Tooth sensitivity",
          date: new Date("2024-01-15"),
          description: "Sensitivity to cold beverages",
        },
      ],
      medicalConditions: [
        {
          condition: "Hypertension",
          diagnosedDate: new Date("2020-05-10"),
          status: "controlled",
          notes: "On medication",
        },
      ],
      allergies: [
        {
          allergen: "Penicillin",
          severity: "moderate",
          reactionType: "rash",
          notes: "Developed rash after taking penicillin in 2015",
        },
      ],
      currentMedications: [
        {
          medication: "Lisinopril",
          dosage: "10mg",
          frequency: "once daily",
          startDate: new Date("2020-05-15"),
          prescribedBy: "Dr. Johnson",
        },
      ],
      previousDentalTreatments: [
        {
          treatment: "Dental cleaning",
          date: new Date("2023-06-20"),
          provider: "Dr. Smith",
          notes: "Routine cleaning, no issues",
        },
      ],
      contraindications: [
        {
          procedure: "Penicillin-based antibiotics",
          reason: "Allergy",
          severity: "moderate",
          alternatives: ["Azithromycin", "Clindamycin"],
        },
      ],
      smokingStatus: "never",
      alcoholUse: "occasional",
      isPregnant: false,
      isNursing: false,
    },
  ];

  for (const history of medicalHistories) {
    await sharedDentalDb.medicalHistory.create({
      data: history,
    });
  }
}

/**
 * Seeds comfort preferences for a patient
 */
async function seedComfortPreferences(patientId: string, tenantId: string) {
  const preferences = [
    {
      patientId,
      tenantId,
      dentalAnxietyLevel: 3,
      anxietyTriggers: ["needles", "drilling sounds"],
      sedationPreference: "nitrous_oxide",
      preferredMusicGenre: "classical",
      prefersHeadphones: true,
      prefersWeightedBlanket: false,
      prefersDimLights: true,
      prefersBreaksDuring: true,
      breakFrequencyMinutes: 15,
      wantsDetailedExplanations: true,
      prefersVisualAids: true,
      needsInterpreter: false,
      hasSpecialNeeds: false,
      wheelchairAccess: false,
      hearingImpaired: false,
      visuallyImpaired: false,
      genderPreference: "no_preference",
    },
  ];

  for (const pref of preferences) {
    await sharedDentalDb.patientComfortPreferences.create({
      data: pref,
    });
  }
}

/**
 * Cleans up all dental data for a tenant (use with caution!)
 */
export async function cleanupDentalData(tenantId: string) {
  console.log(`[Dental Seed] ⚠️  Cleaning up data for tenant: ${tenantId}`);

  try {
    // Delete in reverse order of dependencies
    await sharedDentalDb.patientComfortPreferences.deleteMany({
      where: { tenantId },
    });
    await sharedDentalDb.medicalHistory.deleteMany({ where: { tenantId } });
    await sharedDentalDb.patient.deleteMany({ where: { tenantId } });
    await sharedDentalDb.localizationContent.deleteMany({
      where: { tenantId },
    });
    await sharedDentalDb.regionalCompliance.deleteMany({ where: { tenantId } });
    await sharedDentalDb.tenantConfiguration.deleteMany({
      where: { tenantId },
    });
    await sharedDentalDb.auditLog.deleteMany({ where: { tenantId } });

    console.log(`[Dental Seed] ✅ Cleanup completed for tenant: ${tenantId}`);
  } catch (error) {
    console.error(
      `[Dental Seed] ❌ Cleanup failed for tenant: ${tenantId}`,
      error,
    );
    throw error;
  }
}

/**
 * Main seed function for CLI usage
 */
async function main() {
  const tenantId = process.env.SEED_TENANT_ID || "demo-tenant-001";

  console.log("=".repeat(60));
  console.log("Dental EHR Seed Script");
  console.log("=".repeat(60));

  await seedDentalData(tenantId);

  console.log("=".repeat(60));
  console.log("Seed completed successfully!");
  console.log("=".repeat(60));

  await sharedDentalDb.$disconnect();
}

// Run if called directly
if (require.main === module) {
  main().catch((error) => {
    console.error("Seed script failed:", error);
    process.exit(1);
  });
}
