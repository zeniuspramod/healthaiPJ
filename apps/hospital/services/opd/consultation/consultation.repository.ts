/**
 * Consultation Repository
 *
 * Data access layer for the OPD Consultation domain.
 * Wraps ConsultationNote, Diagnosis, and Icd10Code Prisma models.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module ConsultationRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  ConsultationResponse,
  DiagnosisResponse,
  Icd10SearchResult,
  UpdateConsultation,
} from "./consultation.contract";
import { consultationDatabaseError } from "./consultation.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum ICD-10 search results returned */
const ICD10_SEARCH_LIMIT = 20;

/** Prisma include clause for note queries with appointment vitals */
const NOTE_INCLUDE = { appointment: { select: { vitalsData: true } } } as const;

/** Direct ConsultationNote columns eligible for partial update */
const DIRECT_FIELDS = [
  "chiefComplaint",
  "historyOfPresentIllness",
  "generalExamination",
  "systemicExamination",
  "provisionalDiagnosis",
  "finalDiagnosis",
  "treatmentPlan",
  "investigationsOrdered",
  "followUpAdvice",
  "dietaryAdvice",
  "lifestyleAdvice",
] as const;

/** SOAP shorthand → ConsultationNote column mapping */
const SOAP_MAP: Record<string, string> = {
  subjective: "historyOfPresentIllness",
  objective: "generalExamination",
  assessment: "provisionalDiagnosis",
  plan: "treatmentPlan",
};

// =============================================================================
// TYPES — Raw Prisma record shapes and input data
// =============================================================================

/** Nullable string shorthand for clinical text fields */
type NS = string | null;

/** Raw ConsultationNote record from Prisma */
interface NoteRecord {
  id: string;
  appointmentId: string;
  patientId: string;
  providerId: string;
  chiefComplaint: NS;
  historyOfPresentIllness: NS;
  generalExamination: NS;
  systemicExamination: NS;
  provisionalDiagnosis: NS;
  finalDiagnosis: NS;
  treatmentPlan: NS;
  investigationsOrdered: NS;
  followUpAdvice: NS;
  dietaryAdvice: NS;
  lifestyleAdvice: NS;
  vitals: Record<string, unknown> | null;
  isFinalized: boolean;
  finalizedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  appointment?: { vitalsData: Record<string, unknown> | null };
}

/** Raw Diagnosis record from Prisma */
interface DiagRecord {
  id: string;
  icd10Code: string;
  diagnosisName: string;
  diagnosisType: string;
  severity: NS;
  clinicalNotes: NS;
  createdAt: Date;
}

/** Raw Icd10Code record from Prisma */
interface Icd10Record {
  code: string;
  name: string;
  category: NS;
  chapter: NS;
}

/** Data required to create a new Diagnosis record */
export interface CreateDiagnosisData {
  tenantId: string;
  patientId: string;
  medicalRecordId?: string | null;
  diagnosisCode: string;
  diagnosisName: string;
  icd10Code: string;
  icd10Category?: NS;
  icd10Chapter?: NS;
  diagnosisType: string;
  isPrimary?: boolean;
  severity?: NS;
  clinicalNotes?: NS;
  diagnosedBy?: NS;
}

// =============================================================================
// HELPERS
// =============================================================================

/** Maps a raw Diagnosis record to the contract DiagnosisResponse */
function toDiagnosisResponse(r: DiagRecord): DiagnosisResponse {
  return {
    id: r.id,
    icd10Code: r.icd10Code,
    diagnosisName: r.diagnosisName,
    diagnosisType: r.diagnosisType,
    severity: r.severity,
    notes: r.clinicalNotes,
    createdAt: r.createdAt,
  };
}

/** Maps a raw ConsultationNote + diagnoses to the contract ConsultationResponse */
function toConsultationResponse(
  r: NoteRecord,
  diagnoses: DiagnosisResponse[],
): ConsultationResponse {
  const vitals = r.appointment?.vitalsData ?? r.vitals ?? null;
  return {
    id: r.id,
    appointmentId: r.appointmentId,
    patientId: r.patientId,
    providerId: r.providerId,
    chiefComplaint: r.chiefComplaint,
    historyOfPresentIllness: r.historyOfPresentIllness,
    generalExamination: r.generalExamination,
    systemicExamination: r.systemicExamination,
    provisionalDiagnosis: r.provisionalDiagnosis,
    finalDiagnosis: r.finalDiagnosis,
    treatmentPlan: r.treatmentPlan,
    investigationsOrdered: r.investigationsOrdered,
    followUpAdvice: r.followUpAdvice,
    dietaryAdvice: r.dietaryAdvice,
    lifestyleAdvice: r.lifestyleAdvice,
    subjective: r.historyOfPresentIllness,
    objective: r.generalExamination,
    assessment: r.provisionalDiagnosis,
    plan: r.treatmentPlan,
    vitals: vitals as Record<string, unknown> | null,
    diagnoses,
    isFinalized: r.isFinalized,
    finalizedAt: r.finalizedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

/** Maps a raw Icd10Code record to the contract Icd10SearchResult (isFavorite set by service) */
function toIcd10SearchResult(r: Icd10Record): Icd10SearchResult {
  return {
    code: r.code,
    name: r.name,
    category: r.category,
    chapter: r.chapter,
    isFavorite: false,
  };
}

/** Fetches patient diagnoses and assembles a full ConsultationResponse from a note */
async function assembleNoteWithDiagnoses(
  tenantId: string,
  note: NoteRecord,
): Promise<ConsultationResponse> {
  const { db } = await getHospitalTenantContext(tenantId);
  const records = (await db.diagnosis.findMany({
    where: { tenantId, patientId: note.patientId },
    orderBy: { createdAt: "desc" },
  })) as unknown as DiagRecord[];
  return toConsultationResponse(note, records.map(toDiagnosisResponse));
}

/** Builds a Prisma-compatible partial update object from consultation input */
function buildUpdateData(data: UpdateConsultation): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of DIRECT_FIELDS) {
    if (data[field] !== undefined) result[field] = data[field];
  }
  for (const [soap, column] of Object.entries(SOAP_MAP)) {
    const value = data[soap as keyof UpdateConsultation];
    if (value !== undefined) result[column] = value;
  }
  return result;
}

/** Wraps a repository operation with domain error handling */
async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && error.name === "OpdConsultationError")
      throw error;
    throw consultationDatabaseError(operation);
  }
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Consultation Repository — Data access for OPD consultation operations
 *
 * Wraps ConsultationNote, Diagnosis, and Icd10Code Prisma models.
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @class ConsultationRepository
 */
export class ConsultationRepository {
  /**
   * Finds a consultation note by appointment ID with vitals and diagnoses.
   * Returns null if no ConsultationNote exists (service layer creates one).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to find the consultation for
   * @returns ConsultationResponse or null
   * @throws {OpdConsultationError} If database operation fails
   */
  static async findByAppointmentId(
    tenantId: string,
    appointmentId: string,
  ): Promise<ConsultationResponse | null> {
    return withErrorHandling("findByAppointmentId", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const note = (await db.consultationNote.findFirst({
        where: { tenantId, appointmentId },
        include: NOTE_INCLUDE,
        orderBy: { createdAt: "desc" },
      })) as unknown as NoteRecord | null;
      if (!note) return null;
      return assembleNoteWithDiagnoses(tenantId, note);
    });
  }

  /**
   * Updates a consultation note with partial data, preserving unchanged fields
   *
   * @param tenantId - Tenant identifier for isolation
   * @param noteId - ConsultationNote ID to update
   * @param data - Partial update fields (only provided fields are updated)
   * @returns Updated ConsultationResponse
   * @throws {OpdConsultationError} If database operation fails
   */
  static async updateNote(
    tenantId: string,
    noteId: string,
    data: UpdateConsultation,
  ): Promise<ConsultationResponse> {
    return withErrorHandling("updateNote", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const updated = (await db.consultationNote.update({
        where: { id: noteId },
        data: buildUpdateData(data),
        include: NOTE_INCLUDE,
      })) as unknown as NoteRecord;
      return assembleNoteWithDiagnoses(tenantId, updated);
    });
  }

  /**
   * Creates a new Diagnosis record linked to a patient
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Diagnosis record data to create
   * @returns Created DiagnosisResponse
   * @throws {OpdConsultationError} If database operation fails
   */
  static async addDiagnosis(
    tenantId: string,
    data: CreateDiagnosisData,
  ): Promise<DiagnosisResponse> {
    return withErrorHandling("addDiagnosis", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const created = (await db.diagnosis.create({
        data: {
          tenantId: data.tenantId,
          patientId: data.patientId,
          medicalRecordId: data.medicalRecordId ?? null,
          diagnosisCode: data.diagnosisCode,
          diagnosisName: data.diagnosisName,
          icd10Code: data.icd10Code,
          icd10Category: data.icd10Category ?? null,
          icd10Chapter: data.icd10Chapter ?? null,
          diagnosisType: data.diagnosisType,
          isPrimary: data.isPrimary ?? false,
          severity: data.severity ?? null,
          clinicalNotes: data.clinicalNotes ?? null,
          diagnosedBy: data.diagnosedBy ?? null,
        },
      })) as unknown as DiagRecord;
      return toDiagnosisResponse(created);
    });
  }

  /**
   * Finds all diagnoses for a patient within a tenant
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Patient ID to find diagnoses for
   * @returns Array of DiagnosisResponse records
   * @throws {OpdConsultationError} If database operation fails
   */
  static async findDiagnosesByAppointment(
    tenantId: string,
    patientId: string,
  ): Promise<DiagnosisResponse[]> {
    return withErrorHandling("findDiagnosesByAppointment", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.diagnosis.findMany({
        where: { tenantId, patientId },
        orderBy: { createdAt: "desc" },
      })) as unknown as DiagRecord[];
      return records.map(toDiagnosisResponse);
    });
  }

  /**
   * Marks a consultation note as finalized (isFinalized=true, isDraft=false)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param noteId - ConsultationNote ID to finalize
   * @returns Updated ConsultationResponse
   * @throws {OpdConsultationError} If database operation fails
   */
  static async markFinalized(
    tenantId: string,
    noteId: string,
  ): Promise<ConsultationResponse> {
    return withErrorHandling("markFinalized", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const updated = (await db.consultationNote.update({
        where: { id: noteId },
        data: { isFinalized: true, isDraft: false, finalizedAt: new Date() },
        include: NOTE_INCLUDE,
      })) as unknown as NoteRecord;
      return assembleNoteWithDiagnoses(tenantId, updated);
    });
  }

  /**
   * Searches ICD-10 codes by partial match on code or name.
   * Results ordered by isCommon desc, name asc. isFavorite set by service layer.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param query - Search query string for partial matching
   * @returns Array of Icd10SearchResult records
   * @throws {OpdConsultationError} If database operation fails
   */
  static async searchIcd10(
    tenantId: string,
    query: string,
  ): Promise<Icd10SearchResult[]> {
    return withErrorHandling("searchIcd10", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.icd10Code.findMany({
        where: {
          tenantId,
          isActive: true,
          OR: [
            { code: { contains: query, mode: "insensitive" } },
            { name: { contains: query, mode: "insensitive" } },
          ],
        },
        orderBy: [{ isCommon: "desc" }, { name: "asc" }],
        take: ICD10_SEARCH_LIMIT,
      })) as unknown as Icd10Record[];
      return records.map(toIcd10SearchResult);
    });
  }
}
