/**
 * Clinical Template Seed Script for Indian OPD
 *
 * Seeds default clinical templates (chief complaints, examination checklists,
 * and investigation panels) into the ClinicalTemplate model. The script is
 * idempotent — it uses upsert by [tenantId, templateType, code] unique
 * constraint so it can be run multiple times safely.
 *
 * All templates are seeded as system templates (isSystem=true, providerId=null)
 * so they are available to all providers in the tenant.
 *
 * Usage (CLI):
 *   npx tsx apps/hospital/scripts/seed-clinical-templates.ts <tenant-id>
 *
 * Usage (programmatic):
 *   import { seedClinicalTemplates } from './scripts/seed-clinical-templates';
 *   await seedClinicalTemplates('my-tenant-id');
 *
 * @module clinical-templates-seed
 */

import { getHospitalTenantContext } from "@healthai/database";
import {
  CLINICAL_TEMPLATE_SEED_DATA,
  type ClinicalTemplateSeedEntry,
} from "./clinical-templates.data";

/** Batch size for upsert operations to avoid overwhelming the database */
const UPSERT_BATCH_SIZE = 10;

/** Log prefix for consistent console output */
const LOG_PREFIX = "[Clinical Templates Seed]";

/**
 * Upserts a single clinical template entry for a tenant
 *
 * @param db - Prisma client instance for the hospital database
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @param entry - Clinical template data to upsert
 *
 * @example
 * ```typescript
 * await upsertTemplate(db, 'tenant-123', {
 *   templateType: 'complaint',
 *   name: 'Fever',
 *   code: 'complaint-fever',
 *   category: 'general',
 *   content: { subjective: '...', objective: '...' },
 *   sortOrder: 0,
 * });
 * ```
 */
async function upsertTemplate(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  entry: ClinicalTemplateSeedEntry,
): Promise<void> {
  await db.clinicalTemplate.upsert({
    where: {
      tenantId_templateType_code: {
        tenantId,
        templateType: entry.templateType,
        code: entry.code,
      },
    },
    create: {
      tenantId,
      templateType: entry.templateType,
      name: entry.name,
      code: entry.code,
      category: entry.category,
      content: entry.content as object,
      providerId: null,
      isSystem: true,
      isActive: true,
      sortOrder: entry.sortOrder,
    },
    update: {
      name: entry.name,
      category: entry.category,
      content: entry.content as object,
      isSystem: true,
      isActive: true,
      sortOrder: entry.sortOrder,
    },
  });
}

/**
 * Upserts a batch of clinical templates sequentially
 *
 * @param db - Prisma client instance for the hospital database
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @param entries - Array of clinical template entries to upsert
 * @returns Count of successfully upserted entries
 */
async function upsertBatch(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  entries: ClinicalTemplateSeedEntry[],
): Promise<number> {
  let count = 0;

  for (const entry of entries) {
    await upsertTemplate(db, tenantId, entry);
    count++;
  }

  return count;
}

/**
 * Logs a summary of the seeded clinical templates by type
 *
 * @param data - The clinical template seed data array
 */
function logSeedSummary(data: ClinicalTemplateSeedEntry[]): void {
  const typeCounts = new Map<string, number>();

  for (const entry of data) {
    const current = typeCounts.get(entry.templateType) ?? 0;
    typeCounts.set(entry.templateType, current + 1);
  }

  console.log(`${LOG_PREFIX} 📊 Seed Summary:`);
  console.log(`${LOG_PREFIX}    Total templates: ${data.length}`);

  const typeEntries = Array.from(typeCounts.entries());
  for (const [templateType, count] of typeEntries) {
    console.log(`${LOG_PREFIX}    - ${templateType}: ${count} templates`);
  }
}

/**
 * Seeds clinical templates for a specific tenant
 *
 * Inserts or updates 16 clinical templates (8 complaints, 5 examinations,
 * 3 investigation panels) commonly used in Indian OPD settings. The operation
 * is idempotent — existing templates are updated, new templates are created.
 * Templates are processed in batches to manage database load.
 *
 * @param tenantId - Tenant identifier for multi-tenant isolation
 * @throws {Error} If tenantId is empty or database connection fails
 *
 * @example
 * ```typescript
 * import { seedClinicalTemplates } from './scripts/seed-clinical-templates';
 *
 * await seedClinicalTemplates('cmkc5w6kq000yv0u2r2yg94y4');
 * // [Clinical Templates Seed] ✅ Seeded 16 templates for tenant: cmkc5w6kq000yv0u2r2yg94y4
 * ```
 */
export async function seedClinicalTemplates(tenantId: string): Promise<void> {
  if (!tenantId.trim()) {
    throw new Error(`${LOG_PREFIX} tenantId is required and cannot be empty`);
  }

  console.log(
    `${LOG_PREFIX} Starting clinical template seed for tenant: ${tenantId}`,
  );
  console.log(
    `${LOG_PREFIX} Total templates to seed: ${CLINICAL_TEMPLATE_SEED_DATA.length}`,
  );

  const { db } = await getHospitalTenantContext(tenantId);

  let totalUpserted = 0;
  const totalBatches = Math.ceil(
    CLINICAL_TEMPLATE_SEED_DATA.length / UPSERT_BATCH_SIZE,
  );

  for (
    let i = 0;
    i < CLINICAL_TEMPLATE_SEED_DATA.length;
    i += UPSERT_BATCH_SIZE
  ) {
    const batch = CLINICAL_TEMPLATE_SEED_DATA.slice(i, i + UPSERT_BATCH_SIZE);
    const batchNumber = Math.floor(i / UPSERT_BATCH_SIZE) + 1;

    const count = await upsertBatch(db, tenantId, batch);
    totalUpserted += count;

    console.log(
      `${LOG_PREFIX} ✓ Batch ${batchNumber}/${totalBatches} — ${count} templates upserted`,
    );
  }

  logSeedSummary(CLINICAL_TEMPLATE_SEED_DATA);
  console.log(
    `${LOG_PREFIX} ✅ Seeded ${totalUpserted} templates for tenant: ${tenantId}`,
  );
}

/**
 * CLI entry point for running the seed script directly
 *
 * Accepts tenantId from command line argument or SEED_TENANT_ID env variable.
 *
 * @example
 * ```bash
 * npx tsx apps/hospital/scripts/seed-clinical-templates.ts cmkc5w6kq000yv0u2r2yg94y4
 * # or
 * SEED_TENANT_ID=cmkc5w6kq000yv0u2r2yg94y4 npx tsx apps/hospital/scripts/seed-clinical-templates.ts
 * ```
 */
async function main(): Promise<void> {
  const tenantId = process.argv[2] ?? process.env.SEED_TENANT_ID;

  if (!tenantId) {
    console.error(`${LOG_PREFIX} ❌ Error: Tenant ID is required`);
    console.log("");
    console.log("Usage:");
    console.log(
      "  npx tsx apps/hospital/scripts/seed-clinical-templates.ts <tenant-id>",
    );
    console.log("");
    console.log("Or set the SEED_TENANT_ID environment variable:");
    console.log(
      "  SEED_TENANT_ID=<tenant-id> npx tsx apps/hospital/scripts/seed-clinical-templates.ts",
    );
    process.exit(1);
  }

  console.log("=".repeat(60));
  console.log("Clinical Template Seed Script — Indian OPD");
  console.log("=".repeat(60));

  try {
    await seedClinicalTemplates(tenantId);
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
