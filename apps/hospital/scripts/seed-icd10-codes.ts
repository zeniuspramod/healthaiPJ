/**
 * ICD-10 Code Seed Script for Indian OPD
 *
 * Seeds the top 200-300 ICD-10 codes commonly used in Indian outpatient
 * departments into the Icd10Code model. The script is idempotent — it uses
 * upsert by [tenantId, code] unique constraint so it can be run multiple
 * times safely.
 *
 * Usage (CLI):
 *   npx tsx apps/hospital/scripts/seed-icd10-codes.ts <tenant-id>
 *
 * Usage (programmatic):
 *   import { seedIcd10Codes } from './scripts/seed-icd10-codes';
 *   await seedIcd10Codes('my-tenant-id');
 *
 * @module icd10-seed
 */

import { getHospitalTenantContext } from "@healthai/database";
import { ICD10_SEED_DATA, type Icd10SeedEntry } from "./icd10-codes.data";

/** Batch size for upsert operations to avoid overwhelming the database */
const UPSERT_BATCH_SIZE = 50;

/** Log prefix for consistent console output */
const LOG_PREFIX = "[ICD-10 Seed]";

/**
 * Upserts a single ICD-10 code entry for a tenant
 *
 * @param db - Prisma client instance for the hospital database
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @param entry - ICD-10 code data to upsert
 * @returns The upserted Icd10Code record
 *
 * @example
 * ```typescript
 * await upsertIcd10Code(db, 'tenant-123', {
 *   code: 'E11.9',
 *   name: 'Type 2 diabetes mellitus without complications',
 *   category: 'E11',
 *   chapter: 'Endocrine, nutritional and metabolic diseases',
 *   block: 'E10-E14',
 *   isCommon: true,
 * });
 * ```
 */
async function upsertIcd10Code(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  entry: Icd10SeedEntry,
): Promise<void> {
  await db.icd10Code.upsert({
    where: {
      tenantId_code: { tenantId, code: entry.code },
    },
    create: {
      tenantId,
      code: entry.code,
      name: entry.name,
      category: entry.category,
      chapter: entry.chapter,
      block: entry.block,
      isCommon: entry.isCommon,
      isActive: true,
    },
    update: {
      name: entry.name,
      category: entry.category,
      chapter: entry.chapter,
      block: entry.block,
      isCommon: entry.isCommon,
      isActive: true,
    },
  });
}

/**
 * Upserts a batch of ICD-10 codes sequentially
 *
 * @param db - Prisma client instance for the hospital database
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @param entries - Array of ICD-10 code entries to upsert
 * @returns Count of successfully upserted entries
 */
async function upsertBatch(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  entries: Icd10SeedEntry[],
): Promise<number> {
  let count = 0;

  for (const entry of entries) {
    await upsertIcd10Code(db, tenantId, entry);
    count++;
  }

  return count;
}

/**
 * Logs a summary of the seeded ICD-10 codes by chapter
 *
 * @param data - The ICD-10 seed data array
 */
function logSeedSummary(data: Icd10SeedEntry[]): void {
  const chapterCounts = new Map<string, number>();
  let commonCount = 0;

  for (const entry of data) {
    const current = chapterCounts.get(entry.chapter) ?? 0;
    chapterCounts.set(entry.chapter, current + 1);
    if (entry.isCommon) commonCount++;
  }

  console.log(`${LOG_PREFIX} 📊 Seed Summary:`);
  console.log(`${LOG_PREFIX}    Total codes: ${data.length}`);
  console.log(`${LOG_PREFIX}    Common codes (isCommon=true): ${commonCount}`);
  console.log(`${LOG_PREFIX}    Chapters covered: ${chapterCounts.size}`);

  for (const [chapter, count] of Array.from(chapterCounts.entries())) {
    console.log(`${LOG_PREFIX}    - ${chapter}: ${count} codes`);
  }
}

/**
 * Seeds ICD-10 codes for a specific tenant
 *
 * Inserts or updates ~250 ICD-10 codes commonly used in Indian OPD settings.
 * The operation is idempotent — existing codes are updated, new codes are created.
 * Codes are processed in batches to manage database load.
 *
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @throws {Error} If tenantId is empty or database connection fails
 *
 * @example
 * ```typescript
 * import { seedIcd10Codes } from './seeds/icd10-seed';
 *
 * await seedIcd10Codes('cmkc5w6kq000yv0u2r2yg94y4');
 * // [ICD-10 Seed] ✅ Seeded 250 ICD-10 codes for tenant: cmkc5w6kq000yv0u2r2yg94y4
 * ```
 */
export async function seedIcd10Codes(tenantId: string): Promise<void> {
  if (!tenantId.trim()) {
    throw new Error(`${LOG_PREFIX} tenantId is required and cannot be empty`);
  }

  console.log(`${LOG_PREFIX} Starting ICD-10 seed for tenant: ${tenantId}`);
  console.log(`${LOG_PREFIX} Total codes to seed: ${ICD10_SEED_DATA.length}`);

  const { db } = await getHospitalTenantContext(tenantId);

  let totalUpserted = 0;

  for (let i = 0; i < ICD10_SEED_DATA.length; i += UPSERT_BATCH_SIZE) {
    const batch = ICD10_SEED_DATA.slice(i, i + UPSERT_BATCH_SIZE);
    const batchNumber = Math.floor(i / UPSERT_BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(ICD10_SEED_DATA.length / UPSERT_BATCH_SIZE);

    const count = await upsertBatch(db, tenantId, batch);
    totalUpserted += count;

    console.log(
      `${LOG_PREFIX} ✓ Batch ${batchNumber}/${totalBatches} — ${count} codes upserted`,
    );
  }

  logSeedSummary(ICD10_SEED_DATA);
  console.log(
    `${LOG_PREFIX} ✅ Seeded ${totalUpserted} ICD-10 codes for tenant: ${tenantId}`,
  );
}

/**
 * CLI entry point for running the seed script directly
 *
 * Accepts tenantId from command line argument or SEED_TENANT_ID env variable.
 *
 * @example
 * ```bash
 * npx tsx apps/hospital/scripts/seed-icd10-codes.ts cmkc5w6kq000yv0u2r2yg94y4
 * # or
 * SEED_TENANT_ID=cmkc5w6kq000yv0u2r2yg94y4 npx tsx apps/hospital/scripts/seed-icd10-codes.ts
 * ```
 */
async function main(): Promise<void> {
  const tenantId = process.argv[2] ?? process.env.SEED_TENANT_ID;

  if (!tenantId) {
    console.error(`${LOG_PREFIX} ❌ Error: Tenant ID is required`);
    console.log("");
    console.log("Usage:");
    console.log(
      "  npx tsx apps/hospital/scripts/seed-icd10-codes.ts <tenant-id>",
    );
    console.log("");
    console.log("Or set the SEED_TENANT_ID environment variable:");
    console.log(
      "  SEED_TENANT_ID=<tenant-id> npx tsx apps/hospital/scripts/seed-icd10-codes.ts",
    );
    process.exit(1);
  }

  console.log("=".repeat(60));
  console.log("ICD-10 Code Seed Script — Indian OPD");
  console.log("=".repeat(60));

  try {
    await seedIcd10Codes(tenantId);
    console.log("=".repeat(60));
    console.log("Seed completed successfully!");
    console.log("=".repeat(60));
  } catch (error) {
    console.error(`${LOG_PREFIX} ❌ Seed failed:`, error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}
