/**
 * Template Engine
 * Location: apps/hospital/services/opd/shared/templates.ts
 *
 * Manages clinical templates for the OPD consultation workspace quick-pick UX.
 * Queries the ClinicalTemplate model to provide chief complaint templates,
 * SOAP auto-fill, examination checklists, Rx templates, and investigation panels.
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @module TemplateEngine
 */

import { getHospitalTenantContext } from "@healthai/database";

import type {
  ComplaintTemplate,
  ComplaintTemplateContent,
  ExamTemplate,
  ExamTemplateContent,
  InvestigationCategory,
  InvestigationPanelContent,
  RawTemplateRecord,
  RxTemplate,
  RxTemplateContent,
  SoapTemplate,
} from "./templates.types";

// Re-export all types for consumer convenience
export type {
  CommonDiagnosis,
  ComplaintTemplate,
  ComplaintTemplateContent,
  ExamFinding,
  ExamTemplate,
  ExamTemplateContent,
  InvestigationCategory,
  InvestigationPanelContent,
  InvestigationTest,
  RawTemplateRecord,
  RxMedication,
  RxTemplate,
  RxTemplateContent,
  SoapTemplate,
} from "./templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Template type identifiers matching ClinicalTemplate.templateType values */
const TEMPLATE_TYPES = {
  COMPLAINT: "complaint",
  EXAMINATION: "examination",
  RX_TEMPLATE: "rx_template",
  INVESTIGATION_PANEL: "investigation_panel",
} as const;

/** Default sort order for template queries */
const DEFAULT_ORDER_BY = [
  { sortOrder: "asc" as const },
  { name: "asc" as const },
];

/** Error name used for re-throw detection */
const ERROR_NAME = "TemplateEngineError";

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Casts a raw Prisma JSON field to a typed content interface
 *
 * @param content - Raw JSON content from Prisma
 * @returns Typed content object
 */
function castContent<T>(content: unknown): T {
  return content as unknown as T;
}

/**
 * Maps a raw template record to a typed response with cast content
 *
 * @param record - Raw ClinicalTemplate record from Prisma
 * @returns Typed template response with id, name, code, category, and cast content
 */
function toTypedTemplate<T>(record: RawTemplateRecord): {
  id: string;
  name: string;
  code: string | null;
  category: string | null;
  content: T;
} {
  return {
    id: record.id,
    name: record.name,
    code: record.code,
    category: record.category,
    content: castContent<T>(record.content),
  };
}

/**
 * Wraps a template engine operation with standardized error handling
 *
 * @param operation - Name of the operation for error context
 * @param fn - Async function to execute
 * @returns Result of the operation
 * @throws {Error} TemplateEngineError with operation context
 */
async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && error.name === ERROR_NAME) throw error;
    const wrapped = new Error(`Template engine operation failed: ${operation}`);
    wrapped.name = ERROR_NAME;
    throw wrapped;
  }
}

/**
 * Creates a TemplateEngineError for not-found scenarios
 *
 * @param entity - Description of the entity not found
 * @returns Error with TemplateEngineError name
 */
function notFoundError(entity: string): Error {
  const err = new Error(`${entity} not found`);
  err.name = ERROR_NAME;
  return err;
}

// =============================================================================
// TEMPLATE ENGINE
// =============================================================================

/**
 * Template Engine — Manages clinical templates for quick-pick UX
 *
 * Provides access to chief complaint templates, SOAP auto-fill data,
 * examination checklists, Rx templates, and investigation panels.
 * All queries enforce tenant isolation and filter by active status.
 *
 * @class TemplateEngine
 */
export class TemplateEngine {
  /**
   * Gets all active chief complaint templates for a tenant
   *
   * Returns complaint templates ordered by sortOrder and name,
   * each containing SOAP auto-fill content and common diagnoses.
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Array of ComplaintTemplate records
   * @throws {Error} TemplateEngineError if database operation fails
   *
   * @example
   * ```typescript
   * const templates = await TemplateEngine.getComplaintTemplates('tenant_1')
   * // [{ id, name: "Fever", content: { subjective, objective, ... } }, ...]
   * ```
   */
  static async getComplaintTemplates(
    tenantId: string,
  ): Promise<ComplaintTemplate[]> {
    return withErrorHandling("getComplaintTemplates", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.clinicalTemplate.findMany({
        where: {
          tenantId,
          templateType: TEMPLATE_TYPES.COMPLAINT,
          isActive: true,
        },
        orderBy: DEFAULT_ORDER_BY,
      })) as unknown as RawTemplateRecord[];
      return records.map(toTypedTemplate<ComplaintTemplateContent>);
    });
  }

  /**
   * Gets SOAP auto-fill data for a specific complaint template
   *
   * Retrieves a complaint template by ID and extracts its SOAP sections
   * (subjective, objective, assessment, plan) plus common diagnoses
   * for one-tap consultation pre-population.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param complaintId - ClinicalTemplate ID for the complaint
   * @returns SoapTemplate with auto-fill data
   * @throws {Error} TemplateEngineError if template not found or database fails
   *
   * @example
   * ```typescript
   * const soap = await TemplateEngine.getSoapTemplate('tenant_1', 'tmpl_fever')
   * // { subjective: "Duration of fever...", objective: "Check temp...", ... }
   * ```
   */
  static async getSoapTemplate(
    tenantId: string,
    complaintId: string,
  ): Promise<SoapTemplate> {
    return withErrorHandling("getSoapTemplate", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const record = (await db.clinicalTemplate.findFirst({
        where: { id: complaintId, tenantId, isActive: true },
      })) as unknown as RawTemplateRecord | null;

      if (!record) throw notFoundError("Complaint template");

      const content = castContent<ComplaintTemplateContent>(record.content);
      return {
        subjective: content.subjective ?? null,
        objective: content.objective ?? null,
        assessment: content.assessment ?? null,
        plan: content.plan ?? null,
        commonDiagnoses: content.commonDiagnoses ?? [],
      };
    });
  }

  /**
   * Gets examination templates filtered by body system
   *
   * Returns examination templates matching the specified body system
   * (e.g., "Cardiovascular", "Respiratory"), each containing checkbox-style
   * findings for tap-to-select documentation.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param system - Body system to filter by (matched against category field)
   * @returns Array of ExamTemplate records for the specified system
   * @throws {Error} TemplateEngineError if database operation fails
   *
   * @example
   * ```typescript
   * const exams = await TemplateEngine.getExaminationTemplates('tenant_1', 'Cardiovascular')
   * // [{ id, name: "Cardiovascular Exam", content: { system, findings: [...] } }]
   * ```
   */
  static async getExaminationTemplates(
    tenantId: string,
    system: string,
  ): Promise<ExamTemplate[]> {
    return withErrorHandling("getExaminationTemplates", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.clinicalTemplate.findMany({
        where: {
          tenantId,
          templateType: TEMPLATE_TYPES.EXAMINATION,
          isActive: true,
          category: { equals: system, mode: "insensitive" },
        },
        orderBy: DEFAULT_ORDER_BY,
      })) as unknown as RawTemplateRecord[];
      return records.map(toTypedTemplate<ExamTemplateContent>);
    });
  }

  /**
   * Gets Rx templates for a provider (provider-specific + system templates)
   *
   * Returns prescription templates that are either system/tenant-level
   * (providerId is null) or specific to the given provider. Enables
   * one-tap prescription combos for common diagnoses.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider ID to include provider-specific templates
   * @returns Array of RxTemplate records
   * @throws {Error} TemplateEngineError if database operation fails
   *
   * @example
   * ```typescript
   * const rxTemplates = await TemplateEngine.getRxTemplates('tenant_1', 'doc_123')
   * // [{ id, name: "Diabetes Rx", content: { medications: [...] } }, ...]
   * ```
   */
  static async getRxTemplates(
    tenantId: string,
    providerId: string,
  ): Promise<RxTemplate[]> {
    return withErrorHandling("getRxTemplates", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.clinicalTemplate.findMany({
        where: {
          tenantId,
          templateType: TEMPLATE_TYPES.RX_TEMPLATE,
          isActive: true,
          OR: [{ providerId }, { providerId: null }],
        },
        orderBy: DEFAULT_ORDER_BY,
      })) as unknown as RawTemplateRecord[];
      return records.map(toTypedTemplate<RxTemplateContent>);
    });
  }

  /**
   * Gets all active investigation panel categories for a tenant
   *
   * Returns investigation panels (Common Labs, Imaging, Specialized)
   * each containing categorized tests for one-tap ordering from the
   * consultation workspace.
   *
   * @param tenantId - Tenant identifier for isolation
   * @returns Array of InvestigationCategory records
   * @throws {Error} TemplateEngineError if database operation fails
   *
   * @example
   * ```typescript
   * const categories = await TemplateEngine.getInvestigationCategories('tenant_1')
   * // [{ id, name: "Common Labs", content: { tests: [{ name: "CBC", ... }] } }, ...]
   * ```
   */
  static async getInvestigationCategories(
    tenantId: string,
  ): Promise<InvestigationCategory[]> {
    return withErrorHandling("getInvestigationCategories", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const records = (await db.clinicalTemplate.findMany({
        where: {
          tenantId,
          templateType: TEMPLATE_TYPES.INVESTIGATION_PANEL,
          isActive: true,
        },
        orderBy: DEFAULT_ORDER_BY,
      })) as unknown as RawTemplateRecord[];
      return records.map(toTypedTemplate<InvestigationPanelContent>);
    });
  }
}
