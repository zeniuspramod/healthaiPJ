/**
 * Consultation Favorites & Finalization Helpers
 * Location: apps/hospital/services/opd/consultation/consultation.favorites.ts
 *
 * Helper functions for ICD-10 search enrichment with provider favorites,
 * provider favorite upsert, and appointment/token finalization side effects.
 *
 * @module ConsultationFavorites
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { AddDiagnosis, Icd10SearchResult } from "./consultation.contract";
import {
  consultationDatabaseError,
  isOpdConsultationError,
} from "./consultation.errors";
import {
  APPOINTMENT_STATUS_COMPLETED,
  FAVORITE_TYPE_DIAGNOSIS,
  TOKEN_STATUS_COMPLETED,
} from "./consultation.helpers";

// =============================================================================
// PROVIDER FAVORITE HELPERS
// =============================================================================

/**
 * Upserts a ProviderFavorite for a diagnosis — best-effort, never fails the caller
 *
 * Increments usage count if the favorite already exists, or creates a new
 * favorite record. Failures are silently caught to avoid blocking the
 * main diagnosis operation.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param providerId - Provider who added the diagnosis
 * @param data - Diagnosis data with ICD-10 code and name
 */
export async function upsertProviderFavorite(
  tenantId: string,
  providerId: string,
  data: AddDiagnosis,
): Promise<void> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.providerFavorite.upsert({
      where: {
        tenantId_providerId_favoriteType_referenceId: {
          tenantId,
          providerId,
          favoriteType: FAVORITE_TYPE_DIAGNOSIS,
          referenceId: data.icd10Code,
        },
      },
      update: { usageCount: { increment: 1 }, lastUsedAt: new Date() },
      create: {
        tenantId,
        providerId,
        favoriteType: FAVORITE_TYPE_DIAGNOSIS,
        referenceId: data.icd10Code,
        referenceName: data.diagnosisName,
        referenceCode: data.icd10Code,
        usageCount: 1,
        lastUsedAt: new Date(),
      },
    });
  } catch {
    // Best-effort: do not fail the main diagnosis operation
  }
}

/**
 * Fetches favorite diagnosis codes for a provider
 *
 * Returns an empty set on failure to ensure search results are still returned
 * even if the favorites lookup fails.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param providerId - Provider ID to fetch favorites for
 * @returns Set of ICD-10 codes that are favorites
 */
export async function fetchFavoriteCodes(
  tenantId: string,
  providerId: string,
): Promise<Set<string>> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const favorites = await db.providerFavorite.findMany({
      where: { tenantId, providerId, favoriteType: FAVORITE_TYPE_DIAGNOSIS },
      select: { referenceCode: true },
    });
    return new Set(
      favorites
        .map((f: { referenceCode: string | null }) => f.referenceCode)
        .filter(Boolean) as string[],
    );
  } catch {
    return new Set();
  }
}

/**
 * Enriches ICD-10 search results with favorite flags and sorts favorites first
 *
 * Preserves the original ordering within each group (favorites and non-favorites)
 * while ensuring all favorites appear before non-favorites.
 *
 * @param results - Raw ICD-10 search results from repository
 * @param favoriteCodes - Set of ICD-10 codes that are provider favorites
 * @returns Enriched and sorted results with isFavorite flags
 */
export function enrichWithFavorites(
  results: Icd10SearchResult[],
  favoriteCodes: Set<string>,
): Icd10SearchResult[] {
  const enriched = results.map((r) => ({
    ...r,
    isFavorite: favoriteCodes.has(r.code),
  }));
  return enriched.sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    return 0;
  });
}

// =============================================================================
// FINALIZATION SIDE EFFECTS
// =============================================================================

/**
 * Updates appointment and queue token to completed status after finalization
 *
 * Sets the appointment status to COMPLETED with consultationEndTime,
 * and marks the linked queue token as completed with completedAt timestamp.
 * Token update is best-effort — does not fail finalization if token is missing.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param appointmentId - Appointment ID to update
 * @throws {OpdConsultationError} If appointment update fails
 */
export async function finalizeAppointmentAndToken(
  tenantId: string,
  appointmentId: string,
): Promise<void> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const appointment = await db.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      select: { queueTokenId: true },
    });

    await db.appointment.update({
      where: { id: appointmentId },
      data: {
        status: APPOINTMENT_STATUS_COMPLETED,
        consultationEndTime: new Date(),
      },
    });

    if (appointment?.queueTokenId) {
      await db.queueToken.update({
        where: { id: appointment.queueTokenId },
        data: { status: TOKEN_STATUS_COMPLETED, completedAt: new Date() },
      });
    }
  } catch (error) {
    if (isOpdConsultationError(error)) throw error;
    throw consultationDatabaseError("finalizeAppointmentAndToken");
  }
}
