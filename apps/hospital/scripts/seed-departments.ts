#!/usr/bin/env npx tsx
/**
 * Hospital Portal Department Seed Script
 *
 * Seeds standard hospital departments covering clinical, diagnostic,
 * administrative, and support functions.
 *
 * Usage:
 *   npx tsx scripts/seed-departments.ts <tenantId>
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

interface DepartmentSeed {
  name: string;
  code: string;
  description: string;
  phone?: string;
  email?: string;
  location?: string;
}

const DEPARTMENTS: DepartmentSeed[] = [
  // Clinical Departments
  {
    name: "General Medicine",
    code: "GEN_MED",
    description: "Primary care and internal medicine for adult patients",
    location: "Building A, Ground Floor",
  },
  {
    name: "Cardiology",
    code: "CARD",
    description: "Diagnosis and treatment of heart and cardiovascular diseases",
    location: "Building A, 2nd Floor",
  },
  {
    name: "Orthopedics",
    code: "ORTHO",
    description: "Musculoskeletal system — bones, joints, ligaments, tendons",
    location: "Building B, 1st Floor",
  },
  {
    name: "Pediatrics",
    code: "PED",
    description: "Medical care for infants, children, and adolescents",
    location: "Building A, 3rd Floor",
  },
  {
    name: "Obstetrics & Gynecology",
    code: "OBGYN",
    description: "Women's health, pregnancy, and childbirth",
    location: "Building C, 1st Floor",
  },
  {
    name: "Neurology",
    code: "NEURO",
    description:
      "Disorders of the nervous system including brain and spinal cord",
    location: "Building A, 4th Floor",
  },
  {
    name: "Dermatology",
    code: "DERM",
    description: "Skin, hair, and nail conditions",
    location: "Building B, Ground Floor",
  },
  {
    name: "ENT",
    code: "ENT",
    description: "Ear, nose, and throat disorders",
    location: "Building B, 2nd Floor",
  },
  {
    name: "Ophthalmology",
    code: "OPTH",
    description: "Eye care and vision disorders",
    location: "Building B, 2nd Floor",
  },
  // Emergency & Critical Care
  {
    name: "Emergency",
    code: "EMER",
    description: "24/7 emergency and trauma care",
    location: "Building A, Ground Floor — Main Entrance",
  },
  {
    name: "Intensive Care Unit",
    code: "ICU",
    description:
      "Critical care for seriously ill patients requiring close monitoring",
    location: "Building A, 1st Floor",
  },
  // Surgical
  {
    name: "General Surgery",
    code: "GEN_SURG",
    description:
      "Surgical procedures for abdominal, breast, and soft tissue conditions",
    location: "Building C, 2nd Floor",
  },
  // Diagnostic & Support
  {
    name: "Radiology",
    code: "RAD",
    description: "Medical imaging — X-ray, CT, MRI, ultrasound",
    location: "Building A, Basement",
  },
  {
    name: "Pathology & Laboratory",
    code: "PATH_LAB",
    description: "Clinical laboratory testing and diagnostics",
    location: "Building A, Basement",
  },
  {
    name: "Pharmacy",
    code: "PHARM",
    description: "Medication dispensing and pharmaceutical services",
    location: "Building A, Ground Floor",
  },
  // Administrative
  {
    name: "Administration",
    code: "ADMIN",
    description: "Hospital administration, HR, and management",
    location: "Building D, 1st Floor",
  },
  {
    name: "Billing & Accounts",
    code: "BILLING",
    description: "Patient billing, insurance claims, and financial operations",
    location: "Building A, Ground Floor",
  },
  {
    name: "Reception & Registration",
    code: "RECEPTION",
    description:
      "Patient registration, appointments, and front desk operations",
    location: "Building A, Ground Floor — Lobby",
  },
];

// =============================================================================
// SEED FUNCTION
// =============================================================================

async function seedDepartments(tenantId: string): Promise<void> {
  console.log(`[Department Seed] Starting for tenant: ${tenantId}`);
  const { db } = await getHospitalTenantContext(tenantId);

  let created = 0;
  let skipped = 0;

  for (const dept of DEPARTMENTS) {
    const existing = await db.department.findUnique({
      where: { tenantId_code: { tenantId, code: dept.code } },
    });

    if (existing) {
      console.log(`   ⏭️  ${dept.code} — already exists`);
      skipped++;
      continue;
    }

    await db.department.create({
      data: {
        tenantId,
        name: dept.name,
        code: dept.code,
        description: dept.description,
        phone: dept.phone,
        email: dept.email,
        location: dept.location,
        isActive: true,
      },
    });

    console.log(`   ✅ ${dept.name} (${dept.code})`);
    created++;
  }

  console.log(
    `\n[Department Seed] Done — ${created} created, ${skipped} skipped`,
  );
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  if (!tenantId) {
    console.error("Usage: npx tsx scripts/seed-departments.ts <tenantId>");
    process.exit(1);
  }

  try {
    await seedDepartments(tenantId);
  } catch (error) {
    console.error("[Department Seed] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
