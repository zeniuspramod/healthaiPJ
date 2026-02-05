/**
 * Hospital Security Services Exports
 *
 * Central export point for all hospital security-related services
 */

export {
  AuditAction,
  AuditResource,
  DataMasker,
  AuditLogger,
  extractIpAddress,
  extractUserAgent,
  withAuditLogging,
} from "./audit-logger";

// RBAC Service
export {
  // Enums
  Resource,
  Action,
  // Types
  type AuthzResult,
  type ModuleAccess,
  type RoleResponse,
  type ServerSession,
  type MiddlewareResult,
  // Service
  RBACService,
  // Middleware
  requirePermission,
  requireAllPermissions,
  requireAnyPermission,
  // Helpers
  permission,
} from "./rbac";

export {
  // Types
  ENCRYPTED_FIELDS,
  type EncryptedFieldType,
  type EncryptedField,
  // Core encryption
  encryptValue,
  decryptValue,
  // Blind index
  generateBlindIndex,
  // Field-specific encryption
  encryptAadhaar,
  decryptAadhaar,
  encryptABHA,
  decryptABHA,
  encryptPAN,
  decryptPAN,
  // Key rotation
  reEncryptField,
  needsReEncryption,
} from "./field-encryption";

// Input Sanitization
export {
  // Types
  type SanitizeOptions,
  type SanitizationContext,
  type InjectionDetectionResult,
  type ValidationResult,
  // Core sanitization functions
  escapeHtml,
  stripHtml,
  sanitizeHtml,
  sanitizeFilename,
  sanitizeUrl,
  sanitizeEmail,
  sanitizePhone,
  // Injection detection
  detectXss,
  detectSqlInjection,
  detectNoSqlInjection,
  detectCommandInjection,
  detectInjection,
  // Object sanitization
  sanitizeObject,
  // Zod integration
  validateAndSanitize,
  safeValidateAndSanitize,
  // API route helpers
  sanitizeRequestBody,
  createValidationErrorResponse,
  withValidation,
  // India-specific sanitizers
  sanitizeAadhaar,
  sanitizeAbha,
  sanitizePan,
  sanitizeGst,
  sanitizePincode,
  sanitizeIndianPhone,
} from "./input-sanitizer";
