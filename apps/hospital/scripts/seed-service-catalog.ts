#!/usr/bin/env npx tsx
/**
 * Hospital Portal Service Catalog Seed Script
 *
 * Seeds standard service categories with HSN codes and GST rates
 * for Indian hospital billing compliance.
 *
 * Usage:
 *   npx tsx scripts/seed-service-catalog.ts <tenantId>
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

interface ServiceCategorySeed {
  name: string;
  code: string;
  description: string;
  hsnCode?: string;
  gstRate: number;
  isTaxable: boolean;
  taxCategory: string;
  children?: Omit<ServiceCategorySeed, "children">[];
}

const SERVICE_CATEGORIES: ServiceCategorySeed[] = [
  {
    name: "Consultation",
    code: "CONSULT",
    description: "Doctor consultation and clinical advisory services",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "OPD Consultation",
        code: "CONSULT_OPD",
        description: "Outpatient department consultations",
        hsnCode: "99931",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Specialist Consultation",
        code: "CONSULT_SPEC",
        description: "Specialist and super-specialist consultations",
        hsnCode: "99931",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Telemedicine",
        code: "CONSULT_TELE",
        description: "Remote video/audio consultations",
        hsnCode: "99931",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Follow-up",
        code: "CONSULT_FOLLOWUP",
        description: "Follow-up visits within treatment plan",
        hsnCode: "99931",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Diagnostics",
    code: "DIAG",
    description: "Laboratory tests and diagnostic investigations",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "Blood Tests",
        code: "DIAG_BLOOD",
        description: "Hematology, biochemistry, and serology tests",
        hsnCode: "99932",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Urine Tests",
        code: "DIAG_URINE",
        description: "Urinalysis and urine culture tests",
        hsnCode: "99932",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Microbiology",
        code: "DIAG_MICRO",
        description: "Culture and sensitivity tests",
        hsnCode: "99932",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Imaging",
    code: "IMAGING",
    description: "Radiology and medical imaging services",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "X-Ray",
        code: "IMG_XRAY",
        description: "Plain radiography",
        hsnCode: "99933",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Ultrasound",
        code: "IMG_USG",
        description: "Ultrasonography and Doppler studies",
        hsnCode: "99933",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "CT Scan",
        code: "IMG_CT",
        description: "Computed tomography scans",
        hsnCode: "99933",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "MRI",
        code: "IMG_MRI",
        description: "Magnetic resonance imaging",
        hsnCode: "99933",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "ECG",
        code: "IMG_ECG",
        description: "Electrocardiogram",
        hsnCode: "99933",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Procedures",
    code: "PROC",
    description: "Minor and major medical procedures",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "Minor Procedures",
        code: "PROC_MINOR",
        description: "Wound suturing, dressing, injections, biopsies",
        hsnCode: "99934",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Major Procedures",
        code: "PROC_MAJOR",
        description: "Endoscopy, catheterization, dialysis",
        hsnCode: "99934",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Surgery",
    code: "SURG",
    description: "Surgical operations and related services",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "General Surgery",
        code: "SURG_GEN",
        description: "Appendectomy, hernia repair, cholecystectomy",
        hsnCode: "99935",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Orthopedic Surgery",
        code: "SURG_ORTHO",
        description: "Fracture fixation, joint replacement",
        hsnCode: "99935",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Cardiac Surgery",
        code: "SURG_CARD",
        description: "CABG, valve replacement, angioplasty",
        hsnCode: "99935",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Room Charges",
    code: "ROOM",
    description: "Inpatient room and bed charges",
    hsnCode: "9963",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
    children: [
      {
        name: "General Ward",
        code: "ROOM_GEN",
        description: "Multi-bed general ward",
        hsnCode: "99631",
        gstRate: 12,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Semi-Private Room",
        code: "ROOM_SEMI",
        description: "Two-bed semi-private room",
        hsnCode: "99631",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "Private Room",
        code: "ROOM_PVT",
        description: "Single-bed private room with attached bathroom",
        hsnCode: "99631",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
      {
        name: "ICU",
        code: "ROOM_ICU",
        description: "Intensive care unit bed charges",
        hsnCode: "99631",
        gstRate: 18,
        isTaxable: true,
        taxCategory: "services",
      },
    ],
  },
  {
    name: "Pharmacy",
    code: "PHARMA",
    description: "Medicines and pharmaceutical products",
    hsnCode: "3004",
    gstRate: 12,
    isTaxable: true,
    taxCategory: "goods",
  },
  {
    name: "Nursing & Care",
    code: "NURSING",
    description: "Nursing services and patient care charges",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
  },
  {
    name: "Emergency Services",
    code: "EMERGENCY",
    description: "Emergency room and trauma care charges",
    hsnCode: "9993",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
  },
  {
    name: "Ambulance",
    code: "AMBULANCE",
    description: "Ambulance and patient transport services",
    hsnCode: "9966",
    gstRate: 18,
    isTaxable: true,
    taxCategory: "services",
  },
];

// =============================================================================
// SEED FUNCTION
// =============================================================================

async function seedServiceCategories(tenantId: string): Promise<void> {
  console.log(`[Service Catalog Seed] Starting for tenant: ${tenantId}`);
  const { db } = await getHospitalTenantContext(tenantId);

  let created = 0;
  let skipped = 0;

  for (const category of SERVICE_CATEGORIES) {
    const parentId = await upsertCategory(db, tenantId, category, null, 1);
    if (parentId === null) {
      skipped++;
    } else {
      created++;
    }

    if (category.children) {
      for (const child of category.children) {
        const childId = await upsertCategory(db, tenantId, child, parentId, 2);
        if (childId === null) {
          skipped++;
        } else {
          created++;
        }
      }
    }
  }

  console.log(
    `\n[Service Catalog Seed] Done — ${created} created, ${skipped} skipped`,
  );
}

async function upsertCategory(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  data: Omit<ServiceCategorySeed, "children">,
  parentCategoryId: string | null,
  level: number,
): Promise<string | null> {
  const existing = await db.serviceCategory.findUnique({
    where: { tenantId_code: { tenantId, code: data.code } },
  });

  if (existing) {
    console.log(`   ⏭️  ${data.code} — already exists`);
    return existing.id;
  }

  const record = await db.serviceCategory.create({
    data: {
      tenantId,
      name: data.name,
      code: data.code,
      description: data.description,
      parentCategoryId,
      level,
      hsnCode: data.hsnCode,
      gstRate: data.gstRate,
      isTaxable: data.isTaxable,
      taxCategory: data.taxCategory,
      isActive: true,
    },
  });

  console.log(`   ✅ ${data.name} (${data.code})`);
  return record.id;
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  if (!tenantId) {
    console.error("Usage: npx tsx scripts/seed-service-catalog.ts <tenantId>");
    process.exit(1);
  }

  try {
    await seedServiceCategories(tenantId);
  } catch (error) {
    console.error("[Service Catalog Seed] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
