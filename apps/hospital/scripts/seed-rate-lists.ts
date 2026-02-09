#!/usr/bin/env npx tsx
/**
 * Hospital Portal Rate List Seed Script
 *
 * Seeds standard rate lists with multi-tier pricing for different patient categories.
 * Includes consultation, diagnostic, procedure, and room charges.
 *
 * Usage:
 *   npx tsx scripts/seed-rate-lists.ts <tenantId>
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

interface RateListSeed {
  name: string;
  code: string;
  description: string;
  applicableFor: string[];
  priority: number;
  isDefault: boolean;
  items: RateListItemSeed[];
}

interface RateListItemSeed {
  serviceName: string;
  serviceCode: string;
  description?: string;
  basePrice: number;
  generalPrice?: number;
  semiPrivatePrice?: number;
  privatePrice?: number;
  deluxePrice?: number;
  superDeluxePrice?: number;
  icuPrice?: number;
  unit: string;
  quantity: number;
  isTaxable: boolean;
  gstRate: number;
  hsnCode?: string;
}

const EFFECTIVE_FROM = new Date("2026-01-01");

// Consultation Services
const CONSULTATION_ITEMS: RateListItemSeed[] = [
  {
    serviceName: "General Physician Consultation",
    serviceCode: "CONS_GEN_001",
    description: "Initial consultation with general physician",
    basePrice: 500,
    generalPrice: 500,
    semiPrivatePrice: 700,
    privatePrice: 1000,
    deluxePrice: 1500,
    superDeluxePrice: 2000,
    unit: "per_service",
    quantity: 1,
    isTaxable: false,
    gstRate: 0,
    hsnCode: "999311",
  },
  {
    serviceName: "Specialist Consultation",
    serviceCode: "CONS_SPEC_001",
    description: "Consultation with specialist doctor",
    basePrice: 1000,
    generalPrice: 1000,
    semiPrivatePrice: 1200,
    privatePrice: 1500,
    deluxePrice: 2000,
    superDeluxePrice: 2500,
    unit: "per_service",
    quantity: 1,
    isTaxable: false,
    gstRate: 0,
    hsnCode: "999311",
  },
  {
    serviceName: "Follow-up Consultation",
    serviceCode: "CONS_FOLLOWUP_001",
    description: "Follow-up visit within 15 days",
    basePrice: 300,
    generalPrice: 300,
    semiPrivatePrice: 400,
    privatePrice: 500,
    deluxePrice: 700,
    superDeluxePrice: 1000,
    unit: "per_service",
    quantity: 1,
    isTaxable: false,
    gstRate: 0,
    hsnCode: "999311",
  },
];

// Diagnostic Services
const DIAGNOSTIC_ITEMS: RateListItemSeed[] = [
  {
    serviceName: "Complete Blood Count (CBC)",
    serviceCode: "LAB_CBC_001",
    description: "Complete blood count with differential",
    basePrice: 300,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
  {
    serviceName: "Blood Sugar Fasting",
    serviceCode: "LAB_BSF_001",
    description: "Fasting blood glucose test",
    basePrice: 150,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
  {
    serviceName: "Lipid Profile",
    serviceCode: "LAB_LIPID_001",
    description: "Complete lipid panel",
    basePrice: 800,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
  {
    serviceName: "X-Ray Chest PA View",
    serviceCode: "RAD_XRAY_CHEST_001",
    description: "Chest X-ray posteroanterior view",
    basePrice: 400,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
  {
    serviceName: "Ultrasound Abdomen",
    serviceCode: "RAD_USG_ABD_001",
    description: "Abdominal ultrasound scan",
    basePrice: 1200,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
  {
    serviceName: "ECG",
    serviceCode: "CARD_ECG_001",
    description: "12-lead electrocardiogram",
    basePrice: 300,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 5,
    hsnCode: "998391",
  },
];

// Procedure Services
const PROCEDURE_ITEMS: RateListItemSeed[] = [
  {
    serviceName: "Dressing - Minor",
    serviceCode: "PROC_DRESS_MIN_001",
    description: "Minor wound dressing",
    basePrice: 200,
    generalPrice: 200,
    semiPrivatePrice: 250,
    privatePrice: 300,
    deluxePrice: 400,
    superDeluxePrice: 500,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999312",
  },
  {
    serviceName: "Suturing - Simple",
    serviceCode: "PROC_SUTURE_001",
    description: "Simple wound suturing",
    basePrice: 1000,
    generalPrice: 1000,
    semiPrivatePrice: 1200,
    privatePrice: 1500,
    deluxePrice: 2000,
    superDeluxePrice: 2500,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999312",
  },
  {
    serviceName: "IV Cannulation",
    serviceCode: "PROC_IV_001",
    description: "Intravenous cannula insertion",
    basePrice: 300,
    unit: "per_service",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999312",
  },
];

// Room Charges
const ROOM_ITEMS: RateListItemSeed[] = [
  {
    serviceName: "General Ward Bed",
    serviceCode: "ROOM_GEN_001",
    description: "General ward bed per day",
    basePrice: 1000,
    generalPrice: 1000,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
  {
    serviceName: "Semi-Private Room",
    serviceCode: "ROOM_SEMI_001",
    description: "Semi-private room per day",
    basePrice: 2000,
    semiPrivatePrice: 2000,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
  {
    serviceName: "Private Room",
    serviceCode: "ROOM_PVT_001",
    description: "Private room per day",
    basePrice: 3500,
    privatePrice: 3500,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
  {
    serviceName: "Deluxe Room",
    serviceCode: "ROOM_DLX_001",
    description: "Deluxe room per day",
    basePrice: 5000,
    deluxePrice: 5000,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
  {
    serviceName: "Super Deluxe Room",
    serviceCode: "ROOM_SDLX_001",
    description: "Super deluxe room per day",
    basePrice: 7500,
    superDeluxePrice: 7500,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
  {
    serviceName: "ICU Bed",
    serviceCode: "ROOM_ICU_001",
    description: "ICU bed per day",
    basePrice: 5000,
    icuPrice: 5000,
    unit: "per_day",
    quantity: 1,
    isTaxable: true,
    gstRate: 12,
    hsnCode: "999611",
  },
];

// Rate Lists
const RATE_LISTS: RateListSeed[] = [
  {
    name: "Standard Rate List",
    code: "STANDARD_2026",
    description:
      "Standard hospital rate list for general patients effective from January 2026",
    applicableFor: ["general"],
    priority: 1,
    isDefault: true,
    items: [
      ...CONSULTATION_ITEMS,
      ...DIAGNOSTIC_ITEMS,
      ...PROCEDURE_ITEMS,
      ...ROOM_ITEMS,
    ],
  },
  {
    name: "Insurance Rate List",
    code: "INSURANCE_2026",
    description:
      "Discounted rate list for insurance patients with 10% reduction",
    applicableFor: ["insurance"],
    priority: 2,
    isDefault: false,
    items: [
      ...CONSULTATION_ITEMS.map((item) => ({
        ...item,
        serviceCode: `${item.serviceCode}_INS`,
        basePrice: item.basePrice * 0.9,
        generalPrice: item.generalPrice ? item.generalPrice * 0.9 : undefined,
        semiPrivatePrice: item.semiPrivatePrice
          ? item.semiPrivatePrice * 0.9
          : undefined,
        privatePrice: item.privatePrice ? item.privatePrice * 0.9 : undefined,
        deluxePrice: item.deluxePrice ? item.deluxePrice * 0.9 : undefined,
        superDeluxePrice: item.superDeluxePrice
          ? item.superDeluxePrice * 0.9
          : undefined,
      })),
      ...DIAGNOSTIC_ITEMS.map((item) => ({
        ...item,
        serviceCode: `${item.serviceCode}_INS`,
        basePrice: item.basePrice * 0.9,
      })),
    ],
  },
  {
    name: "Corporate Rate List",
    code: "CORPORATE_2026",
    description: "Corporate rate list for tie-up companies with 15% discount",
    applicableFor: ["corporate"],
    priority: 3,
    isDefault: false,
    items: [
      ...CONSULTATION_ITEMS.map((item) => ({
        ...item,
        serviceCode: `${item.serviceCode}_CORP`,
        basePrice: item.basePrice * 0.85,
        generalPrice: item.generalPrice ? item.generalPrice * 0.85 : undefined,
        semiPrivatePrice: item.semiPrivatePrice
          ? item.semiPrivatePrice * 0.85
          : undefined,
        privatePrice: item.privatePrice ? item.privatePrice * 0.85 : undefined,
        deluxePrice: item.deluxePrice ? item.deluxePrice * 0.85 : undefined,
        superDeluxePrice: item.superDeluxePrice
          ? item.superDeluxePrice * 0.85
          : undefined,
      })),
      ...DIAGNOSTIC_ITEMS.map((item) => ({
        ...item,
        serviceCode: `${item.serviceCode}_CORP`,
        basePrice: item.basePrice * 0.85,
      })),
    ],
  },
];

// =============================================================================
// SEED FUNCTION
// =============================================================================

async function seedRateLists(tenantId: string): Promise<void> {
  console.log(`[Rate List Seed] Starting for tenant: ${tenantId}`);
  const { db } = await getHospitalTenantContext(tenantId);

  let createdLists = 0;
  let createdItems = 0;
  let skippedLists = 0;

  for (const rateList of RATE_LISTS) {
    const existing = await db.rateList.findUnique({
      where: { tenantId_code: { tenantId, code: rateList.code } },
    });

    if (existing) {
      console.log(`   ⏭️  ${rateList.code} — already exists`);
      skippedLists++;
      continue;
    }

    const created = await db.rateList.create({
      data: {
        tenantId,
        name: rateList.name,
        code: rateList.code,
        description: rateList.description,
        applicableFor: rateList.applicableFor,
        priority: rateList.priority,
        effectiveFrom: EFFECTIVE_FROM,
        isDefault: rateList.isDefault,
        isActive: true,
        items: {
          create: rateList.items.map((item) => ({
            tenantId,
            serviceName: item.serviceName,
            serviceCode: item.serviceCode,
            description: item.description,
            basePrice: item.basePrice,
            generalPrice: item.generalPrice,
            semiPrivatePrice: item.semiPrivatePrice,
            privatePrice: item.privatePrice,
            deluxePrice: item.deluxePrice,
            superDeluxePrice: item.superDeluxePrice,
            icuPrice: item.icuPrice,
            unit: item.unit,
            quantity: item.quantity,
            isTaxable: item.isTaxable,
            gstRate: item.gstRate,
            hsnCode: item.hsnCode,
            isActive: true,
          })),
        },
      },
      include: { items: true },
    });

    console.log(
      `   ✅ ${rateList.name} (${rateList.code}) — ${created.items.length} items`,
    );
    createdLists++;
    createdItems += created.items.length;
  }

  console.log(
    `\n[Rate List Seed] Done — ${createdLists} lists created with ${createdItems} items, ${skippedLists} skipped`,
  );
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  if (!tenantId) {
    console.error("Usage: npx tsx scripts/seed-rate-lists.ts <tenantId>");
    process.exit(1);
  }

  try {
    await seedRateLists(tenantId);
  } catch (error) {
    console.error("[Rate List Seed] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
