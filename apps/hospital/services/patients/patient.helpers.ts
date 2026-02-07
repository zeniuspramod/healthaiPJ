/**
 * Patient Helpers
 * Location: apps/hospital/services/patients/patient.helpers.ts
 *
 * Constants, types, and helper functions for the Patient domain.
 * Extracted from PatientService to keep files under 300 lines.
 *
 * @module PatientHelpers
 */

import type { PatientRecord, CreatePatientData } from "./patient.repository";
import type { CreatePatientRequest, PatientResponse } from "./patient.contract";
import { PatientError, PatientErrorCodes } from "./patient.errors";
import { encryptAadhaar } from "@/lib/security/field-encryption";
import {
  validatePhone,
  validateAadhaar,
  validatePincode,
} from "@/lib/infrastructure";

// =============================================================================
// TYPES
// =============================================================================

/** Workflow types supported for completeness calculation */
export type WorkflowType = "quick" | "opd" | "ipd" | "emergency" | "billing";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Registration number prefix for emergency patients */
const EMERGENCY_REG_PREFIX = "ER-";

/** Registration number prefix for standard patients */
const STANDARD_REG_PREFIX = "REG-";

/** Required fields per workflow for profile completeness calculation */
export const WORKFLOW_REQUIRED_FIELDS: Record<WorkflowType, string[]> = {
  quick: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ],
  opd: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
    "allergies",
    "chronicConditions",
    "currentMedications",
  ],
  ipd: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
    "allergies",
    "chronicConditions",
    "currentMedications",
    "emergencyContacts",
    "aadhaarNumber",
  ],
  emergency: ["firstName", "dateOfBirth", "gender"],
  billing: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ],
};

/** All supported workflow types */
export const ALL_WORKFLOWS: WorkflowType[] = [
  "quick",
  "opd",
  "ipd",
  "emergency",
  "billing",
];

// =============================================================================
// REGISTRATION NUMBER
// =============================================================================

/**
 * Generates a unique registration number based on registration mode
 *
 * @param mode - Registration mode ('quick', 'comprehensive', 'emergency')
 * @returns Unique registration number string
 *
 * @example
 * ```typescript
 * generateRegistrationNumber('emergency') // "ER-1717000000000-a1b2c3"
 * generateRegistrationNumber('quick')     // "REG-1717000000000-x4y5z6"
 * ```
 */
export function generateRegistrationNumber(mode: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const prefix =
    mode === "emergency" ? EMERGENCY_REG_PREFIX : STANDARD_REG_PREFIX;

  return `${prefix}${timestamp}-${random}`;
}

// =============================================================================
// INDIA FIELD VALIDATION
// =============================================================================

/**
 * Validates India-specific fields (phone, Aadhaar, pincode)
 *
 * @param data - Patient creation request data
 * @throws {PatientError} If any India-specific field is invalid
 */
export function validateIndiaFields(data: CreatePatientRequest): void {
  const phoneResult = validatePhone(data.phone);
  if (!phoneResult.valid) {
    throw new PatientError(
      PatientErrorCodes.VAL_INVALID_PHONE,
      phoneResult.error,
    );
  }

  if (data.aadhaarNumber) {
    const aadhaarResult = validateAadhaar(data.aadhaarNumber);
    if (!aadhaarResult.valid) {
      throw new PatientError(
        PatientErrorCodes.VAL_INVALID_AADHAAR,
        aadhaarResult.error,
      );
    }
  }

  const pincodeResult = validatePincode(data.pincode);
  if (!pincodeResult.valid) {
    throw new PatientError(
      PatientErrorCodes.VAL_INVALID_PINCODE,
      pincodeResult.error,
    );
  }
}

// =============================================================================
// REGISTRATION MODE DEFAULTS
// =============================================================================

/**
 * Applies quick registration defaults: WhatsApp number defaults to phone,
 * allowWhatsApp forced to true.
 *
 * @param data - Patient creation request
 * @returns Modified data with quick registration defaults
 */
export function applyQuickDefaults(
  data: CreatePatientRequest,
): CreatePatientRequest {
  return {
    ...data,
    whatsappNumber: data.whatsappNumber ?? data.phone,
    allowWhatsApp: true,
  };
}

/**
 * Applies emergency registration defaults: WhatsApp number defaults to phone.
 *
 * @param data - Patient creation request
 * @returns Modified data with emergency defaults
 */
export function applyEmergencyDefaults(
  data: CreatePatientRequest,
): CreatePatientRequest {
  return {
    ...data,
    whatsappNumber: data.whatsappNumber ?? data.phone,
  };
}

// =============================================================================
// CREATE DATA BUILDER
// =============================================================================

/**
 * Builds the repository-compatible create data from a validated request.
 * Handles Aadhaar encryption when aadhaarNumber is provided.
 *
 * @param tenantId - Tenant identifier for encryption
 * @param data - Validated patient creation request
 * @param registrationNumber - Generated registration number
 * @returns Data ready for repository create call
 */
export function buildCreateData(
  tenantId: string,
  data: CreatePatientRequest,
  registrationNumber: string,
): CreatePatientData {
  const createData: CreatePatientData = {
    firstName: data.firstName,
    middleName: data.middleName,
    lastName: data.lastName,
    dateOfBirth: data.dateOfBirth,
    gender: data.gender,
    bloodGroup: data.bloodGroup,
    maritalStatus: data.maritalStatus,
    phone: data.phone,
    alternatePhone: data.alternatePhone,
    email: data.email,
    whatsappNumber: data.whatsappNumber,
    address: data.address,
    city: data.city,
    state: data.state,
    pincode: data.pincode,
    country: data.country,
    allowWhatsApp: data.allowWhatsApp,
    allowSMS: data.allowSMS,
    allowEmail: data.allowEmail,
    primaryLanguage: data.primaryLanguage,
    allergies: data.allergies,
    chronicConditions: data.chronicConditions,
    currentMedications: data.currentMedications,
    patientType: data.patientType,
    abhaId: data.abhaId,
    abhaAddress: data.abhaAddress,
    registrationNumber,
  };

  if (data.aadhaarNumber) {
    const encrypted = encryptAadhaar(data.aadhaarNumber, tenantId);
    createData.aadhaarEncrypted = encrypted.encrypted;
    createData.aadhaarIndex = encrypted.blindIndex;
    createData.aadhaarMasked = encrypted.maskedDisplay;
  }

  return createData;
}

// =============================================================================
// FIELD COMPLETENESS
// =============================================================================

/**
 * Checks if a patient field has a non-empty value
 *
 * @param patient - Patient record to check
 * @param field - Field name to check
 * @returns True if the field has a non-empty value
 */
export function isFieldFilled(patient: PatientRecord, field: string): boolean {
  if (field === "aadhaarNumber") {
    return patient.aadhaarEncrypted !== null && patient.aadhaarEncrypted !== "";
  }
  // Cannot determine emergency contacts from PatientRecord alone
  if (field === "emergencyContacts") return false;

  const value = (patient as unknown as Record<string, unknown>)[field];
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;

  return true;
}

/**
 * Calculates profile completeness percentage for a given workflow
 *
 * @param patient - Patient record to evaluate
 * @param workflow - Workflow type determining required fields
 * @returns Completeness percentage (0–100)
 *
 * @example
 * ```typescript
 * const pct = calculateCompleteness(patient, 'opd') // e.g. 75
 * ```
 */
export function calculateCompleteness(
  patient: PatientRecord,
  workflow: WorkflowType,
): number {
  const requiredFields = WORKFLOW_REQUIRED_FIELDS[workflow];
  if (!requiredFields || requiredFields.length === 0) return 100;

  const filledCount = requiredFields.filter((f) =>
    isFieldFilled(patient, f),
  ).length;

  return Math.round((filledCount / requiredFields.length) * 100);
}

// =============================================================================
// RESPONSE MAPPER
// =============================================================================

/**
 * Maps a PatientRecord to a PatientResponse with completeness for all workflows
 *
 * @param patient - Raw patient record from repository
 * @returns Formatted patient response with profile completeness metrics
 *
 * @example
 * ```typescript
 * const response = toResponse(patientRecord)
 * console.log(response.profileCompleteness) // { quick: 100, opd: 75, ... }
 * ```
 */
export function toResponse(patient: PatientRecord): PatientResponse {
  const profileCompleteness: Record<string, number> = {};
  for (const workflow of ALL_WORKFLOWS) {
    profileCompleteness[workflow] = calculateCompleteness(patient, workflow);
  }

  return {
    id: patient.id,
    tenantId: patient.tenantId,
    registrationNumber: patient.registrationNumber,
    firstName: patient.firstName,
    middleName: patient.middleName,
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth,
    gender: patient.gender.toLowerCase() as "male" | "female" | "other",
    bloodGroup: patient.bloodGroup,
    maritalStatus: patient.maritalStatus,
    phone: patient.phone,
    alternatePhone: patient.alternatePhone,
    email: patient.email,
    whatsappNumber: patient.whatsappNumber,
    allowWhatsApp: patient.allowWhatsApp,
    allowSMS: patient.allowSMS,
    allowEmail: patient.allowEmail,
    primaryLanguage: patient.primaryLanguage,
    address: patient.address,
    city: patient.city,
    state: patient.state,
    pincode: patient.pincode,
    country: patient.country,
    aadhaarMasked: patient.aadhaarMasked,
    abhaId: patient.abhaId,
    abhaAddress: patient.abhaAddress,
    allergies: patient.allergies,
    chronicConditions: patient.chronicConditions,
    currentMedications: patient.currentMedications,
    patientType: patient.patientType,
    profileCompleteness,
    status: patient.status,
    createdAt: patient.createdAt,
    updatedAt: patient.updatedAt,
  };
}
