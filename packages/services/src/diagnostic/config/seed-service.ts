import { getDiagnosticTenantContext } from "@healthai/database";
//import type { PrismaClient as DiagnosticClient } from '@prisma/client' // Use generic if specific not available, or infer
// Actually, since I cannot easily import the generated client types from the monorepo structure in this file without relative paths,
// I will use `any` for the client type in the signature or better, rely on inference where possible, but for static methods I need types.
// I can infer it:
type DiagnosticTenantContext = Awaited<
  ReturnType<typeof getDiagnosticTenantContext>
>;
type DiagnosticClient = DiagnosticTenantContext["db"];

import {
  LAB_TESTS_SEED_DATA,
  CBC_PARAMETERS_SEED_DATA,
  LIPID_PARAMETERS_SEED_DATA,
  LFT_PARAMETERS_SEED_DATA,
  KFT_PARAMETERS_SEED_DATA,
  THYROID_PARAMETERS_SEED_DATA,
  ELECTROLYTES_PARAMETERS_SEED_DATA,
} from "../seed-data/lab-tests";
import { EQUIPMENT_SEED_DATA } from "../seed-data/equipment";
import { IMAGING_SERVICES_SEED_DATA } from "../seed-data/imaging";
import { TEST_PACKAGES_SEED_DATA } from "../seed-data/packages";
import {
  COUNTRIES_SEED_DATA,
  STATES_SEED_DATA,
} from "../seed-data/countries-states";

export class SeedService {
  /**
   * Seeds all standard data for a tenant
   */
  static async seedAll(tenantId: string) {
    // Always get the fresh context which handles shared vs isolated logic
    const context = await getDiagnosticTenantContext(tenantId);
    const prisma = context.db;

    console.log(`🌱 [SeedService] Starting full seed for tenant: ${tenantId}`);

    try {
      await this.seedCountriesAndStates(prisma);
      await this.seedEquipment(tenantId, prisma);
      await this.seedImagingServices(tenantId, prisma);
      await this.seedLabTests(tenantId, prisma);
      await this.seedPackages(tenantId, prisma);

      console.log(
        `\n🎉 [SeedService] Successfully seeded all data for tenant: ${tenantId}`,
      );
    } catch (error) {
      console.error(`❌ [SeedService] Seed failed:`, error);
      throw error;
    }
  }

  /**
   * Seed countries and states (global data, not tenant-specific)
   */
  static async seedCountriesAndStates(prisma: DiagnosticClient) {
    console.log(`\n🌍 Seeding countries and states...`);

    // Seed Countries
    let countryCount = 0;
    for (const country of COUNTRIES_SEED_DATA) {
      try {
        await prisma.country.upsert({
          where: { code: country.code },
          update: country,
          create: country,
        });
        countryCount++;
      } catch (error) {
        console.error(`  ❌ Error seeding country ${country.code}:`, error);
      }
    }
    console.log(`  ✅ Seeded ${countryCount} countries`);

    // Seed States
    let stateCount = 0;
    for (const state of STATES_SEED_DATA) {
      try {
        await prisma.state.upsert({
          where: {
            countryCode_code: {
              countryCode: state.countryCode,
              code: state.code,
            },
          },
          update: { name: state.name },
          create: state,
        });
        stateCount++;
      } catch (error) {
        console.error(`  ❌ Error seeding state ${state.code}:`, error);
      }
    }
    console.log(`  ✅ Seeded ${stateCount} states`);
  }

  static async seedEquipment(tenantId: string, prisma: DiagnosticClient) {
    console.log(`\n🛠️ Seeding equipment...`);
    let count = 0;
    for (const item of EQUIPMENT_SEED_DATA) {
      try {
        await prisma.equipment.upsert({
          where: { code: item.code },
          update: { ...item, tenantId } as any,
          create: { ...item, tenantId } as any,
        });
        count++;
      } catch (error) {
        console.error(`  ❌ Error seeding equipment ${item.code}:`, error);
      }
    }
    console.log(`  ✅ Seeded ${count} equipment items`);
  }

  static async seedImagingServices(tenantId: string, prisma: DiagnosticClient) {
    console.log(`\n📸 Seeding imaging services...`);
    let count = 0;
    for (const service of IMAGING_SERVICES_SEED_DATA) {
      try {
        await prisma.imagingService.upsert({
          where: { code: service.code },
          update: { ...service, tenantId } as any,
          create: { ...service, tenantId } as any,
        });
        count++;
      } catch (error) {
        console.error(
          `  ❌ Error seeding imaging service ${service.code}:`,
          error,
        );
      }
    }
    console.log(`  ✅ Seeded ${count} imaging services`);
  }

  static async seedLabTests(tenantId: string, prisma: DiagnosticClient) {
    console.log(`\n🧪 Seeding lab tests...`);

    // 1. Seed Tests
    let testCount = 0;
    for (const test of LAB_TESTS_SEED_DATA) {
      try {
        await prisma.labTest.upsert({
          where: { code: test.code },
          update: { ...test, tenantId } as any,
          create: { ...test, tenantId } as any,
        });
        testCount++;
      } catch (error) {
        console.error(`  ❌ Error seeding test ${test.code}:`, error);
      }
    }
    console.log(`  ✅ Seeded ${testCount} lab tests`);

    // 2. Seed Parameters
    console.log(`\n📊 Seeding test parameters...`);
    await this.seedTestParameters(
      tenantId,
      prisma,
      "CBC",
      CBC_PARAMETERS_SEED_DATA,
    );
    await this.seedTestParameters(
      tenantId,
      prisma,
      "LIPID",
      LIPID_PARAMETERS_SEED_DATA,
    );
    await this.seedTestParameters(
      tenantId,
      prisma,
      "LFT",
      LFT_PARAMETERS_SEED_DATA,
    );
    await this.seedTestParameters(
      tenantId,
      prisma,
      "KFT",
      KFT_PARAMETERS_SEED_DATA,
    );
    await this.seedTestParameters(
      tenantId,
      prisma,
      "TSH",
      THYROID_PARAMETERS_SEED_DATA,
    );
    await this.seedTestParameters(
      tenantId,
      prisma,
      "ELECTROLYTES",
      ELECTROLYTES_PARAMETERS_SEED_DATA,
    );
  }

  private static async seedTestParameters(
    tenantId: string,
    prisma: DiagnosticClient,
    testCode: string,
    parameters: any[],
  ) {
    const test = await prisma.labTest.findFirst({
      where: { code: testCode, tenantId },
    });

    if (!test) {
      console.warn(`  ⚠️ Test ${testCode} not found, skipping parameters`);
      return;
    }

    for (const param of parameters) {
      // Extract ranges to separate helper or logic
      const { referenceRanges = [], ...paramData } = param;

      try {
        const createdParam = await prisma.testParameter.upsert({
          where: {
            testId_code: {
              testId: test.id,
              code: paramData.code,
            },
          },
          update: { ...paramData },
          create: {
            ...paramData,
            testId: test.id,
            tenantId,
          },
        });

        // Handle ranges
        await prisma.testParameterReferenceRange.deleteMany({
          where: { parameterId: createdParam.id },
        });

        for (const range of referenceRanges) {
          await prisma.testParameterReferenceRange.create({
            data: {
              parameterId: createdParam.id,
              ...range,
            },
          });
        }
      } catch (error) {
        console.error(`  ❌ Error seeding parameter ${paramData.code}:`, error);
      }
    }
    console.log(`  ✅ Seeded parameters for ${testCode}`);
  }

  static async seedPackages(tenantId: string, prisma: DiagnosticClient) {
    console.log(`\n📦 Seeding packages...`);

    for (const pkg of TEST_PACKAGES_SEED_DATA) {
      const { tests: testCodes, ...pkgData } = pkg as any;

      try {
        // Find tests
        const tests = await prisma.labTest.findMany({
          where: {
            code: { in: testCodes },
            tenantId,
          },
        });

        if (tests.length === 0) {
          console.warn(`  ⚠️ Package ${pkg.code}: No matching tests found`);
          continue;
        }

        // Calculate pricing
        const individualPrice = tests.reduce(
          (sum, test) => sum + (test.mrp || 0),
          0,
        );
        const discountedPrice =
          individualPrice * (1 - (pkgData.discountPercent || 0) / 100);
        const b2bPrice = individualPrice * 0.7;

        const createdPackage = await prisma.testPackage.upsert({
          where: { code: pkg.code },
          update: {
            ...pkgData,
            individualPrice,
            discountedPrice,
            b2bPrice,
            tenantId,
          },
          create: {
            ...pkgData,
            individualPrice,
            discountedPrice,
            b2bPrice,
            tenantId,
          },
        });

        // Update items
        await prisma.testPackageItem.deleteMany({
          where: { packageId: createdPackage.id },
        });

        for (const test of tests) {
          await prisma.testPackageItem.create({
            data: {
              packageId: createdPackage.id,
              testId: test.id,
            },
          });
        }

        console.log(`  ✅ Seeded package: ${pkg.code}`);
      } catch (error) {
        console.error(`  ❌ Error seeding package ${pkg.code}:`, error);
      }
    }
  }
}
