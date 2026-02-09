/**
 * Patient Service
 * Location: apps/hospital/services/patients/patient.service.ts
 *
 * Business logic for Patient domain. Orchestrates repository calls,
 * applies registration mode rules, handles Aadhaar encryption,
 * and logs all PHI/PII access for DISHA compliance.
 *
 * @module PatientService
 */

import { PatientRepository } from "./patient.repository";
import type { PatientRecord } from "./patient.repository";
import type {
  CreatePatientRequest,
  UpdatePatientRequest,
  QueryPatientParams,
  PatientResponse,
  PatientListResponse,
  WhatsAppConsentRequest,
} from "./patient.contract";
import {
  patientNotFoundError,
  phoneExistsError,
  aadhaarExistsError,
  concurrentEditError,
} from "./patient.errors";
import { AuditLogger, AuditResource, generateBlindIndex } from "@/lib/security";
import {
  generateRegistrationNumber,
  validateIndiaFields,
  applyQuickDefaults,
  applyEmergencyDefaults,
  buildCreateData,
  toResponse,
  calculateCompleteness,
  ALL_WORKFLOWS,
  WORKFLOW_REQUIRED_FIELDS,
  isFieldFilled,
  type WorkflowType,
} from "./patient.helpers";
import {
  generateContextualWarnings,
  type ContextualWarning,
} from "./patient.warnings";
import {
  buildUpdateData,
  logPatientCreate,
  logPatientUpdate,
  logPatientSoftDelete,
  logWhatsAppConsentChange,
} from "./patient.audit";
import {
  triggerRegistrationConsent,
  triggerAdmissionConsentIfComplete,
} from "./patient.triggers";

/**
 * Patient Service — Business logic for patient CRUD, search, deduplication,
 * and profile completeness calculation.
 *
 * Uses existing infrastructure: `encryptAadhaar`, `generateBlindIndex`,
 * `AuditLogger`, `validatePhone`, `validateAadhaar`, `validatePincode`.
 *
 * @class PatientService
 */
export class PatientService {
  /**
   * Creates a new patient record with registration mode support
   *
   * Handles three registration modes:
   * - **quick**: Defaults WhatsApp to phone, sets allowWhatsApp=true
   * - **comprehensive**: Full validation, calculated completeness
   * - **emergency**: Accepts "Unknown" as name, "ER-" prefix
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Patient creation request data
   * @returns Created patient response with completeness metrics
   * @throws {PatientError} If validation fails or duplicate found
   */
  static async create(
    tenantId: string,
    data: CreatePatientRequest,
  ): Promise<PatientResponse> {
    validateIndiaFields(data);

    const processedData = this.applyRegistrationModeDefaults(data);
    await this.ensureNoDuplicate(tenantId, processedData);

    const regNumber = generateRegistrationNumber(data.registrationMode);
    const createData = buildCreateData(tenantId, processedData, regNumber);
    const patient = await PatientRepository.create(tenantId, createData);

    await logPatientCreate(tenantId, patient);

    // Fire-and-forget: trigger registration consent forms (Req 7.1)
    triggerRegistrationConsent(tenantId, patient).catch(() => {});

    return toResponse(patient);
  }

  /**
   * Finds a patient by ID with audit logging
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to look up
   * @returns Patient response with completeness metrics
   * @throws {PatientError} If patient not found
   */
  static async findById(
    tenantId: string,
    patientId: string,
  ): Promise<PatientResponse> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.PATIENT,
      resourceId: patientId,
      fieldsAccessed: ["demographics", "contact", "medical"],
      description: "Patient profile viewed",
    });

    return toResponse(patient);
  }

  /**
   * Searches patients with pagination, sorting, and filtering.
   * Supports search by phone, name, registration number, and Aadhaar
   * (via blind index). Logs search access for audit compliance.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param params - Query parameters with pagination and filters
   * @returns Paginated patient list response
   */
  static async search(
    tenantId: string,
    params: QueryPatientParams,
  ): Promise<PatientListResponse> {
    const searchParams = this.resolveAadhaarSearch(tenantId, params);
    const { data, total } = await PatientRepository.search(
      tenantId,
      searchParams,
    );

    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const totalPages = Math.ceil(total / pageSize);

    await AuditLogger.logPhiRead({
      tenantId,
      resource: AuditResource.PATIENT,
      description: "Patient search performed",
      fieldsAccessed: ["search_results"],
    });

    return {
      data: data.map(toResponse),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  /**
   * Checks if a patient with the given phone number already exists
   *
   * @param tenantId - Tenant identifier for isolation
   * @param phone - Phone number to check
   * @returns Existing patient response if found, null otherwise
   */
  static async checkDuplicate(
    tenantId: string,
    phone: string,
  ): Promise<PatientResponse | null> {
    const matches = await PatientRepository.findByPhone(tenantId, phone);
    if (matches.length === 0) return null;

    return toResponse(matches[0]);
  }

  /**
   * Updates a patient record with audit logging of old/new values
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to update
   * @param data - Partial update data
   * @returns Updated patient response with contextual warnings
   * @throws {PatientError} If patient not found
   *
   * @example
   * ```typescript
   * const result = await PatientService.update('tenant-1', 'patient-1', {
   *   allergies: 'Penicillin', chronicConditions: 'Diabetes',
   * })
   * ```
   */
  static async update(
    tenantId: string,
    patientId: string,
    data: UpdatePatientRequest,
  ): Promise<{ patient: PatientResponse; warnings: ContextualWarning[] }> {
    const existing = await this.findByIdRaw(tenantId, patientId);
    const updateData = buildUpdateData(tenantId, data);
    const updated = await PatientRepository.update(
      tenantId,
      patientId,
      updateData,
    );

    await logPatientUpdate(tenantId, patientId, existing, updated);

    // Fire-and-forget: trigger IPD consent if completeness reached 100% (Req 7.2)
    triggerAdmissionConsentIfComplete(tenantId, updated).catch(() => {});

    const patient = toResponse(updated);
    const warnings = generateContextualWarnings(updated);

    return { patient, warnings };
  }

  /**
   * Enhances a patient profile with additional data (progressive disclosure).
   * Implements optimistic locking: rejects if `updatedAt` does not match
   * the current record, preventing concurrent edit conflicts.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to enhance
   * @param data - Partial update data (clinical, demographic, etc.)
   * @param clientUpdatedAt - Client's last-known updatedAt for optimistic lock
   * @returns Enhanced patient response with completeness and warnings
   * @throws {PatientError} NF_NOT_FOUND if patient missing, CONF_CONCURRENT_EDIT on stale data
   *
   * @example
   * ```typescript
   * const result = await PatientService.enhance('t1', 'p1',
   *   { allergies: 'Penicillin' }, new Date('2024-01-01'))
   * ```
   */
  static async enhance(
    tenantId: string,
    patientId: string,
    data: UpdatePatientRequest,
    clientUpdatedAt: Date,
  ): Promise<{ patient: PatientResponse; warnings: ContextualWarning[] }> {
    const existing = await this.findByIdRaw(tenantId, patientId);
    this.assertNoConcurrentEdit(existing.updatedAt, clientUpdatedAt);

    return this.update(tenantId, patientId, data);
  }

  /**
   * Returns profile completeness for all workflows with missing field details
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to evaluate
   * @returns Completeness percentages and missing fields per workflow
   * @throws {PatientError} If patient not found
   *
   * @example
   * ```typescript
   * const result = await PatientService.getCompleteness('t1', 'p1')
   * // { workflows: { quick: { percentage: 100, missingFields: [] }, ... } }
   * ```
   */
  static async getCompleteness(
    tenantId: string,
    patientId: string,
  ): Promise<CompletenessResult> {
    const patient = await this.findByIdRaw(tenantId, patientId);

    return buildCompletenessResult(patient);
  }

  /**
   * Updates WhatsApp consent preference with DPDP Act compliance logging.
   * Defaults WhatsApp number to the patient's phone when consent is enabled
   * and no explicit number is provided.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to update
   * @param data - WhatsApp consent request (allowWhatsApp + optional number)
   * @returns Updated patient response
   * @throws {PatientError} If patient not found
   *
   * @example
   * ```typescript
   * const patient = await PatientService.updateWhatsAppConsent(
   *   'tenant-1', 'patient-1', { allowWhatsApp: true }
   * )
   * ```
   */
  static async updateWhatsAppConsent(
    tenantId: string,
    patientId: string,
    data: WhatsAppConsentRequest,
  ): Promise<PatientResponse> {
    const existing = await this.findByIdRaw(tenantId, patientId);
    const whatsappNumber = resolveWhatsAppNumber(data, existing.phone);

    const updated = await PatientRepository.update(tenantId, patientId, {
      allowWhatsApp: data.allowWhatsApp,
      whatsappNumber,
    });

    await logWhatsAppConsentChange(tenantId, patientId, existing, updated);

    return toResponse(updated);
  }

  /**
   * Soft-deletes a patient by setting status to INACTIVE
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to soft-delete
   * @returns Soft-deleted patient response
   * @throws {PatientError} If patient not found
   *
   * @example
   * ```typescript
   * await PatientService.softDelete('tenant-1', 'patient-1')
   * ```
   */
  static async softDelete(
    tenantId: string,
    patientId: string,
  ): Promise<PatientResponse> {
    const existing = await this.findByIdRaw(tenantId, patientId);
    const deleted = await PatientRepository.softDelete(tenantId, patientId);

    await logPatientSoftDelete(tenantId, patientId, existing);

    return toResponse(deleted);
  }

  /**
   * Retrieves the raw patient record without audit logging (internal use)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to look up
   * @returns Raw patient record from repository
   * @throws {PatientError} If patient not found
   */
  static async findByIdRaw(
    tenantId: string,
    patientId: string,
  ): Promise<PatientRecord> {
    const patient = await PatientRepository.findById(tenantId, patientId);
    if (!patient) throw patientNotFoundError(patientId);

    return patient;
  }

  /**
   * Calculates profile completeness percentage for a given workflow
   *
   * @param patient - Patient record to evaluate
   * @param workflow - Workflow type determining required fields
   * @returns Completeness percentage (0–100)
   */
  static calculateCompleteness(
    patient: PatientRecord,
    workflow: WorkflowType,
  ): number {
    return calculateCompleteness(patient, workflow);
  }

  /** Applies registration mode-specific defaults to the request data */
  private static applyRegistrationModeDefaults(
    data: CreatePatientRequest,
  ): CreatePatientRequest {
    switch (data.registrationMode) {
      case "quick":
        return applyQuickDefaults(data);
      case "emergency":
        return applyEmergencyDefaults(data);
      default:
        return data;
    }
  }

  /** Ensures no duplicate patient exists by phone or Aadhaar */
  private static async ensureNoDuplicate(
    tenantId: string,
    data: CreatePatientRequest,
  ): Promise<void> {
    const phoneMatches = await PatientRepository.findByPhone(
      tenantId,
      data.phone,
    );
    if (phoneMatches.length > 0) throw phoneExistsError();

    if (!data.aadhaarNumber) return;

    const blindIdx = generateBlindIndex(
      data.aadhaarNumber,
      tenantId,
      "aadhaar",
    );
    const match = await PatientRepository.findByAadhaarIndex(
      tenantId,
      blindIdx,
    );
    if (match) throw aadhaarExistsError();
  }

  /** Resolves Aadhaar search by converting plaintext to blind index */
  private static resolveAadhaarSearch(
    tenantId: string,
    params: QueryPatientParams,
  ): QueryPatientParams {
    if (!params.aadhaarNumber) return params;

    const blindIdx = generateBlindIndex(
      params.aadhaarNumber,
      tenantId,
      "aadhaar",
    );
    return { ...params, aadhaarNumber: blindIdx };
  }

  /**
   * Asserts that the client's updatedAt matches the record's updatedAt
   * (optimistic locking for concurrent edit prevention)
   *
   * @param recordUpdatedAt - Current record's updatedAt timestamp
   * @param clientUpdatedAt - Client's last-known updatedAt timestamp
   * @throws {PatientError} CONF_CONCURRENT_EDIT if timestamps differ
   */
  private static assertNoConcurrentEdit(
    recordUpdatedAt: Date,
    clientUpdatedAt: Date,
  ): void {
    if (recordUpdatedAt.getTime() !== clientUpdatedAt.getTime()) {
      throw concurrentEditError();
    }
  }
}

// =============================================================================
// WHATSAPP CONSENT HELPERS
// =============================================================================

/**
 * Resolves the WhatsApp number for a consent update.
 * When consent is enabled and no explicit number is provided,
 * defaults to the patient's phone number (Requirement 6.2).
 *
 * @param data - WhatsApp consent request
 * @param patientPhone - Patient's current phone number
 * @returns Resolved WhatsApp number or undefined when consent disabled
 */
function resolveWhatsAppNumber(
  data: WhatsAppConsentRequest,
  patientPhone: string,
): string | undefined {
  if (!data.allowWhatsApp) return undefined;

  return data.whatsappNumber ?? patientPhone;
}

// =============================================================================
// COMPLETENESS RESULT TYPE & BUILDER
// =============================================================================

/** Per-workflow completeness detail */
export interface WorkflowCompleteness {
  percentage: number;
  missingFields: string[];
}

/** Completeness result for all workflows */
export interface CompletenessResult {
  workflows: Record<WorkflowType, WorkflowCompleteness>;
}

/**
 * Builds completeness result with percentages and missing fields per workflow
 *
 * @param patient - Patient record to evaluate
 * @returns Completeness result for all workflows
 */
function buildCompletenessResult(patient: PatientRecord): CompletenessResult {
  const workflows = {} as Record<WorkflowType, WorkflowCompleteness>;

  for (const workflow of ALL_WORKFLOWS) {
    const requiredFields = WORKFLOW_REQUIRED_FIELDS[workflow];
    const missing = requiredFields.filter((f) => !isFieldFilled(patient, f));
    const percentage = calculateCompleteness(patient, workflow);

    workflows[workflow] = { percentage, missingFields: missing };
  }

  return { workflows };
}
