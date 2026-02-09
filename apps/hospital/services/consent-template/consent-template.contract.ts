/**
 * Consent Template Contract
 * Location: apps/hospital/services/consent-template/consent-template.contract.ts
 * Requirements: 10.1-10.11
 *
 * Defines schemas and types for Consent Template domain.
 * Supports DPDP Act 2023 compliance with multi-language content,
 * trigger events, signature methods, and data scope definitions.
 */

import { z } from "zod";

// =============================================================================
// ENUMS
// =============================================================================

export const consentTypeEnum = z.enum([
  "DATA_SHARING",
  "TELEMEDICINE",
  "RESEARCH",
  "INSURANCE",
  "MARKETING",
  "SURGERY",
  "ANESTHESIA",
  "BLOOD_TRANSFUSION",
  "PROCEDURE",
  "TREATMENT",
  "SENSITIVE",
]);
export type ConsentType = z.infer<typeof consentTypeEnum>;

export const triggerEventEnum = z.enum([
  "registration",
  "admission",
  "pre_surgery",
  "pre_procedure",
  "on_demand",
]);
export type TriggerEvent = z.infer<typeof triggerEventEnum>;

export const signatoryTypeEnum = z.enum(["patient", "guardian", "legal_rep"]);
export type SignatoryType = z.infer<typeof signatoryTypeEnum>;

export const signatureMethodEnum = z.enum([
  "digital",
  "physical",
  "aadhaar_esign",
]);
export type SignatureMethod = z.infer<typeof signatureMethodEnum>;

export const dataScopeEnum = z.enum([
  "medical_records",
  "lab_results",
  "prescriptions",
  "imaging",
  "billing",
  "insurance_claims",
  "demographics",
]);
export type DataScope = z.infer<typeof dataScopeEnum>;

// =============================================================================
// CONTENT SCHEMA (Multi-language)
// =============================================================================

export const contentLanguageSchema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Body content is required"),
});

export const contentSchema = z
  .record(z.string(), contentLanguageSchema)
  .refine(
    (content) => Object.keys(content).length > 0,
    "At least one language content is required",
  )
  .refine((content) => "en" in content, "English (en) content is required");

// =============================================================================
// CREATE SCHEMA
// =============================================================================

export const createConsentTemplateRequestSchema = z.object({
  code: z
    .string()
    .min(2, "Code must be at least 2 characters")
    .max(50, "Code must not exceed 50 characters")
    .toUpperCase()
    .trim()
    .regex(
      /^[A-Z0-9_]+$/,
      "Code must contain only uppercase letters, numbers, and underscores",
    ),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(200, "Name must not exceed 200 characters")
    .trim(),
  version: z.string().min(1, "Version is required"),
  consentType: consentTypeEnum,
  category: z.string().max(100).optional().nullable(),
  triggerEvent: triggerEventEnum,
  isRequired: z.boolean().default(false),
  departments: z.array(z.string()).default(["all"]),
  defaultDurationDays: z.coerce.number().int().positive().optional().nullable(),
  isRenewable: z.boolean().default(true),
  allowedSignatories: z
    .array(signatoryTypeEnum)
    .min(1, "At least one signatory type is required"),
  witnessRequired: z.boolean().default(false),
  signatureMethods: z
    .array(signatureMethodEnum)
    .min(1, "At least one signature method is required"),
  dataScope: z
    .array(dataScopeEnum)
    .min(1, "At least one data scope is required"),
  content: contentSchema,
  effectiveFrom: z.coerce.date().optional().nullable(),
  effectiveTo: z.coerce.date().optional().nullable(),
});

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

export const updateConsentTemplateRequestSchema =
  createConsentTemplateRequestSchema
    .partial()
    .omit({ code: true }) // Code cannot be changed after creation
    .extend({
      isActive: z.boolean().optional(),
    });

// =============================================================================
// QUERY SCHEMA
// =============================================================================

export const queryConsentTemplateSchema = z.object({
  search: z.string().optional(),
  consentType: consentTypeEnum.optional(),
  triggerEvent: triggerEventEnum.optional(),
  isActive: z.coerce.boolean().optional(),
  isRequired: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(["name", "code", "consentType", "createdAt", "updatedAt"])
    .default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const consentTemplateResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  code: z.string(),
  name: z.string(),
  version: z.string(),
  consentType: z.string(),
  category: z.string().nullable(),
  triggerEvent: z.string(),
  isRequired: z.boolean(),
  departments: z.array(z.string()),
  defaultDurationDays: z.number().nullable(),
  isRenewable: z.boolean(),
  allowedSignatories: z.array(z.string()),
  witnessRequired: z.boolean(),
  signatureMethods: z.array(z.string()),
  dataScope: z.array(z.string()),
  content: z.record(
    z.string(),
    z.object({
      title: z.string(),
      body: z.string(),
    }),
  ),
  isActive: z.boolean(),
  effectiveFrom: z.date(),
  effectiveTo: z.date().nullable(),
  usageCount: z.number(), // Count of patient consents using this template
  createdBy: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const consentTemplateListResponseSchema = z.object({
  data: z.array(consentTemplateResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreateConsentTemplateRequest = z.infer<
  typeof createConsentTemplateRequestSchema
>;
export type UpdateConsentTemplateRequest = z.infer<
  typeof updateConsentTemplateRequestSchema
>;
export type QueryConsentTemplateParams = z.infer<
  typeof queryConsentTemplateSchema
>;
export type ConsentTemplateResponse = z.infer<
  typeof consentTemplateResponseSchema
>;
export type ConsentTemplateListResponse = z.infer<
  typeof consentTemplateListResponseSchema
>;
export type ContentLanguage = z.infer<typeof contentLanguageSchema>;
export type Content = z.infer<typeof contentSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateCreateConsentTemplateRequest(
  data: unknown,
): CreateConsentTemplateRequest {
  return createConsentTemplateRequestSchema.parse(data);
}

export function validateUpdateConsentTemplateRequest(
  data: unknown,
): UpdateConsentTemplateRequest {
  return updateConsentTemplateRequestSchema.parse(data);
}

export function validateQueryConsentTemplateParams(
  data: unknown,
): QueryConsentTemplateParams {
  return queryConsentTemplateSchema.parse(data);
}

// =============================================================================
// DISPLAY HELPERS
// =============================================================================

export const CONSENT_TYPE_LABELS: Record<ConsentType, string> = {
  DATA_SHARING: "Data Sharing",
  TELEMEDICINE: "Telemedicine",
  RESEARCH: "Research",
  INSURANCE: "Insurance",
  MARKETING: "Marketing",
  SURGERY: "Surgery",
  ANESTHESIA: "Anesthesia",
  BLOOD_TRANSFUSION: "Blood Transfusion",
  PROCEDURE: "Procedure",
  TREATMENT: "Treatment",
  SENSITIVE: "Sensitive Data",
};

export const TRIGGER_EVENT_LABELS: Record<TriggerEvent, string> = {
  registration: "Patient Registration",
  admission: "Hospital Admission",
  pre_surgery: "Pre-Surgery",
  pre_procedure: "Pre-Procedure",
  on_demand: "On Demand",
};

export const SIGNATORY_TYPE_LABELS: Record<SignatoryType, string> = {
  patient: "Patient",
  guardian: "Guardian",
  legal_rep: "Legal Representative",
};

export const SIGNATURE_METHOD_LABELS: Record<SignatureMethod, string> = {
  digital: "Digital Signature",
  physical: "Physical Signature",
  aadhaar_esign: "Aadhaar eSign",
};

export const DATA_SCOPE_LABELS: Record<DataScope, string> = {
  medical_records: "Medical Records",
  lab_results: "Lab Results",
  prescriptions: "Prescriptions",
  imaging: "Imaging/Radiology",
  billing: "Billing Information",
  insurance_claims: "Insurance Claims",
  demographics: "Demographics",
};
