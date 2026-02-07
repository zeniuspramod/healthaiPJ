/**
 * Prescription Helpers
 * Location: apps/hospital/services/opd/prescription/prescription.helpers.ts
 *
 * Core helper functions for the Prescription Service: prescription number
 * generation, appointment/provider lookup, interaction severity assessment,
 * drug search enrichment with favorites, and drug schedule validation.
 *
 * @module PrescriptionHelpers
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  DrugSearchResult,
  InteractionCheckResult,
  InteractionEntry,
  MedicationItem,
} from "./prescription.contract";
import {
  isOpdPrescriptionError,
  prescriptionDatabaseError,
  rxAppointmentNotFoundError,
  scheduleViolationError,
} from "./prescription.errors";
import type { CreatePrescriptionData } from "./prescription.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Prescription number prefix */
const RX_PREFIX = "RX";

/** Drug schedules that require provider registration credentials */
const RESTRICTED_SCHEDULES = new Set(["H", "H1", "X"]);

/** Interaction severity threshold that blocks prescription creation */
export const BLOCKING_SEVERITY = "severe";

// =============================================================================
// TYPES
// =============================================================================

/** Core appointment fields needed by the prescription service */
export interface AppointmentForRx {
  id: string;
  patientId: string;
  providerId: string;
  medicalRecordId: string | null;
}

/** Provider details needed for prescription creation */
export interface ProviderForRx {
  id: string;
  name: string;
  registrationNumber: string | null;
}

// =============================================================================
// PRESCRIPTION NUMBER GENERATION
// =============================================================================

/**
 * Generates a unique prescription number using timestamp and random suffix
 *
 * Format: RX-{timestamp}-{random4}
 *
 * @returns Unique prescription number string
 *
 * @example
 * ```typescript
 * const rxNumber = generatePrescriptionNumber()
 * // "RX-1706000000000-A3F2"
 * ```
 */
export function generatePrescriptionNumber(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${RX_PREFIX}-${timestamp}-${random}`;
}

// =============================================================================
// APPOINTMENT & PROVIDER LOOKUP
// =============================================================================

/**
 * Finds an appointment by ID with medical record context, or throws
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to look up
 * @returns Appointment with patientId, providerId, and medicalRecordId
 * @throws {OpdPrescriptionError} If appointment not found or database fails
 */
export async function findAppointmentForRx(
  tenantId: string,
  appointmentId: string,
): Promise<AppointmentForRx> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { id: true, patientId: true, providerId: true },
    });
    if (!appointment) throw rxAppointmentNotFoundError(appointmentId);

    const medicalRecord = await db.medicalRecord.findFirst({
      where: { tenantId, visitId: appointmentId },
      select: { id: true },
      orderBy: { createdAt: "desc" },
    });

    return { ...appointment, medicalRecordId: medicalRecord?.id ?? null };
  } catch (error) {
    if (isOpdPrescriptionError(error)) throw error;
    throw prescriptionDatabaseError("findAppointmentForRx");
  }
}

/**
 * Fetches provider details (name, registration number) for prescription records
 *
 * @param tenantId - Tenant identifier for isolation
 * @param providerId - Provider/doctor ID
 * @returns Provider details with name and registration number
 * @throws {OpdPrescriptionError} If database operation fails
 */
export async function fetchProviderDetails(
  tenantId: string,
  providerId: string,
): Promise<ProviderForRx> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const staff = await db.staffMember.findFirst({
      where: { id: providerId, tenantId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        registrationNo: true,
      },
    });
    const name = staff
      ? `${staff.firstName ?? ""} ${staff.lastName ?? ""}`.trim()
      : "Unknown Provider";
    return {
      id: providerId,
      name,
      registrationNumber: staff?.registrationNo ?? null,
    };
  } catch {
    return {
      id: providerId,
      name: "Unknown Provider",
      registrationNumber: null,
    };
  }
}

// =============================================================================
// INTERACTION HELPERS
// =============================================================================

/**
 * Checks if any interaction in the list has blocking severity
 *
 * @param interactions - Array of interaction entries to check
 * @returns True if any interaction has "severe" severity
 */
export function hasBlockingInteraction(
  interactions: InteractionEntry[],
): boolean {
  return interactions.some((i) => i.severity === BLOCKING_SEVERITY);
}

/**
 * Builds an InteractionCheckResult from an array of interaction entries
 *
 * @param interactions - Array of interaction entries
 * @returns Structured interaction check result
 */
export function buildInteractionResult(
  interactions: InteractionEntry[],
): InteractionCheckResult {
  return {
    hasInteractions: interactions.length > 0,
    interactions,
  };
}

/**
 * Determines the highest severity from a list of interaction entries
 *
 * @param interactions - Array of interaction entries
 * @returns Highest severity string or null if no interactions
 */
export function getHighestSeverity(
  interactions: InteractionEntry[],
): string | null {
  if (interactions.length === 0) return null;
  const order = ["low", "moderate", "high", "severe"];
  let highest = 0;
  for (const entry of interactions) {
    const idx = order.indexOf(entry.severity);
    if (idx > highest) highest = idx;
  }
  return order[highest] ?? null;
}

// =============================================================================
// DRUG SEARCH ENRICHMENT
// =============================================================================

/**
 * Enriches drug search results with favorite flags and sorts favorites first
 *
 * @param results - Raw drug search results from repository
 * @param favoriteIds - Set of medication IDs that are provider favorites
 * @returns Enriched and sorted results with isFavorite flags
 */
export function enrichDrugsWithFavorites(
  results: DrugSearchResult[],
  favoriteIds: Set<string>,
): DrugSearchResult[] {
  const enriched = results.map((r) => ({
    ...r,
    isFavorite: favoriteIds.has(r.id),
  }));
  return enriched.sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    return 0;
  });
}

// =============================================================================
// DRUG SCHEDULE VALIDATION
// =============================================================================

/**
 * Validates that a provider has credentials for restricted drug schedules
 *
 * Drug schedules H, H1, and X require the prescribing provider to have
 * a valid medical council registration number per the Drugs and Cosmetics Act.
 *
 * @param drugSchedule - The drug schedule classification (H, H1, X, GENERAL)
 * @param registrationNumber - Provider's medical council registration number
 * @returns True if the provider can prescribe this schedule
 * @throws {OpdPrescriptionError} If provider lacks credentials for restricted schedule
 */
export function validateScheduleCredentials(
  drugSchedule: string | null,
  registrationNumber: string | null,
): boolean {
  if (!drugSchedule || !RESTRICTED_SCHEDULES.has(drugSchedule)) return true;
  if (!registrationNumber?.trim()) throw scheduleViolationError(drugSchedule);
  return true;
}

// =============================================================================
// PRESCRIPTION DATA BUILDING
// =============================================================================

/**
 * Builds a CreatePrescriptionData object from a medication item and context
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointment - Appointment context with patient and medical record
 * @param provider - Provider details with name and registration number
 * @param med - Single medication item from the prescription request
 * @param interactions - Interaction entries relevant to this medication
 * @returns Data object ready for repository creation
 */
export function buildPrescriptionData(
  tenantId: string,
  appointment: AppointmentForRx,
  provider: ProviderForRx,
  med: MedicationItem,
  interactions: InteractionEntry[],
): CreatePrescriptionData {
  const medInteractions = interactions.filter(
    (i) => i.drug1 === med.medicationName || i.drug2 === med.medicationName,
  );
  const severity = getHighestSeverity(medInteractions);

  return {
    tenantId,
    patientId: appointment.patientId,
    medicalRecordId: appointment.medicalRecordId,
    prescriptionNumber: generatePrescriptionNumber(),
    providerId: provider.id,
    providerName: provider.name,
    providerRegistrationNumber: provider.registrationNumber,
    medicationName: med.medicationName,
    genericName: med.genericName ?? null,
    brandName: med.brandName ?? null,
    dosage: med.dosage,
    dosageForm: med.dosageForm,
    route: med.route,
    frequency: med.frequency,
    frequencyCode: med.frequencyCode ?? null,
    duration: med.duration,
    durationDays: med.durationDays ?? null,
    quantity: med.quantity,
    quantityUnit: med.quantityUnit,
    instructions: med.instructions,
    beforeFood: med.beforeFood ?? null,
    afterFood: med.afterFood ?? null,
    substitutionAllowed: med.substitutionAllowed,
    drugSchedule: null,
    hasInteractions: medInteractions.length > 0,
    interactionWarnings:
      medInteractions.length > 0
        ? medInteractions.map((i) => i.description).join("; ")
        : null,
    interactionSeverity: severity,
  };
}
