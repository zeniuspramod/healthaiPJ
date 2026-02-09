/**
 * Prescription Repository
 * Location: apps/hospital/services/opd/prescription/prescription.repository.ts
 *
 * Data access layer for the OPD Prescription domain.
 * Wraps Prescription, Medication, DrugInteraction, and ProviderFavorite Prisma models.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * Types, mappers, and error handling are in prescription.repository.types.ts.
 *
 * @module PrescriptionRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import { DRUG_SEARCH_LIMIT } from "./prescription.contract";
import type {
  DrugSearchResult,
  InteractionEntry,
  PrescriptionResponse,
} from "./prescription.contract";
import {
  type CreatePrescriptionData,
  FAVORITE_TYPE_MEDICATION,
  type InteractionRecord,
  type MedRecord,
  type RxRecord,
  toDrugSearchResult,
  toInteractionEntry,
  toRxResponse,
  withErrorHandling,
} from "./prescription.repository.types";

// Re-export CreatePrescriptionData for consumers
export type { CreatePrescriptionData } from "./prescription.repository.types";

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Prescription Repository — Data access for OPD prescription operations
 *
 * Wraps Prescription, Medication, DrugInteraction, and ProviderFavorite
 * Prisma models. All queries enforce tenant isolation via tenantId filtering.
 *
 * @class PrescriptionRepository
 */
export class PrescriptionRepository {
  /**
   * Batch-creates Prescription records for a single prescription order
   *
   * Each item in the data array becomes one Prescription record.
   * Returns all created records as PrescriptionResponse objects.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param items - Array of prescription data to create
   * @returns Array of created PrescriptionResponse records
   * @throws {OpdPrescriptionError} If database operation fails
   *
   * @example
   * ```typescript
   * const records = await PrescriptionRepository.createPrescriptions('t1', [data1, data2])
   * ```
   */
  static async createPrescriptions(
    tenantId: string,
    items: CreatePrescriptionData[],
  ): Promise<PrescriptionResponse[]> {
    return withErrorHandling("createPrescriptions", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const results: PrescriptionResponse[] = [];

      for (const item of items) {
        const created = (await db.prescription.create({
          data: { ...item },
        })) as unknown as RxRecord;
        results.push(toRxResponse(created));
      }

      return results;
    });
  }

  /**
   * Finds all prescriptions for a medical record
   *
   * @param tenantId - Tenant identifier for isolation
   * @param medicalRecordId - Medical record ID linked to the appointment
   * @returns Array of PrescriptionResponse records
   * @throws {OpdPrescriptionError} If database operation fails
   */
  static async findByMedicalRecord(
    tenantId: string,
    medicalRecordId: string,
  ): Promise<PrescriptionResponse[]> {
    return withErrorHandling("findByMedicalRecord", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.prescription.findMany({
        where: { tenantId, medicalRecordId },
        orderBy: { createdAt: "desc" },
      })) as unknown as RxRecord[];
      return records.map(toRxResponse);
    });
  }

  /**
   * Finds prescriptions by their IDs
   *
   * @param tenantId - Tenant identifier for isolation
   * @param prescriptionIds - Array of prescription IDs to fetch
   * @returns Array of PrescriptionResponse records
   * @throws {OpdPrescriptionError} If database operation fails
   */
  static async findByIds(
    tenantId: string,
    prescriptionIds: string[],
  ): Promise<PrescriptionResponse[]> {
    return withErrorHandling("findByIds", async () => {
      if (prescriptionIds.length === 0) return [];
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.prescription.findMany({
        where: { tenantId, id: { in: prescriptionIds } },
        orderBy: { createdAt: "desc" },
      })) as unknown as RxRecord[];
      return records.map(toRxResponse);
    });
  }

  /**
   * Searches medications by partial match on name, genericName, or brandName
   *
   * Results ordered by name ascending. isFavorite flag is set by the service layer.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Search query string for partial matching
   * @returns Array of DrugSearchResult records
   * @throws {OpdPrescriptionError} If database operation fails
   */
  static async searchMedications(
    tenantId: string,
    query: string,
  ): Promise<DrugSearchResult[]> {
    return withErrorHandling("searchMedications", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.medication.findMany({
        where: {
          tenantId,
          isActive: true,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { genericName: { contains: query, mode: "insensitive" } },
            { brandName: { contains: query, mode: "insensitive" } },
          ],
        },
        orderBy: { name: "asc" },
        take: DRUG_SEARCH_LIMIT,
      })) as unknown as MedRecord[];
      return records.map(toDrugSearchResult);
    });
  }

  /**
   * Checks drug interactions for pairs of medication IDs
   *
   * Queries the DrugInteraction model for all pairs where drugAId or drugBId
   * matches any of the provided medication IDs.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param medicationIds - Array of medication IDs to check interactions for
   * @returns Array of InteractionEntry records
   * @throws {OpdPrescriptionError} If database operation fails
   */
  static async checkInteractions(
    tenantId: string,
    medicationIds: string[],
  ): Promise<InteractionEntry[]> {
    return withErrorHandling("checkInteractions", async () => {
      if (medicationIds.length < 2) return [];
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.drugInteraction.findMany({
        where: {
          tenantId,
          isActive: true,
          OR: [
            { drugAId: { in: medicationIds }, drugBId: { in: medicationIds } },
          ],
        },
        include: {
          drugA: { select: { name: true } },
          drugB: { select: { name: true } },
        },
      })) as unknown as InteractionRecord[];
      return records.map(toInteractionEntry);
    });
  }

  /**
   * Fetches favorite medication IDs for a provider
   *
   * Returns an empty set on failure to ensure drug search results are
   * still returned even if the favorites lookup fails.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID to fetch favorites for
   * @returns Set of medication reference IDs that are favorites
   */
  static async fetchMedicationFavorites(
    tenantId: string,
    providerId: string,
  ): Promise<Set<string>> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const favorites = await db.providerFavorite.findMany({
        where: { tenantId, providerId, favoriteType: FAVORITE_TYPE_MEDICATION },
        select: { referenceId: true },
      });
      return new Set(
        favorites
          .map((f: { referenceId: string | null }) => f.referenceId)
          .filter(Boolean) as string[],
      );
    } catch {
      return new Set();
    }
  }

  /**
   * Upserts a ProviderFavorite for a medication — best-effort, never fails
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider who prescribed the medication
   * @param medicationId - Medication ID to favorite
   * @param medicationName - Medication name for cached display
   */
  static async upsertMedicationFavorite(
    tenantId: string,
    providerId: string,
    medicationId: string,
    medicationName: string,
  ): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      await db.providerFavorite.upsert({
        where: {
          tenantId_providerId_favoriteType_referenceId: {
            tenantId,
            providerId,
            favoriteType: FAVORITE_TYPE_MEDICATION,
            referenceId: medicationId,
          },
        },
        update: { usageCount: { increment: 1 }, lastUsedAt: new Date() },
        create: {
          tenantId,
          providerId,
          favoriteType: FAVORITE_TYPE_MEDICATION,
          referenceId: medicationId,
          referenceName: medicationName,
          usageCount: 1,
          lastUsedAt: new Date(),
        },
      });
    } catch {
      // Best-effort: do not fail the main prescription operation
    }
  }
}
