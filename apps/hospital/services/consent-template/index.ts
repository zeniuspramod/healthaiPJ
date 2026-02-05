/**
 * Consent Template Service - Barrel Export
 * Location: apps/hospital/services/consent-template/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes.
 */

// Contract exports (client-safe)
export {
  // Enums
  consentTypeEnum,
  triggerEventEnum,
  signatoryTypeEnum,
  signatureMethodEnum,
  dataScopeEnum,
  // Schemas
  createConsentTemplateRequestSchema,
  updateConsentTemplateRequestSchema,
  queryConsentTemplateSchema,
  consentTemplateResponseSchema,
  consentTemplateListResponseSchema,
  contentLanguageSchema,
  contentSchema,
  // Types
  type ConsentType,
  type TriggerEvent,
  type SignatoryType,
  type SignatureMethod,
  type DataScope,
  type CreateConsentTemplateRequest,
  type UpdateConsentTemplateRequest,
  type QueryConsentTemplateParams,
  type ConsentTemplateResponse,
  type ConsentTemplateListResponse,
  type ContentLanguage,
  type Content,
  // Validation helpers
  validateCreateConsentTemplateRequest,
  validateUpdateConsentTemplateRequest,
  validateQueryConsentTemplateParams,
  // Display helpers
  CONSENT_TYPE_LABELS,
  TRIGGER_EVENT_LABELS,
  SIGNATORY_TYPE_LABELS,
  SIGNATURE_METHOD_LABELS,
  DATA_SCOPE_LABELS,
} from "./consent-template.contract";

// Error exports (client-safe)
export {
  ConsentTemplateErrorCodes,
  ConsentTemplateError,
  isConsentTemplateError,
  type ConsentTemplateErrorCode,
} from "./consent-template.errors";
