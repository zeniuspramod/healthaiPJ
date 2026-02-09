/**
 * Template Engine Types
 * Location: apps/hospital/services/opd/shared/templates.types.ts
 *
 * TypeScript interfaces for ClinicalTemplate content shapes and
 * response types used by the Template Engine. Provides typed access
 * to the structured JSON stored in ClinicalTemplate.content.
 *
 * @module TemplateEngineTypes
 */

// =============================================================================
// CONTENT INTERFACES — Typed shapes for ClinicalTemplate.content JSON
// =============================================================================

/** Diagnosis reference within a complaint template */
export interface CommonDiagnosis {
  /** ICD-10 code (e.g., "J06.9") */
  code: string;
  /** Diagnosis display name */
  name: string;
}

/** Structured content for complaint-type templates */
export interface ComplaintTemplateContent {
  /** Suggested subjective history questions */
  subjective?: string;
  /** Suggested objective examination points */
  objective?: string;
  /** Suggested assessment / differential diagnoses */
  assessment?: string;
  /** Suggested treatment plan */
  plan?: string;
  /** Common diagnoses associated with this complaint */
  commonDiagnoses?: CommonDiagnosis[];
}

/** Individual examination finding with selectable options */
export interface ExamFinding {
  /** Finding name (e.g., "Heart Sounds") */
  name: string;
  /** Selectable options (e.g., ["Normal S1 S2", "Murmur", "Gallop"]) */
  options: string[];
}

/** Structured content for examination-type templates */
export interface ExamTemplateContent {
  /** Body system (e.g., "Cardiovascular") */
  system: string;
  /** Examination findings with selectable options */
  findings: ExamFinding[];
}

/** Medication entry within an Rx template */
export interface RxMedication {
  /** Medication name */
  name: string;
  /** Dosage (e.g., "500mg") */
  dosage: string;
  /** Frequency (e.g., "BD") */
  frequency: string;
  /** Route (e.g., "oral") */
  route: string;
  /** Duration (e.g., "5 days") */
  duration: string;
}

/** Structured content for rx_template-type templates */
export interface RxTemplateContent {
  /** Associated diagnosis code for template matching */
  diagnosisCode?: string;
  /** Pre-configured medications for one-tap prescription */
  medications: RxMedication[];
}

/** Individual test within an investigation panel */
export interface InvestigationTest {
  /** Test name (e.g., "CBC") */
  name: string;
  /** Test code for ordering */
  code?: string;
  /** Test type (e.g., "lab", "imaging") */
  type: string;
}

/** Structured content for investigation_panel-type templates */
export interface InvestigationPanelContent {
  /** Panel category (e.g., "Common Labs") */
  category: string;
  /** Tests included in this panel */
  tests: InvestigationTest[];
}

// =============================================================================
// RESPONSE TYPES — Template records with typed content
// =============================================================================

/** Complaint template response for quick-pick chief complaint selection */
export interface ComplaintTemplate {
  /** Template record ID */
  id: string;
  /** Display name (e.g., "Fever") */
  name: string;
  /** Short code for quick lookup */
  code: string | null;
  /** Grouping category */
  category: string | null;
  /** Typed complaint content with SOAP sections */
  content: ComplaintTemplateContent;
}

/** SOAP auto-fill data extracted from a complaint template */
export interface SoapTemplate {
  /** Suggested subjective history questions */
  subjective: string | null;
  /** Suggested objective examination points */
  objective: string | null;
  /** Suggested assessment / differential diagnoses */
  assessment: string | null;
  /** Suggested treatment plan */
  plan: string | null;
  /** Common diagnoses for quick-pick */
  commonDiagnoses: CommonDiagnosis[];
}

/** Examination template response for system-wise exam checklists */
export interface ExamTemplate {
  /** Template record ID */
  id: string;
  /** Display name (e.g., "Cardiovascular Exam") */
  name: string;
  /** Short code for quick lookup */
  code: string | null;
  /** Grouping category */
  category: string | null;
  /** Typed examination content with findings */
  content: ExamTemplateContent;
}

/** Rx template response for saved prescription combos */
export interface RxTemplate {
  /** Template record ID */
  id: string;
  /** Display name (e.g., "Diabetes Rx") */
  name: string;
  /** Short code for quick lookup */
  code: string | null;
  /** Grouping category */
  category: string | null;
  /** Typed Rx content with medications */
  content: RxTemplateContent;
}

/** Investigation category response for quick-pick ordering */
export interface InvestigationCategory {
  /** Template record ID */
  id: string;
  /** Display name (e.g., "Common Labs") */
  name: string;
  /** Short code for quick lookup */
  code: string | null;
  /** Grouping category */
  category: string | null;
  /** Typed investigation panel content with tests */
  content: InvestigationPanelContent;
}

// =============================================================================
// RAW PRISMA RECORD TYPE
// =============================================================================

/** Raw ClinicalTemplate record shape from Prisma queries */
export interface RawTemplateRecord {
  /** Template record ID */
  id: string;
  /** Display name */
  name: string;
  /** Short code for quick lookup */
  code: string | null;
  /** Grouping category */
  category: string | null;
  /** Raw JSON content (cast to typed interface by mappers) */
  content: unknown;
}
