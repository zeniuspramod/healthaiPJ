#!/usr/bin/env npx tsx
/**
 * Hospital Portal Shift Seed Script
 *
 * Seeds standard hospital shift schedules covering morning, evening, night,
 * and 24-hour rotational shifts for different departments.
 *
 * Usage:
 *   npx tsx scripts/seed-shifts.ts <tenantId>
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

const SHIFT_TYPE_REGULAR = "regular";
const SHIFT_TYPE_ROTATIONAL = "rotational";
const SHIFT_TYPE_ON_CALL = "on_call";

const ALL_WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];
const WEEKDAYS_ONLY = ["monday", "tuesday", "wednesday", "thursday", "friday"];

// =============================================================================
// TYPES
// =============================================================================

interface ShiftSeed {
  name: string;
  code: string;
  description: string;
  startTime: string;
  endTime: string;
  duration: number;
  shiftType: string;
  daysOfWeek: string[];
}

// =============================================================================
// SHIFT DEFINITIONS
// =============================================================================

const SHIFTS: ShiftSeed[] = [
  // Standard 8-hour shifts
  {
    name: "Morning Shift",
    code: "MOR",
    description: "Standard morning shift for general hospital operations",
    startTime: "08:00",
    endTime: "16:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "Evening Shift",
    code: "EVE",
    description: "Standard evening shift for general hospital operations",
    startTime: "16:00",
    endTime: "00:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "Night Shift",
    code: "NIG",
    description: "Standard night shift for 24/7 departments",
    startTime: "00:00",
    endTime: "08:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  // 12-hour shifts (common for nursing and emergency)
  {
    name: "Day Shift (12hr)",
    code: "DAY_12",
    description: "12-hour day shift for nursing and emergency departments",
    startTime: "07:00",
    endTime: "19:00",
    duration: 12,
    shiftType: SHIFT_TYPE_ROTATIONAL,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "Night Shift (12hr)",
    code: "NIG_12",
    description: "12-hour night shift for nursing and emergency departments",
    startTime: "19:00",
    endTime: "07:00",
    duration: 12,
    shiftType: SHIFT_TYPE_ROTATIONAL,
    daysOfWeek: ALL_WEEKDAYS,
  },
  // General/Flexible shifts
  {
    name: "General Shift",
    code: "GEN",
    description: "Flexible general shift for administrative and support staff",
    startTime: "09:00",
    endTime: "17:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: WEEKDAYS_ONLY,
  },
  // On-call shifts
  {
    name: "On-Call (24hr)",
    code: "ON_CALL_24",
    description: "24-hour on-call shift for senior doctors and specialists",
    startTime: "00:00",
    endTime: "23:59",
    duration: 24,
    shiftType: SHIFT_TYPE_ON_CALL,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "On-Call (Weekend)",
    code: "ON_CALL_WE",
    description: "Weekend on-call shift for emergency coverage",
    startTime: "00:00",
    endTime: "23:59",
    duration: 24,
    shiftType: SHIFT_TYPE_ON_CALL,
    daysOfWeek: ["saturday", "sunday"],
  },
  // Emergency department specific
  {
    name: "Emergency Morning",
    code: "EMER_MOR",
    description: "Emergency department morning shift with overlap",
    startTime: "06:00",
    endTime: "14:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "Emergency Evening",
    code: "EMER_EVE",
    description: "Emergency department evening shift with overlap",
    startTime: "14:00",
    endTime: "22:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "Emergency Night",
    code: "EMER_NIG",
    description: "Emergency department night shift with overlap",
    startTime: "22:00",
    endTime: "06:00",
    duration: 8,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: ALL_WEEKDAYS,
  },
  // ICU/Critical care (12-hour rotational)
  {
    name: "ICU Day Shift",
    code: "ICU_DAY",
    description: "ICU day shift with continuous patient monitoring",
    startTime: "07:00",
    endTime: "19:00",
    duration: 12,
    shiftType: SHIFT_TYPE_ROTATIONAL,
    daysOfWeek: ALL_WEEKDAYS,
  },
  {
    name: "ICU Night Shift",
    code: "ICU_NIG",
    description: "ICU night shift with continuous patient monitoring",
    startTime: "19:00",
    endTime: "07:00",
    duration: 12,
    shiftType: SHIFT_TYPE_ROTATIONAL,
    daysOfWeek: ALL_WEEKDAYS,
  },
  // OPD/Clinic hours
  {
    name: "OPD Morning",
    code: "OPD_MOR",
    description: "Outpatient department morning consultation hours",
    startTime: "09:00",
    endTime: "13:00",
    duration: 4,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: WEEKDAYS_ONLY,
  },
  {
    name: "OPD Evening",
    code: "OPD_EVE",
    description: "Outpatient department evening consultation hours",
    startTime: "17:00",
    endTime: "21:00",
    duration: 4,
    shiftType: SHIFT_TYPE_REGULAR,
    daysOfWeek: WEEKDAYS_ONLY,
  },
];

// =============================================================================
// SEED FUNCTION
// =============================================================================

async function seedShifts(tenantId: string): Promise<void> {
  console.log(`[Shift Seed] Starting for tenant: ${tenantId}`);
  const { db } = await getHospitalTenantContext(tenantId);

  let created = 0;
  let skipped = 0;

  for (const shift of SHIFTS) {
    const existing = await db.shift.findFirst({
      where: { tenantId, code: shift.code },
    });

    if (existing) {
      console.log(`   ⏭️  ${shift.code} — already exists`);
      skipped++;
      continue;
    }

    await db.shift.create({
      data: {
        tenantId,
        name: shift.name,
        code: shift.code,
        description: shift.description,
        startTime: shift.startTime,
        endTime: shift.endTime,
        duration: shift.duration,
        shiftType: shift.shiftType,
        daysOfWeek: shift.daysOfWeek,
        isActive: true,
      },
    });

    console.log(`   ✅ ${shift.name} (${shift.code})`);
    created++;
  }

  console.log(`\n[Shift Seed] Done — ${created} created, ${skipped} skipped`);
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  if (!tenantId) {
    console.error("Usage: npx tsx scripts/seed-shifts.ts <tenantId>");
    process.exit(1);
  }

  try {
    await seedShifts(tenantId);
  } catch (error) {
    console.error("[Shift Seed] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
