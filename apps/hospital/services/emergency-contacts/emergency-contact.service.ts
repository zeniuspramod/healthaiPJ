/**
 * Emergency Contact Service
 * Location: apps/hospital/services/emergency-contacts/emergency-contact.service.ts
 *
 * Business logic for emergency contact CRUD operations.
 * Enforces priority-1 requirement for IPD workflow, max contact limits,
 * and audit logging for all operations.
 *
 * @module EmergencyContactService
 */

import { PatientRepository } from "@/services/patients/patient.repository";
import {
  EmergencyContactRepository,
  type EmergencyContactRecord,
} from "./emergency-contact.repository";
import type {
  CreateEmergencyContactRequest,
  UpdateEmergencyContactRequest,
  EmergencyContactResponse,
  EmergencyContactListResponse,
} from "./emergency-contact.contract";
import {
  contactNotFoundError,
  maxContactsExceededError,
  priorityOneRequiredError,
} from "./emergency-contact.errors";
import { patientNotFoundError } from "@/services/patients/patient.errors";
import {
  toEmergencyContactResponse,
  logEmergencyContactRead,
  logEmergencyContactWrite,
} from "./emergency-contact.helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum number of emergency contacts allowed per patient */
const MAX_CONTACTS_PER_PATIENT = 10;

/** Priority level required for IPD workflow */
const IPD_REQUIRED_PRIORITY = 1;

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Emergency Contact Service — Business logic for emergency contact operations
 *
 * Handles CRUD with priority validation, max contact enforcement,
 * and audit logging for DISHA compliance.
 *
 * @class EmergencyContactService
 */
export class EmergencyContactService {
  /**
   * Lists all active emergency contacts for a patient, ordered by priority
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient whose contacts to retrieve
   * @returns List of emergency contacts with total count
   * @throws {PatientError} If patient not found
   *
   * @example
   * ```typescript
   * const result = await EmergencyContactService.list('t1', 'p1')
   * ```
   */
  static async list(
    tenantId: string,
    patientId: string,
  ): Promise<EmergencyContactListResponse> {
    await this.ensurePatientExists(tenantId, patientId);
    const contacts = await EmergencyContactRepository.findByPatientId(
      tenantId,
      patientId,
    );
    await logEmergencyContactRead(tenantId, patientId);

    return {
      data: contacts.map(toEmergencyContactResponse),
      total: contacts.length,
    };
  }

  /**
   * Retrieves a single emergency contact by ID
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @returns Emergency contact response
   * @throws {EmergencyContactError} If contact not found
   *
   * @example
   * ```typescript
   * const contact = await EmergencyContactService.findById('t1', 'c1')
   * ```
   */
  static async findById(
    tenantId: string,
    contactId: string,
  ): Promise<EmergencyContactResponse> {
    const contact = await EmergencyContactRepository.findById(
      tenantId,
      contactId,
    );
    if (!contact) throw contactNotFoundError(contactId);

    return toEmergencyContactResponse(contact);
  }

  /**
   * Creates a new emergency contact for a patient.
   * Validates patient existence and max contact limit.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient to attach the contact to
   * @param data - Validated emergency contact creation data
   * @returns Created emergency contact response
   * @throws {PatientError} If patient not found
   * @throws {EmergencyContactError} If max contacts exceeded
   *
   * @example
   * ```typescript
   * const contact = await EmergencyContactService.create('t1', 'p1', {
   *   name: 'Priya Sharma', relationship: 'spouse', phone: '9876543210', priority: 1,
   * })
   * ```
   */
  static async create(
    tenantId: string,
    patientId: string,
    data: CreateEmergencyContactRequest,
  ): Promise<EmergencyContactResponse> {
    await this.ensurePatientExists(tenantId, patientId);
    await this.ensureMaxNotExceeded(tenantId, patientId);

    const contact = await EmergencyContactRepository.create(
      tenantId,
      patientId,
      data,
    );
    await logEmergencyContactWrite(tenantId, patientId, contact.id, "create");

    return toEmergencyContactResponse(contact);
  }

  /**
   * Updates an existing emergency contact
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @param data - Partial update data
   * @returns Updated emergency contact response
   * @throws {EmergencyContactError} If contact not found
   *
   * @example
   * ```typescript
   * const updated = await EmergencyContactService.update('t1', 'c1', {
   *   phone: '9876543211',
   * })
   * ```
   */
  static async update(
    tenantId: string,
    contactId: string,
    data: UpdateEmergencyContactRequest,
  ): Promise<EmergencyContactResponse> {
    const existing = await EmergencyContactRepository.findById(
      tenantId,
      contactId,
    );
    if (!existing) throw contactNotFoundError(contactId);

    const updated = await EmergencyContactRepository.update(
      tenantId,
      contactId,
      data,
    );
    await logEmergencyContactWrite(
      tenantId,
      existing.patientId,
      contactId,
      "update",
    );

    return toEmergencyContactResponse(updated);
  }

  /**
   * Soft-deletes an emergency contact.
   * Validates that deleting this contact does not remove the last
   * priority-1 contact (required for IPD workflow).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param contactId - Unique emergency contact identifier
   * @returns Soft-deleted emergency contact response
   * @throws {EmergencyContactError} If contact not found or priority-1 violation
   *
   * @example
   * ```typescript
   * await EmergencyContactService.delete('t1', 'c1')
   * ```
   */
  static async delete(
    tenantId: string,
    contactId: string,
  ): Promise<EmergencyContactResponse> {
    const existing = await EmergencyContactRepository.findById(
      tenantId,
      contactId,
    );
    if (!existing) throw contactNotFoundError(contactId);

    await this.ensurePriorityOneRetained(tenantId, existing);
    const deleted = await EmergencyContactRepository.softDelete(
      tenantId,
      contactId,
    );
    await logEmergencyContactWrite(
      tenantId,
      existing.patientId,
      contactId,
      "delete",
    );

    return toEmergencyContactResponse(deleted);
  }

  /**
   * Checks whether a patient has at least one priority-1 emergency contact.
   * Used by IPD workflow to validate admission readiness.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient to check
   * @returns True if at least one priority-1 contact exists
   *
   * @example
   * ```typescript
   * const has = await EmergencyContactService.hasPriorityOneContact('t1', 'p1')
   * ```
   */
  static async hasPriorityOneContact(
    tenantId: string,
    patientId: string,
  ): Promise<boolean> {
    const contacts = await EmergencyContactRepository.findByPatientId(
      tenantId,
      patientId,
    );

    return contacts.some((c) => c.priority === IPD_REQUIRED_PRIORITY);
  }

  /**
   * Ensures the patient exists within the tenant
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID to verify
   * @throws {PatientError} If patient not found
   */
  private static async ensurePatientExists(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);
  }

  /**
   * Ensures the max contact limit is not exceeded for a patient
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient to check
   * @throws {EmergencyContactError} If max contacts exceeded
   */
  private static async ensureMaxNotExceeded(
    tenantId: string,
    patientId: string,
  ): Promise<void> {
    const count = await EmergencyContactRepository.countByPatientId(
      tenantId,
      patientId,
    );
    if (count >= MAX_CONTACTS_PER_PATIENT) {
      throw maxContactsExceededError(MAX_CONTACTS_PER_PATIENT);
    }
  }

  /**
   * Ensures deleting a contact does not remove the last priority-1 contact
   *
   * @param tenantId - Tenant identifier
   * @param contact - Contact being deleted
   * @throws {EmergencyContactError} If this is the last priority-1 contact
   */
  private static async ensurePriorityOneRetained(
    tenantId: string,
    contact: EmergencyContactRecord,
  ): Promise<void> {
    if (contact.priority !== IPD_REQUIRED_PRIORITY) return;

    const siblings = await EmergencyContactRepository.findByPatientId(
      tenantId,
      contact.patientId,
    );
    const otherPriorityOne = siblings.filter(
      (c) => c.id !== contact.id && c.priority === IPD_REQUIRED_PRIORITY,
    );

    if (otherPriorityOne.length === 0) throw priorityOneRequiredError();
  }
}
