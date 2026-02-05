/**
 * Hospital Portal - Input Sanitizer Template
 *
 * PURPOSE: Sanitize user input to prevent XSS, injection attacks
 * Works alongside Zod validation for defense in depth
 *
 * PRINCIPLES:
 * - Defense in Depth: Sanitize even after validation
 * - Context-Aware: Different sanitization for different contexts
 * - Preserve Intent: Don't break legitimate input
 * - Log Suspicious: Track potential attack attempts
 *
 * FILE NAMING: input-sanitizer.ts
 * LOCATION: packages/services/src/hospital/infrastructure/input-sanitizer.ts
 */

import { AuditLogger } from './audit-logger.template'

// ============================================================================
// SECTION 1: SANITIZATION RULES
// ============================================================================

/**
 * Characters that should be escaped in HTML context
 */
const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
}

/**
 * Patterns that indicate potential XSS attacks
 */
const XSS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /data:/gi,
  /vbscript:/gi,
  /expression\s*\(/gi,
  /url\s*\(/gi,
]

/**
 * Patterns that indicate potential SQL injection
 */
const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE)\b)/gi,
  /(--)|(\/\*)|(\*\/)/g,
  /(\bOR\b|\bAND\b)\s*\d+\s*=\s*\d+/gi,
  /'\s*(OR|AND)\s*'?\d/gi,
]

/**
 * Patterns that indicate potential NoSQL injection
 */
const NOSQL_INJECTION_PATTERNS = [
  /\$where/gi,
  /\$gt/gi,
  /\$lt/gi,
  /\$ne/gi,
  /\$regex/gi,
  /\$or/gi,
  /\$and/gi,
]

// ============================================================================
// SECTION 2: SANITIZATION FUNCTIONS
// ============================================================================

/**
 * Escape HTML special characters
 */
export function escapeHtml(input: string): string {
  if (!input) return input

  return input.replace(/[&<>"'`=\/]/g, (char) => HTML_ESCAPE_MAP[char] || char)
}

/**
 * Remove HTML tags completely
 */
export function stripHtml(input: string): string {
  if (!input) return input

  return input
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim()
}

/**
 * Sanitize for safe HTML display
 * Allows basic formatting but removes dangerous elements
 */
export function sanitizeHtml(input: string): string {
  if (!input) return input

  // Remove script tags and event handlers
  let sanitized = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^\s>]*/gi, '')

  // Remove javascript: and data: URLs
  sanitized = sanitized
    .replace(/javascript:/gi, '')
    .replace(/data:/gi, '')
    .replace(/vbscript:/gi, '')

  return sanitized
}

/**
 * Sanitize for database queries
 * Removes potential SQL/NoSQL injection patterns
 */
export function sanitizeForQuery(input: string): string {
  if (!input) return input

  // Remove SQL comments
  let sanitized = input.replace(/--/g, '').replace(/\/\*/g, '').replace(/\*\//g, '')

  // Escape single quotes (basic SQL injection prevention)
  sanitized = sanitized.replace(/'/g, "''")

  return sanitized
}

/**
 * Sanitize filename
 */
export function sanitizeFilename(input: string): string {
  if (!input) return input

  return input
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .substring(0, 255)
}

/**
 * Sanitize URL
 */
export function sanitizeUrl(input: string): string {
  if (!input) return input

  try {
    const url = new URL(input)

    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(url.protocol)) {
      return ''
    }

    return url.toString()
  } catch {
    return ''
  }
}

// ============================================================================
// SECTION 3: DETECTION FUNCTIONS
// ============================================================================

/**
 * Detect potential XSS attack
 */
export function detectXss(input: string): boolean {
  if (!input) return false

  return XSS_PATTERNS.some((pattern) => pattern.test(input))
}

/**
 * Detect potential SQL injection
 */
export function detectSqlInjection(input: string): boolean {
  if (!input) return false

  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input))
}

/**
 * Detect potential NoSQL injection
 */
export function detectNoSqlInjection(input: string): boolean {
  if (!input) return false

  return NOSQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input))
}

/**
 * Detect any injection attempt
 */
export function detectInjection(input: string): {
  detected: boolean
  type?: 'xss' | 'sql' | 'nosql'
} {
  if (detectXss(input)) return { detected: true, type: 'xss' }
  if (detectSqlInjection(input)) return { detected: true, type: 'sql' }
  if (detectNoSqlInjection(input)) return { detected: true, type: 'nosql' }
  return { detected: false }
}

// ============================================================================
// SECTION 4: OBJECT SANITIZATION
// ============================================================================

/**
 * Recursively sanitize all string values in an object
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  options: {
    escapeHtml?: boolean
    detectInjection?: boolean
    tenantId?: string
    actorId?: string
    ip?: string
  } = {}
): T {
  const { escapeHtml: shouldEscape = true, detectInjection: shouldDetect = true } = options

  const sanitized: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      // Detect injection attempts
      if (shouldDetect) {
        const detection = detectInjection(value)
        if (detection.detected) {
          // Log security alert
          logInjectionAttempt(key, value, detection.type!, options)
        }
      }

      // Sanitize the value
      sanitized[key] = shouldEscape ? escapeHtml(value) : value
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'object' && item !== null
          ? sanitizeObject(item as Record<string, unknown>, options)
          : typeof item === 'string'
          ? shouldEscape
            ? escapeHtml(item)
            : item
          : item
      )
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value as Record<string, unknown>, options)
    } else {
      sanitized[key] = value
    }
  }

  return sanitized as T
}

/**
 * Log injection attempt
 */
async function logInjectionAttempt(
  field: string,
  value: string,
  type: string,
  context: { tenantId?: string; actorId?: string; ip?: string }
) {
  if (context.tenantId) {
    await AuditLogger.logSecurityAlert({
      tenantId: context.tenantId,
      actorId: context.actorId,
      alertType: `INJECTION_ATTEMPT_${type.toUpperCase()}`,
      description: `Potential ${type} injection detected in field: ${field}`,
      ip: context.ip,
      metadata: {
        field,
        valueLength: value.length,
        // Don't log the actual value to avoid log injection
      },
    })
  }

  console.warn(`[SECURITY] Potential ${type} injection in field "${field}"`)
}

// ============================================================================
// SECTION 5: VALIDATION HELPERS
// ============================================================================

/**
 * Validate and sanitize email
 */
export function sanitizeEmail(input: string): string {
  if (!input) return input

  // Basic email sanitization
  return input
    .toLowerCase()
    .trim()
    .replace(/[<>'"]/g, '')
}

/**
 * Validate and sanitize phone number
 */
export function sanitizePhone(input: string): string {
  if (!input) return input

  // Remove all non-digit characters
  return input.replace(/\D/g, '')
}

/**
 * Validate and sanitize Indian government IDs
 */
export function sanitizeAadhaar(input: string): string {
  if (!input) return input

  // Remove all non-digit characters
  const cleaned = input.replace(/\D/g, '')

  // Validate length
  if (cleaned.length !== 12) {
    throw new Error('Invalid Aadhaar number')
  }

  return cleaned
}

/**
 * Validate and sanitize ABHA number
 */
export function sanitizeAbha(input: string): string {
  if (!input) return input

  // Remove all non-digit characters
  const cleaned = input.replace(/\D/g, '')

  // Validate length
  if (cleaned.length !== 14) {
    throw new Error('Invalid ABHA number')
  }

  return cleaned
}

// ============================================================================
// SECTION 6: MIDDLEWARE
// ============================================================================

/**
 * Create sanitization middleware for API routes
 */
export function withSanitization(options: {
  escapeHtml?: boolean
  detectInjection?: boolean
} = {}) {
  return async function sanitizationMiddleware<T extends Record<string, unknown>>(
    body: T,
    context: { tenantId: string; actorId: string; ip?: string }
  ): Promise<T> {
    return sanitizeObject(body, {
      ...options,
      tenantId: context.tenantId,
      actorId: context.actorId,
      ip: context.ip,
    })
  }
}

/**
 * Sanitize request body before processing
 */
export async function sanitizeRequestBody<T extends Record<string, unknown>>(
  body: T,
  tenantId: string,
  actorId: string,
  ip?: string
): Promise<T> {
  return sanitizeObject(body, {
    escapeHtml: true,
    detectInjection: true,
    tenantId,
    actorId,
    ip,
  })
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Apply sanitizeRequestBody to all API route handlers
[ ] Use escapeHtml when rendering user-provided content
[ ] Use stripHtml for plain text fields
[ ] Use sanitizeFilename for file uploads
[ ] Use sanitizeUrl for user-provided URLs
[ ] Monitor security alerts for injection attempts
[ ] Review and update injection patterns regularly
[ ] Test sanitization with known attack vectors
*/
