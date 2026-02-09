/**
 * E-Prescription Generator
 * Location: apps/hospital/services/opd/prescription/prescription.eprescription.ts
 *
 * Generates structured e-prescription documents from finalized Prescription records.
 * The document contains all data needed to render a printable or shareable
 * e-prescription: patient details, provider details with registration number,
 * all medications with dosage instructions, drug schedule warnings, and a
 * digital signature placeholder.
 *
 * @module EPrescriptionGenerator
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  EPrescription,
  EPrescriptionMedication,
  PrescriptionResponse,
} from "./prescription.contract";
import {
  isOpdPrescriptionError,
  prescriptionDatabaseError,
  prescriptionNotFoundError,
} from "./prescription.errors";
import { PrescriptionRepository } from "./prescription.repository";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Drug schedules that require a warning badge on the e-prescription */
const SCHEDULED_DRUG_TYPES = new Set(["H", "H1", "X"]);

// =============================================================================
// TYPES
// =============================================================================

/** Patient details for the e-prescription header */
interface PatientForEPrescription {
  id: string;
  name: string | null;
}

/** Provider details for the e-prescription header */
interface ProviderForEPrescription {
  id: string;
  name: string;
  registrationNumber: string | null;
  signature: string | null;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Fetches patient details for the e-prescription header
 *
 * @param tenantId - Tenant identifier for isolation
 * @param patientId - Patient ID from the prescription
 * @returns Patient details with name
 */
async function fetchPatientDetails(
  tenantId: string,
  patientId: string,
): Promise<PatientForEPrescription> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const patient = await db.patient.findFirst({
      where: { id: patientId, tenantId },
      select: { id: true, firstName: true, lastName: true },
    });
    const name = patient
      ? `${patient.firstName ?? ""} ${patient.lastName ?? ""}`.trim() || null
      : null;
    return { id: patientId, name };
  } catch {
    return { id: patientId, name: null };
  }
}

/**
 * Fetches provider details from the first prescription record
 *
 * @param rx - First prescription record with provider fields
 * @returns Provider details for the e-prescription header
 */
function extractProviderFromRx(
  rx: PrescriptionResponse & {
    providerName?: string;
    providerRegistrationNumber?: string | null;
    providerSignature?: string | null;
  },
): ProviderForEPrescription {
  return {
    id: "",
    name: rx.providerName ?? "Unknown Provider",
    registrationNumber: rx.providerRegistrationNumber ?? null,
    signature: rx.providerSignature ?? null,
  };
}

/**
 * Maps a PrescriptionResponse to an EPrescriptionMedication entry
 *
 * @param rx - Prescription record to map
 * @returns E-prescription medication entry
 */
function toEPrescriptionMedication(
  rx: PrescriptionResponse,
): EPrescriptionMedication {
  return {
    medicationName: rx.medicationName,
    genericName: rx.genericName,
    dosage: rx.dosage,
    dosageForm: rx.dosageForm,
    route: rx.route,
    frequency: rx.frequency,
    duration: rx.duration,
    quantity: rx.quantity,
    quantityUnit: rx.quantityUnit,
    instructions: rx.instructions,
    drugSchedule: rx.drugSchedule,
    substitutionAllowed: rx.substitutionAllowed,
  };
}

/**
 * Checks if any prescription in the list contains a scheduled drug
 *
 * @param prescriptions - Array of prescription records
 * @returns True if any medication has drug schedule H, H1, or X
 */
function containsScheduledDrugs(
  prescriptions: PrescriptionResponse[],
): boolean {
  return prescriptions.some(
    (rx) => rx.drugSchedule && SCHEDULED_DRUG_TYPES.has(rx.drugSchedule),
  );
}

// =============================================================================
// GENERATOR
// =============================================================================

/**
 * Generates a structured e-prescription document from prescription record IDs
 *
 * Fetches prescription records, patient details, and assembles a complete
 * e-prescription document with all medications, provider details, and
 * drug schedule warnings.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param prescriptionIds - Array of Prescription record IDs to include
 * @returns Structured EPrescription document
 * @throws {OpdPrescriptionError} If no prescriptions found or database fails
 *
 * @example
 * ```typescript
 * const doc = await generateEPrescriptionDocument('t1', ['rx_001', 'rx_002'])
 * // { prescriptionDate: '...', patient: {...}, provider: {...}, medications: [...] }
 * ```
 */
export async function generateEPrescriptionDocument(
  tenantId: string,
  prescriptionIds: string[],
): Promise<EPrescription> {
  try {
    const prescriptions = await PrescriptionRepository.findByIds(
      tenantId,
      prescriptionIds,
    );
    if (prescriptions.length === 0) {
      throw prescriptionNotFoundError();
    }

    const firstRx = prescriptions[0]!;
    const patient = await fetchPatientDetails(tenantId, firstRx.id);
    const provider = await fetchProviderFromDb(tenantId, prescriptionIds);

    return {
      prescriptionDate: firstRx.createdAt.toISOString(),
      prescriptionNumbers: prescriptions.map((rx) => rx.prescriptionNumber),
      patient,
      provider,
      medications: prescriptions.map(toEPrescriptionMedication),
      hasScheduledDrugs: containsScheduledDrugs(prescriptions),
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (isOpdPrescriptionError(error)) throw error;
    throw prescriptionDatabaseError("generateEPrescription");
  }
}

/**
 * Fetches provider details from the raw prescription records in the database
 *
 * The PrescriptionResponse contract doesn't include provider fields,
 * so we query the raw record for providerName and providerRegistrationNumber.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param prescriptionIds - Prescription IDs to look up provider from
 * @returns Provider details for the e-prescription header
 */
async function fetchProviderFromDb(
  tenantId: string,
  prescriptionIds: string[],
): Promise<ProviderForEPrescription> {
  try {
    const { db } = await getHospitalTenantContext(tenantId);
    const rx = await db.prescription.findFirst({
      where: { tenantId, id: { in: prescriptionIds } },
      select: {
        providerId: true,
        providerName: true,
        providerRegistrationNumber: true,
        providerSignature: true,
      },
    });
    if (!rx)
      return {
        id: "",
        name: "Unknown Provider",
        registrationNumber: null,
        signature: null,
      };
    return {
      id: rx.providerId,
      name: rx.providerName ?? "Unknown Provider",
      registrationNumber: rx.providerRegistrationNumber ?? null,
      signature: rx.providerSignature ?? null,
    };
  } catch {
    return {
      id: "",
      name: "Unknown Provider",
      registrationNumber: null,
      signature: null,
    };
  }
}
