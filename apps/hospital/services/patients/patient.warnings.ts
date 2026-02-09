/**
 * Patient Contextual Validation Warnings
 * Location: apps/hospital/services/patients/patient.warnings.ts
 *
 * Generates workflow-specific validation warnings for patient records.
 * Warns staff about missing data required for specific workflows
 * (OPD, IPD, billing, etc.) per Requirements 29.1-29.6.
 *
 * @module PatientWarnings
 */

import type { PatientRecord } from "./patient.repository";
import {
  WORKFLOW_REQUIRED_FIELDS,
  ALL_WORKFLOWS,
  isFieldFilled,
  type WorkflowType,
} from "./patient.helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Severity of a contextual validation warning */
export type WarningSeverity = "blocking" | "warning";

/** Contextual validation warning for workflow-specific missing data */
export interface ContextualWarning {
  code: "MISSING_FOR_WORKFLOW";
  workflow: WorkflowType;
  message: string;
  missingFields: string[];
  severity: WarningSeverity;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Human-readable messages for workflow-specific missing data */
const WORKFLOW_WARNING_MESSAGES: Record<WorkflowType, string> = {
  quick: "Missing fields for basic registration",
  opd: "Missing clinical data for OPD workflow",
  ipd: "Missing required data for IPD admission",
  emergency: "Missing critical data for emergency workflow",
  billing: "Missing data for billing workflow",
};

/** Workflows that produce blocking warnings (vs informational) */
const BLOCKING_WORKFLOWS: ReadonlySet<WorkflowType> = new Set<WorkflowType>([
  "ipd",
]);

// =============================================================================
// WARNING GENERATION
// =============================================================================

/**
 * Generates contextual validation warnings for all workflows with missing fields
 *
 * Returns warnings only for workflows where the patient has incomplete data,
 * with severity based on workflow criticality (IPD = blocking, others = warning).
 *
 * @param patient - Patient record to evaluate
 * @returns Array of contextual warnings for workflows with missing fields
 *
 * @example
 * ```typescript
 * const warnings = generateContextualWarnings(patient)
 * // [{ code: 'MISSING_FOR_WORKFLOW', workflow: 'ipd', severity: 'blocking', ... }]
 * ```
 */
export function generateContextualWarnings(
  patient: PatientRecord,
): ContextualWarning[] {
  const warnings: ContextualWarning[] = [];

  for (const workflow of ALL_WORKFLOWS) {
    const missingFields = getMissingFields(patient, workflow);
    if (missingFields.length === 0) continue;

    warnings.push({
      code: "MISSING_FOR_WORKFLOW",
      workflow,
      message: WORKFLOW_WARNING_MESSAGES[workflow],
      missingFields,
      severity: BLOCKING_WORKFLOWS.has(workflow) ? "blocking" : "warning",
    });
  }

  return warnings;
}

/**
 * Returns the list of missing required fields for a given workflow
 *
 * @param patient - Patient record to evaluate
 * @param workflow - Workflow type determining required fields
 * @returns Array of field names that are missing
 */
function getMissingFields(
  patient: PatientRecord,
  workflow: WorkflowType,
): string[] {
  const requiredFields = WORKFLOW_REQUIRED_FIELDS[workflow];
  if (!requiredFields) return [];

  return requiredFields.filter((field) => !isFieldFilled(patient, field));
}
