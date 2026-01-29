/**
 * Input Sanitization Utilities
 *
 * Provides XSS protection, SQL injection prevention, and HTML sanitization
 * for all user-generated content in the HealthAI portal.
 */

/**
 * Sanitize string input to prevent XSS attacks
 * Removes or escapes potentially dangerous characters and patterns
 */
export function sanitizeString(input: string): string {
  if (!input || typeof input !== "string") {
    return "";
  }

  // Remove null bytes
  let sanitized = input.replace(/\0/g, "");

  // Escape HTML special characters
  sanitized = sanitized
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");

  // Remove any remaining script tags or event handlers
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    "",
  );
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, "");
  sanitized = sanitized.replace(/javascript:/gi, "");
  sanitized = sanitized.replace(/data:text\/html/gi, "");

  return sanitized.trim();
}

/**
 * Sanitize email input
 * Validates and sanitizes email addresses
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== "string") {
    return "";
  }

  // Convert to lowercase and trim
  let sanitized = email.toLowerCase().trim();

  // Remove any characters that aren't valid in email addresses
  sanitized = sanitized.replace(/[^a-z0-9@._+-]/g, "");

  // Basic email format validation
  const emailRegex = /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!emailRegex.test(sanitized)) {
    return "";
  }

  return sanitized;
}

/**
 * Sanitize phone number input
 * Removes non-numeric characters except + and spaces
 */
export function sanitizePhone(phone: string): string {
  if (!phone || typeof phone !== "string") {
    return "";
  }

  // Keep only digits, +, spaces, hyphens, and parentheses
  let sanitized = phone.replace(/[^\d+\s()-]/g, "");

  // Remove excessive spaces
  sanitized = sanitized.replace(/\s+/g, " ").trim();

  return sanitized;
}

/**
 * Sanitize URL input
 * Validates and sanitizes URLs to prevent javascript: and data: schemes
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== "string") {
    return "";
  }

  const trimmed = url.trim();

  // Block dangerous protocols
  const dangerousProtocols = [
    "javascript:",
    "data:",
    "vbscript:",
    "file:",
    "about:",
  ];

  const lowerUrl = trimmed.toLowerCase();
  for (const protocol of dangerousProtocols) {
    if (lowerUrl.startsWith(protocol)) {
      return "";
    }
  }

  // Only allow http, https, mailto, and tel protocols
  const allowedProtocols = /^(https?|mailto|tel):/i;
  if (trimmed.includes(":") && !allowedProtocols.test(trimmed)) {
    return "";
  }

  return trimmed;
}

/**
 * Sanitize HTML content
 * Strips all HTML tags and returns plain text
 * Use this for user-generated content that should not contain HTML
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== "string") {
    return "";
  }

  // Remove all HTML tags
  let sanitized = html.replace(/<[^>]*>/g, "");

  // Decode HTML entities
  sanitized = sanitized
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&amp;/g, "&");

  // Re-escape to prevent XSS
  sanitized = sanitizeString(sanitized);

  return sanitized;
}

/**
 * Prevent SQL injection by escaping special characters
 * Note: This is a defense-in-depth measure. Always use parameterized queries!
 */
export function sanitizeSqlInput(input: string): string {
  if (!input || typeof input !== "string") {
    return "";
  }

  // Escape single quotes (most common SQL injection vector)
  let sanitized = input.replace(/'/g, "''");

  // Remove SQL comment markers
  sanitized = sanitized.replace(/--/g, "");
  sanitized = sanitized.replace(/\/\*/g, "");
  sanitized = sanitized.replace(/\*\//g, "");

  // Remove semicolons (statement terminators)
  sanitized = sanitized.replace(/;/g, "");

  // Remove common SQL keywords in suspicious patterns
  const sqlKeywords = [
    /\bDROP\s+TABLE\b/gi,
    /\bDELETE\s+FROM\b/gi,
    /\bINSERT\s+INTO\b/gi,
    /\bUPDATE\s+\w+\s+SET\b/gi,
    /\bEXEC\b/gi,
    /\bEXECUTE\b/gi,
    /\bUNION\s+SELECT\b/gi,
    /\bOR\s+1\s*=\s*1\b/gi,
    /\bAND\s+1\s*=\s*1\b/gi,
  ];

  for (const pattern of sqlKeywords) {
    sanitized = sanitized.replace(pattern, "");
  }

  return sanitized.trim();
}

/**
 * Sanitize object with multiple fields
 * Applies appropriate sanitization to each field based on type
 */
export function sanitizeObject<T extends Record<string, any>>(
  obj: T,
  fieldTypes: Record<keyof T, "string" | "email" | "phone" | "url" | "html">,
): T {
  const sanitized = { ...obj };

  for (const [key, type] of Object.entries(fieldTypes)) {
    const value = sanitized[key as keyof T];

    if (value === null || value === undefined) {
      continue;
    }

    switch (type) {
      case "email":
        sanitized[key as keyof T] = sanitizeEmail(String(value)) as any;
        break;
      case "phone":
        sanitized[key as keyof T] = sanitizePhone(String(value)) as any;
        break;
      case "url":
        sanitized[key as keyof T] = sanitizeUrl(String(value)) as any;
        break;
      case "html":
        sanitized[key as keyof T] = sanitizeHtml(String(value)) as any;
        break;
      case "string":
      default:
        sanitized[key as keyof T] = sanitizeString(String(value)) as any;
        break;
    }
  }

  return sanitized;
}

/**
 * Validate and sanitize lead capture form data
 */
export interface LeadFormData {
  name: string;
  email: string;
  phone?: string;
  organizationType?: string;
  organizationName?: string;
  message?: string;
}

export function sanitizeLeadFormData(data: LeadFormData): LeadFormData {
  return {
    name: sanitizeString(data.name),
    email: sanitizeEmail(data.email),
    phone: data.phone ? sanitizePhone(data.phone) : undefined,
    organizationType: data.organizationType
      ? sanitizeString(data.organizationType)
      : undefined,
    organizationName: data.organizationName
      ? sanitizeString(data.organizationName)
      : undefined,
    message: data.message ? sanitizeHtml(data.message) : undefined,
  };
}

/**
 * Validate and sanitize newsletter subscription data
 */
export interface NewsletterFormData {
  email: string;
  name?: string;
}

export function sanitizeNewsletterFormData(
  data: NewsletterFormData,
): NewsletterFormData {
  return {
    email: sanitizeEmail(data.email),
    name: data.name ? sanitizeString(data.name) : undefined,
  };
}

/**
 * Validate and sanitize contact form data
 */
export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export function sanitizeContactFormData(
  data: ContactFormData,
): ContactFormData {
  return {
    name: sanitizeString(data.name),
    email: sanitizeEmail(data.email),
    phone: data.phone ? sanitizePhone(data.phone) : undefined,
    subject: data.subject ? sanitizeString(data.subject) : undefined,
    message: sanitizeHtml(data.message),
  };
}

/**
 * Check if input contains potential XSS patterns
 * Returns true if suspicious patterns are detected
 */
export function containsXssPatterns(input: string): boolean {
  if (!input || typeof input !== "string") {
    return false;
  }

  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /data:text\/html/i,
    /vbscript:/i,
  ];

  return xssPatterns.some((pattern) => pattern.test(input));
}

/**
 * Check if input contains potential SQL injection patterns
 * Returns true if suspicious patterns are detected
 */
export function containsSqlInjectionPatterns(input: string): boolean {
  if (!input || typeof input !== "string") {
    return false;
  }

  const sqlPatterns = [
    /(\bOR\b|\bAND\b)\s+\d+\s*=\s*\d+/i,
    /UNION\s+SELECT/i,
    /DROP\s+TABLE/i,
    /DELETE\s+FROM/i,
    /INSERT\s+INTO/i,
    /UPDATE\s+\w+\s+SET/i,
    /--/,
    /\/\*/,
    /\*\//,
    /;\s*DROP/i,
    /;\s*DELETE/i,
    /'\s*OR\s*'1'\s*=\s*'1/i,
  ];

  return sqlPatterns.some((pattern) => pattern.test(input));
}
