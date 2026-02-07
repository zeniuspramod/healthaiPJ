/**
 * Emergency Contact Repository
 * Location: apps/hospital/services/emergency-contacts/emergency-contact.repository.ts
 *
 * Data access layer for Emergency Contact domain.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module EmergencyContactRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateEmergencyContactRequest,
  UpdateEmergencyContactRequest,
} from "./emergency-contact.contract";
import { databaseError } from "./emergency-contact.errors";

// =============================================================================
// TYPES
// =============================================================================

/** Emergency contact record as returned from the database */
export interface EmergencyContactRecord {
  id: string;
  tenantId: string;
  patientId: string;
  name: string;
  relationship: string;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  whatsappNumber: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string;
  priority: number;
  availableAlways: boolean;
  availableFrom: string | null;
  availableTo: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Emergency Contact Repository — Data access layer for emergency contact operations
 *
 * CRUD only, no business logic. Tenant isolation enforced on all queries.
 *
 * @class EmergencyContactRepository
 */
export class EmergencyContactRepository {
  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Finds all emergency contacts for a patient, ordered by priority
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose contacts to retrieve
   * @returns Array of emergency contact records ordered by priority ascending
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * const contacts = await EmergencyContactRepository.findByPatientId('t1', 'p1')
   * ```
   */
  static async findByPatientId(
    tenantId: string,
    patientId: string,
  ): Promise<EmergencyContactRecord[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.findMany({
        where: { tenantId, patientId, isActive: true },
        orderBy: { priority: "asc" },
      });
    } catch (error) {
      throw databaseError("findByPatientId");
    }
  }

  /**
   * Finds a single emergency contact by ID within a tenant
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @returns Emergency contact record or null if not found
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * const contact = await EmergencyContactRepository.findById('t1', 'c1')
   * ```
   */
  static async findById(
    tenantId: string,
    contactId: string,
  ): Promise<EmergencyContactRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.findFirst({
        where: { id: contactId, tenantId },
      });
    } catch (error) {
      throw databaseError("findById");
    }
  }

  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Creates a new emergency contact for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient to attach the contact to
   * @param data - Validated emergency contact creation data
   * @returns Created emergency contact record
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * const contact = await EmergencyContactRepository.create('t1', 'p1', {
   *   name: 'Priya Sharma', relationship: 'spouse', phone: '9876543210', priority: 1,
   * })
   * ```
   */
  static async create(
    tenantId: string,
    patientId: string,
    data: CreateEmergencyContactRequest,
  ): Promise<EmergencyContactRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.create({
        data: { tenantId, patientId, ...data },
      });
    } catch (error) {
      throw databaseError("create");
    }
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  /**
   * Updates an existing emergency contact within a tenant
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @param data - Partial emergency contact data to update
   * @returns Updated emergency contact record
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * const updated = await EmergencyContactRepository.update('t1', 'c1', {
   *   phone: '9876543211',
   * })
   * ```
   */
  static async update(
    tenantId: string,
    contactId: string,
    data: UpdateEmergencyContactRequest,
  ): Promise<EmergencyContactRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.update({
        where: { id: contactId, tenantId },
        data: { ...data, updatedAt: new Date() },
      });
    } catch (error) {
      throw databaseError("update");
    }
  }

  // ---------------------------------------------------------------------------
  // DELETE (soft)
  // ---------------------------------------------------------------------------

  /**
   * Soft-deletes an emergency contact by setting isActive to false
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @returns Updated emergency contact record with isActive = false
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * await EmergencyContactRepository.softDelete('t1', 'c1')
   * ```
   */
  static async softDelete(
    tenantId: string,
    contactId: string,
  ): Promise<EmergencyContactRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.update({
        where: { id: contactId, tenantId },
        data: { isActive: false, updatedAt: new Date() },
      });
    } catch (error) {
      throw databaseError("softDelete");
    }
  }

  // ---------------------------------------------------------------------------
  // COUNT
  // ---------------------------------------------------------------------------

  /**
   * Counts active emergency contacts for a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose contacts to count
   * @returns Number of active emergency contacts
   * @throws {EmergencyContactError} If database operation fails
   *
   * @example
   * ```typescript
   * const count = await EmergencyContactRepository.countByPatientId('t1', 'p1')
   * ```
   */
  static async countByPatientId(
    tenantId: string,
    patientId: string,
  ): Promise<number> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.emergencyContact.count({
        where: { tenantId, patientId, isActive: true },
      });
    } catch (error) {
      throw databaseError("countByPatientId");
    }
  }
}
