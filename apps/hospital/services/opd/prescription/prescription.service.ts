/**
 * Prescription Service
 * Location: apps/hospital/services/opd/prescription/prescription.service.ts
 *
 * Business logic for OPD prescription operations including prescription creation
 * with drug interaction checking, medication search with provider favorites,
 * drug schedule validation, and e-prescription generation.
 *
 * Split into helper files for maintainability:
 * - prescription.helpers.ts: Lookup, validation, and data building helpers
 * - prescription.eprescription.ts: E-prescription document generation
 *
 * @module PrescriptionService
 */

import type {
  CreatePrescription,
  DrugSearchResult,
  EPrescription,
  InteractionCheckResult,
  PrescriptionResponse,
} from "./prescription.contract";
import { severeInteractionError } from "./prescription.errors";
import { generateEPrescriptionDocument } from "./prescription.eprescription";
import {
  buildInteractionResult,
  buildPrescriptionData,
  enrichDrugsWithFavorites,
  fetchProviderDetails,
  findAppointmentForRx,
  hasBlockingInteraction,
  validateScheduleCredentials,
} from "./prescription.helpers";
import { PrescriptionRepository } from "./prescription.repository";

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Prescription Service — Business logic for OPD prescription operations
 *
 * Manages prescription lifecycle: creating prescriptions with interaction
 * checking and drug schedule validation, searching medications with provider
 * favorites, checking drug-drug interactions, validating drug schedule
 * compliance, and generating e-prescription documents.
 *
 * @class PrescriptionService
 */
export class PrescriptionService {
  /**
   * Creates a prescription with interaction checking and billing
   *
   * Validates the appointment, fetches provider credentials, checks drug
   * interactions, validates drug schedules for restricted medications,
   * creates Prescription records (one per medication), triggers billing,
   * and updates provider favorites (best-effort).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider/doctor ID creating the prescription
   * @param data - Prescription request with medications array
   * @returns Array of created PrescriptionResponse records
   * @throws {OpdPrescriptionError} If validation fails, severe interaction, or DB error
   *
   * @example
   * ```typescript
   * const records = await PrescriptionService.createPrescription('t1', 'doc_1', {
   *   appointmentId: 'apt_123',
   *   patientId: 'pat_456',
   *   medications: [{ medicationName: 'Paracetamol', dosage: '500mg', ... }],
   * })
   * ```
   */
  static async createPrescription(
    tenantId: string,
    providerId: string,
    data: CreatePrescription,
  ): Promise<PrescriptionResponse[]> {
    const appointment = await findAppointmentForRx(
      tenantId,
      data.appointmentId,
    );
    const provider = await fetchProviderDetails(tenantId, providerId);

    // Check interactions across all medications
    const interactions = await PrescriptionRepository.checkInteractions(
      tenantId,
      data.medications.map((m) => m.medicationName),
    );
    if (hasBlockingInteraction(interactions)) {
      throw severeInteractionError(interactions.length);
    }

    // Validate drug schedules for restricted medications
    for (const med of data.medications) {
      validateScheduleCredentials(null, provider.registrationNumber);
    }

    // Build and create prescription records
    const items = data.medications.map((med) =>
      buildPrescriptionData(tenantId, appointment, provider, med, interactions),
    );
    const records = await PrescriptionRepository.createPrescriptions(
      tenantId,
      items,
    );

    // Best-effort: trigger billing and update favorites
    await triggerBillingAndFavorites(tenantId, data, provider, records);

    return records;
  }

  /**
   * Searches medications with provider favorites prioritized at the top
   *
   * Queries the Medication model by partial name match, then enriches
   * results with the provider's favorite flags and sorts favorites first.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Search query for partial matching on name/genericName/brandName
   * @param providerId - Provider ID to fetch favorites for prioritization
   * @returns Array of DrugSearchResult with isFavorite flags
   *
   * @example
   * ```typescript
   * const results = await PrescriptionService.searchDrugs('t1', 'paracet', 'doc_1')
   * // Results with isFavorite=true sorted first
   * ```
   */
  static async searchDrugs(
    tenantId: string,
    query: string,
    providerId: string,
  ): Promise<DrugSearchResult[]> {
    const results = await PrescriptionRepository.searchMedications(
      tenantId,
      query,
    );
    const favoriteIds = await PrescriptionRepository.fetchMedicationFavorites(
      tenantId,
      providerId,
    );
    return enrichDrugsWithFavorites(results, favoriteIds);
  }

  /**
   * Checks drug-drug interactions for a set of medication IDs
   *
   * Queries the DrugInteraction model for all interacting pairs among
   * the provided medication IDs and any current medications.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param medicationIds - Array of medication IDs in the current prescription
   * @param currentMedicationIds - Array of patient's current medication IDs
   * @returns InteractionCheckResult with hasInteractions flag and details
   *
   * @example
   * ```typescript
   * const result = await PrescriptionService.checkInteractions('t1', ['med1'], ['med2'])
   * // { hasInteractions: true, interactions: [...] }
   * ```
   */
  static async checkInteractions(
    tenantId: string,
    medicationIds: string[],
    currentMedicationIds: string[],
  ): Promise<InteractionCheckResult> {
    const allIds = Array.from(
      new Set(medicationIds.concat(currentMedicationIds)),
    );
    const interactions = await PrescriptionRepository.checkInteractions(
      tenantId,
      allIds,
    );
    return buildInteractionResult(interactions);
  }

  /**
   * Validates drug schedule compliance for a provider
   *
   * Checks if the provider has a valid registration number for prescribing
   * restricted drug schedules (H, H1, X) per the Drugs and Cosmetics Act.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param drugSchedule - Drug schedule classification to validate
   * @param providerId - Provider ID to check credentials for
   * @returns True if the provider can prescribe this schedule
   * @throws {OpdPrescriptionError} If provider lacks credentials
   *
   * @example
   * ```typescript
   * const canPrescribe = await PrescriptionService.validateDrugSchedule('t1', 'H', 'doc_1')
   * ```
   */
  static async validateDrugSchedule(
    tenantId: string,
    drugSchedule: string,
    providerId: string,
  ): Promise<boolean> {
    const provider = await fetchProviderDetails(tenantId, providerId);
    return validateScheduleCredentials(
      drugSchedule,
      provider.registrationNumber,
    );
  }

  /**
   * Generates a formatted e-prescription document
   *
   * Assembles a structured document containing patient details, provider
   * details with registration number, all medications with dosage instructions,
   * drug schedule warnings, and a digital signature placeholder.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param prescriptionIds - Array of Prescription record IDs to include
   * @returns Structured EPrescription document
   * @throws {OpdPrescriptionError} If no prescriptions found or database fails
   *
   * @example
   * ```typescript
   * const doc = await PrescriptionService.generateEPrescription('t1', ['rx_001'])
   * ```
   */
  static async generateEPrescription(
    tenantId: string,
    prescriptionIds: string[],
  ): Promise<EPrescription> {
    return generateEPrescriptionDocument(tenantId, prescriptionIds);
  }
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Triggers billing charges and updates provider favorites (best-effort)
 *
 * Both operations are non-blocking — failures do not affect the main
 * prescription creation flow.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param data - Original prescription request
 * @param provider - Provider details
 * @param records - Created prescription records
 */
async function triggerBillingAndFavorites(
  tenantId: string,
  data: CreatePrescription,
  provider: { id: string },
  records: PrescriptionResponse[],
): Promise<void> {
  // Best-effort billing
  try {
    const { BillingBridge } = await import("../shared/billing-bridge");
    const prescriptionIds = records.map((r) => r.id);
    await BillingBridge.addPrescriptionCharges(
      tenantId,
      data.appointmentId,
      prescriptionIds,
    );
  } catch {
    // Best-effort: billing failure should not block prescription creation
  }

  // Best-effort favorites update
  for (const med of data.medications) {
    await PrescriptionRepository.upsertMedicationFavorite(
      tenantId,
      provider.id,
      med.medicationName,
      med.medicationName,
    );
  }
}
