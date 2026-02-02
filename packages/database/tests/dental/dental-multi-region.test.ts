import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Dental Multi-Region Configuration - Infrastructure Checkpoint", () => {
  let testTenantId: string;

  beforeAll(async () => {
    // Create a test tenant
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Multi-Region Test Dental Practice",
        type: "dental",
        email: "multi-region-test@example.com",
        phone: "+1234567890",
        subdomain: "multi-region-test-dental",
        deploymentModel: "shared",
        status: "active",
      },
    });
    testTenantId = testTenant.id;
  });

  afterAll(async () => {
    // Cleanup
    if (testTenantId) {
      const { db } = await getDentalTenantContext(testTenantId);

      // Delete tenant configuration if exists
      await db.tenantConfiguration.deleteMany({
        where: { tenantId: testTenantId },
      });

      // Delete regional compliance records if exist
      await db.regionalCompliance.deleteMany({
        where: { tenantId: testTenantId },
      });

      // Delete localization content if exists
      await db.localizationContent.deleteMany({
        where: { tenantId: testTenantId },
      });

      // Delete tenant from management DB
      await managementDb.tenant.delete({
        where: { id: testTenantId },
      });
    }
  });

  describe("Region Enum Support", () => {
    it("should support all defined regions", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // Test creating tenant configuration with different regions
      const regions = [
        "north_america",
        "europe",
        "india",
        "middle_east",
        "southeast_asia",
        "latin_america",
        "africa",
        "oceania",
      ];

      for (const region of regions) {
        const config = await db.tenantConfiguration.create({
          data: {
            tenantId: `${testTenantId}-${region}`,
            practiceName: `Test Practice ${region}`,
            addressLine1: "123 Test St",
            city: "Test City",
            state: "Test State",
            postalCode: "12345",
            country: "US",
            phone: "+1234567890",
            email: `test-${region}@example.com`,
            region: region as any,
            currency: "USD",
            language: "en",
            timezone: "UTC",
          },
        });

        expect(config.region).toBe(region);

        // Cleanup
        await db.tenantConfiguration.delete({
          where: { id: config.id },
        });
      }
    });
  });

  describe("Multi-Currency Support", () => {
    it("should support different currencies", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const currencies = ["USD", "INR", "EUR", "GBP", "AED"];

      for (const currency of currencies) {
        const config = await db.tenantConfiguration.create({
          data: {
            tenantId: `${testTenantId}-${currency}`,
            practiceName: `Test Practice ${currency}`,
            addressLine1: "123 Test St",
            city: "Test City",
            state: "Test State",
            postalCode: "12345",
            country: "US",
            phone: "+1234567890",
            email: `test-${currency}@example.com`,
            region: "north_america",
            currency: currency,
            language: "en",
            timezone: "UTC",
          },
        });

        expect(config.currency).toBe(currency);

        // Cleanup
        await db.tenantConfiguration.delete({
          where: { id: config.id },
        });
      }
    });
  });

  describe("Multi-Language Support", () => {
    it("should support different languages", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const languages = ["en", "es", "hi", "ar", "fr", "de"];

      for (const language of languages) {
        const config = await db.tenantConfiguration.create({
          data: {
            tenantId: `${testTenantId}-${language}`,
            practiceName: `Test Practice ${language}`,
            addressLine1: "123 Test St",
            city: "Test City",
            state: "Test State",
            postalCode: "12345",
            country: "US",
            phone: "+1234567890",
            email: `test-${language}@example.com`,
            region: "north_america",
            currency: "USD",
            language: language,
            timezone: "UTC",
          },
        });

        expect(config.language).toBe(language);

        // Cleanup
        await db.tenantConfiguration.delete({
          where: { id: config.id },
        });
      }
    });
  });

  describe("Timezone Support", () => {
    it("should support different timezones", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const timezones = [
        "America/New_York",
        "America/Los_Angeles",
        "Europe/London",
        "Asia/Kolkata",
        "Asia/Dubai",
      ];

      for (const timezone of timezones) {
        const config = await db.tenantConfiguration.create({
          data: {
            tenantId: `${testTenantId}-${timezone.replace(/\//g, "-")}`,
            practiceName: `Test Practice ${timezone}`,
            addressLine1: "123 Test St",
            city: "Test City",
            state: "Test State",
            postalCode: "12345",
            country: "US",
            phone: "+1234567890",
            email: `test-${timezone.replace(/\//g, "-")}@example.com`,
            region: "north_america",
            currency: "USD",
            language: "en",
            timezone: timezone,
          },
        });

        expect(config.timezone).toBe(timezone);

        // Cleanup
        await db.tenantConfiguration.delete({
          where: { id: config.id },
        });
      }
    });
  });

  describe("Regional Compliance Tracking", () => {
    it("should create and track regional compliance", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const compliance = await db.regionalCompliance.create({
        data: {
          tenantId: testTenantId,
          region: "north_america",
          country: "US",
          regulationType: "data_privacy",
          regulationName: "HIPAA",
          complianceStatus: "compliant",
          certifications: [
            {
              name: "HIPAA Compliance",
              number: "CERT-12345",
              issuedDate: new Date().toISOString(),
            },
          ],
          certificateExpiry: {
            "HIPAA Compliance": new Date(
              Date.now() + 365 * 24 * 60 * 60 * 1000,
            ).toISOString(),
          },
        },
      });

      expect(compliance).toBeDefined();
      expect(compliance.region).toBe("north_america");
      expect(compliance.country).toBe("US");
      expect(compliance.regulationName).toBe("HIPAA");
      expect(compliance.complianceStatus).toBe("compliant");

      // Cleanup
      await db.regionalCompliance.delete({
        where: { id: compliance.id },
      });
    });

    it("should support India-specific compliance (DISHA, DCI)", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      // DISHA compliance
      const dishaCompliance = await db.regionalCompliance.create({
        data: {
          tenantId: testTenantId,
          region: "india",
          country: "IN",
          regulationType: "data_privacy",
          regulationName: "DISHA",
          complianceStatus: "compliant",
          certifications: [
            {
              name: "DISHA Compliance",
              number: "DISHA-12345",
              issuedDate: new Date().toISOString(),
            },
          ],
        },
      });

      expect(dishaCompliance.regulationName).toBe("DISHA");

      // DCI compliance
      const dciCompliance = await db.regionalCompliance.create({
        data: {
          tenantId: testTenantId,
          region: "india",
          country: "IN",
          regulationType: "professional_licensing",
          regulationName: "DCI",
          complianceStatus: "compliant",
          certifications: [
            {
              name: "DCI Registration",
              number: "DCI-67890",
              issuedDate: new Date().toISOString(),
            },
          ],
        },
      });

      expect(dciCompliance.regulationName).toBe("DCI");

      // Cleanup
      await db.regionalCompliance.deleteMany({
        where: { tenantId: testTenantId },
      });
    });
  });

  describe("Localization Content", () => {
    it("should support multi-language content", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const content = await db.localizationContent.create({
        data: {
          tenantId: testTenantId,
          contentKey: "welcome_message",
          language: "en",
          content: "Welcome to our dental practice!",
          contentType: "ui_label",
          translatedBy: "professional",
          translationQuality: "verified",
        },
      });

      expect(content).toBeDefined();
      expect(content.language).toBe("en");
      expect(content.content).toBe("Welcome to our dental practice!");

      // Add Spanish translation
      const spanishContent = await db.localizationContent.create({
        data: {
          tenantId: testTenantId,
          contentKey: "welcome_message_es",
          language: "es",
          content: "¡Bienvenido a nuestra práctica dental!",
          contentType: "ui_label",
          translatedBy: "professional",
          translationQuality: "verified",
        },
      });

      expect(spanishContent.language).toBe("es");

      // Cleanup
      await db.localizationContent.deleteMany({
        where: { tenantId: testTenantId },
      });
    });

    it("should support RTL languages", async () => {
      const { db } = await getDentalTenantContext(testTenantId);

      const arabicContent = await db.localizationContent.create({
        data: {
          tenantId: testTenantId,
          contentKey: "welcome_message_ar",
          language: "ar",
          content: "مرحبا بكم في عيادة الأسنان لدينا!",
          contentType: "ui_label",
          isRtl: true,
          translatedBy: "professional",
          translationQuality: "verified",
        },
      });

      expect(arabicContent.language).toBe("ar");
      expect(arabicContent.isRtl).toBe(true);

      // Cleanup
      await db.localizationContent.delete({
        where: { id: arabicContent.id },
      });
    });
  });
});
