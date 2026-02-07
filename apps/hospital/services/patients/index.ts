/**
 * Patient Domain Exports
 * Location: apps/hospital/services/patients/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./patient.contract";

// Helpers (client-safe types and constants)
export {
  ALL_WORKFLOWS,
  WORKFLOW_REQUIRED_FIELDS,
  isFieldFilled,
} from "./patient.helpers";
export type { WorkflowType } from "./patient.helpers";

// Warnings (client-safe types)
export type { ContextualWarning } from "./patient.warnings";

// Errors (client-safe)
export * from "./patient.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { PatientService } from '@/services/patients/patient.service'
// import { PatientRepository } from '@/services/patients/patient.repository'
