/**
 * Prescription Repository Types & Mappers
 * Location: apps/hospital/services/opd/prescription/prescription.repository.types.ts
 *
 * Raw Prisma record shapes, data transfer types, and mapping functions
 * for the Prescription Repository. Extracted to keep the repository
 * file under the 300-line limit.
 *
 * @module PrescriptionRepositoryTypes
 */

import type {
  DrugSearchResult,
  InteractionEntry,
  PrescriptionResponse,
} from "./prescription.contract";
import {
  isOpdPrescriptionError,
  prescriptionDatabaseError,
} from "./prescription.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** ProviderFavorite type for medication favorites */
export const FAVORITE_TYPE_MEDICATION = "medication";

/** Severity mapping from Prisma DrugInteraction to contract severity */
const SEVERITY_MAP: Record<string, InteractionEntry["severity"]> = {
  MINOR: "low",
  MODERATE: "moderate",
  MAJOR: "high",
  CONTRAINDICATED: "severe",
};

// =============================================================================
// TYPES — Raw Prisma record shapes
// =============================================================================

/** Nullable string shorthand */
type NS = string | null;

/** Raw Prescription record from Prisma */
export interface RxRecord {
  id: string;
  prescriptionNumber: string;
  medicationName: string;
  genericName: NS;
  brandName: NS;
  dosage: string;
  dosageForm: string;
  route: string;
  frequency: string;
  frequencyCode: NS;
  duration: string;
  durationDays: number | null;
  quantity: number;
  quantityUnit: string;
  instructions: string;
  beforeFood: boolean | null;
  afterFood: boolean | null;
  drugSchedule: NS;
  hasInteractions: boolean;
  interactionSeverity: NS;
  substitutionAllowed: boolean;
  status: string;
  createdAt: Date;
}

/** Raw Medication record from Prisma */
export interface MedRecord {
  id: string;
  name: string;
  genericName: NS;
  brandName: NS;
  dosageForm: NS;
  strength: NS;
  drugSchedule: NS;
}

/** Raw DrugInteraction record from Prisma */
export interface InteractionRecord {
  drugA: { name: string };
  drugB: { name: string };
  severity: string;
  description: string;
}

/** Valid DrugSchedule enum values matching Prisma enum */
type DrugScheduleValue = "H" | "H1" | "X" | "GENERAL";

/** Data required to create a single Prescription record */
export interface CreatePrescriptionData {
  tenantId: string;
  patientId: string;
  medicalRecordId: string | null;
  prescriptionNumber: string;
  providerId: string;
  providerName: string;
  providerRegistrationNumber: string | null;
  medicationName: string;
  genericName: string | null;
  brandName: string | null;
  dosage: string;
  dosageForm: string;
  route: string;
  frequency: string;
  frequencyCode: string | null;
  duration: string;
  durationDays: number | null;
  quantity: number;
  quantityUnit: string;
  instructions: string;
  beforeFood: boolean | null;
  afterFood: boolean | null;
  substitutionAllowed: boolean;
  drugSchedule: DrugScheduleValue | null;
  hasInteractions: boolean;
  interactionWarnings: string | null;
  interactionSeverity: string | null;
}

// =============================================================================
// MAPPERS
// =============================================================================

/**
 * Maps a raw Prescription record to the contract PrescriptionResponse
 *
 * @param r - Raw Prisma Prescription record
 * @returns Mapped PrescriptionResponse
 */
export function toRxResponse(r: RxRecord): PrescriptionResponse {
  return {
    id: r.id,
    prescriptionNumber: r.prescriptionNumber,
    medicationName: r.medicationName,
    genericName: r.genericName,
    brandName: r.brandName,
    dosage: r.dosage,
    dosageForm: r.dosageForm,
    route: r.route,
    frequency: r.frequency,
    frequencyCode: r.frequencyCode,
    duration: r.duration,
    durationDays: r.durationDays,
    quantity: r.quantity,
    quantityUnit: r.quantityUnit,
    instructions: r.instructions,
    beforeFood: r.beforeFood,
    afterFood: r.afterFood,
    drugSchedule: r.drugSchedule,
    hasInteractions: r.hasInteractions,
    interactionSeverity: r.interactionSeverity,
    substitutionAllowed: r.substitutionAllowed,
    status: r.status,
    createdAt: r.createdAt,
  };
}

/**
 * Maps a raw Medication record to the contract DrugSearchResult
 *
 * @param r - Raw Prisma Medication record
 * @returns Mapped DrugSearchResult (isFavorite set by service layer)
 */
export function toDrugSearchResult(r: MedRecord): DrugSearchResult {
  return {
    id: r.id,
    medicationName: r.name,
    genericName: r.genericName,
    brandName: r.brandName,
    dosageForm: r.dosageForm ?? "other",
    defaultDosage: r.strength,
    defaultFrequency: null,
    defaultRoute: null,
    defaultDuration: null,
    drugSchedule: r.drugSchedule as DrugSearchResult["drugSchedule"],
    isFavorite: false,
  };
}

/**
 * Maps a raw DrugInteraction record to the contract InteractionEntry
 *
 * @param r - Raw Prisma DrugInteraction record with drug relations
 * @returns Mapped InteractionEntry with normalized severity
 */
export function toInteractionEntry(r: InteractionRecord): InteractionEntry {
  return {
    drug1: r.drugA.name,
    drug2: r.drugB.name,
    severity: SEVERITY_MAP[r.severity] ?? "moderate",
    description: r.description,
  };
}

/**
 * Wraps a repository operation with domain error handling
 *
 * @param operation - Name of the operation for error context
 * @param fn - Async function to execute
 * @returns Result of the function
 * @throws {OpdPrescriptionError} Re-throws domain errors, wraps others
 */
export async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isOpdPrescriptionError(error)) throw error;
    throw prescriptionDatabaseError(operation);
  }
}
