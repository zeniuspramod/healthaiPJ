/**
 * Hospital Portal - Security Headers Template
 *
 * PURPOSE: Configure security headers for all responses
 * Protects against XSS, clickjacking, MIME sniffing, etc.
 *
 * FILE NAMING: security-headers.ts
 * LOCATION: apps/hospital/lib/security/security-headers.ts
 */

// ============================================================================
// SECTION 1: SECURITY HEADER CONFIGURATION
// ============================================================================

/**
 * Security headers for all responses
 */
export const SECURITY_HEADERS: Record<string, string> = {
  // Prevent XSS attacks
  'X-XSS-Protection': '1; mode=block',

  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',

  // Prevent clickjacking
  'X-Frame-Options': 'DENY',

  // Referrer policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Permissions policy (disable unnecessary features)
  'Permissions-Policy': [
    'camera=()',
    'microphone=()',
    'geolocation=()',
    'payment=()',
    'usb=()',
    'magnetometer=()',
    'gyroscope=()',
    'accelerometer=()',
  ].join(', '),

  // HSTS (HTTP Strict Transport Security)
  // Only enable in production with HTTPS
  // 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
}

/**
 * Content Security Policy configuration
 * Customize based on your application's needs
 */
export const CSP_DIRECTIVES: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Adjust for Next.js
  'style-src': ["'self'", "'unsafe-inline'"], // Required for Tailwind
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'font-src': ["'self'", 'data:'],
  'connect-src': ["'self'", 'https://api.healthai.com'], // Add your API domains
  'frame-ancestors': ["'none'"],
  'form-action': ["'self'"],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
  'upgrade-insecure-requests': [],
}

/**
 * Build CSP header string
 */
export function buildCspHeader(directives: Record<string, string[]>): string {
  return Object.entries(directives)
    .map(([key, values]) => {
      if (values.length === 0) return key
      return `${key} ${values.join(' ')}`
    })
    .join('; ')
}

// ============================================================================
// SECTION 2: NEXT.JS CONFIGURATION
// ============================================================================

/**
 * Security headers for next.config.ts
 *
 * Usage in next.config.ts:
 * ```
 * import { nextSecurityHeaders } from '@/lib/security/security-headers'
 *
 * const nextConfig = {
 *   async headers() {
 *     return nextSecurityHeaders
 *   }
 * }
 * ```
 */
export const nextSecurityHeaders = [
  {
    source: '/:path*',
    headers: [
      ...Object.entries(SECURITY_HEADERS).map(([key, value]) => ({
        key,
        value,
      })),
      {
        key: 'Content-Security-Policy',
        value: buildCspHeader(CSP_DIRECTIVES),
      },
    ],
  },
  // API routes - stricter CSP
  {
    source: '/api/:path*',
    headers: [
      ...Object.entries(SECURITY_HEADERS).map(([key, value]) => ({
        key,
        value,
      })),
      {
        key: 'Content-Security-Policy',
        value: "default-src 'none'; frame-ancestors 'none'",
      },
      {
        key: 'Cache-Control',
        value: 'no-store, no-cache, must-revalidate',
      },
    ],
  },
]

// ============================================================================
// SECTION 3: MIDDLEWARE HELPERS
// ============================================================================

/**
 * Add security headers to a Response
 */
export function addSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value)
  }

  headers.set('Content-Security-Policy', buildCspHeader(CSP_DIRECTIVES))

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * Create security headers for API responses
 */
export function getApiSecurityHeaders(): Record<string, string> {
  return {
    ...SECURITY_HEADERS,
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }
}

// ============================================================================
// SECTION 4: CORS CONFIGURATION
// ============================================================================

/**
 * CORS configuration for API routes
 */
export const CORS_CONFIG = {
  // Allowed origins (customize for your domains)
  allowedOrigins: [
    'https://hospital.healthai.com',
    'https://admin.healthai.com',
    // Add development origins conditionally
    ...(process.env.NODE_ENV === 'development'
      ? ['http://localhost:3000', 'http://localhost:3001']
      : []),
  ],

  // Allowed methods
  allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],

  // Allowed headers
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-CSRF-Token',
  ],

  // Exposed headers
  exposedHeaders: [
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
  ],

  // Credentials
  credentials: true,

  // Max age for preflight cache
  maxAge: 86400, // 24 hours
}

/**
 * Build CORS headers
 */
export function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {}

  // Check if origin is allowed
  if (origin && CORS_CONFIG.allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
  }

  headers['Access-Control-Allow-Methods'] = CORS_CONFIG.allowedMethods.join(', ')
  headers['Access-Control-Allow-Headers'] = CORS_CONFIG.allowedHeaders.join(', ')
  headers['Access-Control-Expose-Headers'] = CORS_CONFIG.exposedHeaders.join(', ')
  headers['Access-Control-Max-Age'] = String(CORS_CONFIG.maxAge)

  return headers
}

/**
 * Handle CORS preflight request
 */
export function handleCorsPreflightRequest(req: Request): Response {
  const origin = req.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)

  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  })
}

// ============================================================================
// SECTION 5: CSRF PROTECTION
// ============================================================================

/**
 * CSRF token cookie name
 */
export const CSRF_COOKIE_NAME = 'csrf_token'

/**
 * CSRF header name
 */
export const CSRF_HEADER_NAME = 'X-CSRF-Token'

/**
 * Generate CSRF token
 */
export function generateCsrfToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Validate CSRF token
 */
export function validateCsrfToken(
  cookieToken: string | undefined,
  headerToken: string | undefined
): boolean {
  if (!cookieToken || !headerToken) {
    return false
  }

  // Constant-time comparison to prevent timing attacks
  if (cookieToken.length !== headerToken.length) {
    return false
  }

  let result = 0
  for (let i = 0; i < cookieToken.length; i++) {
    result |= cookieToken.charCodeAt(i) ^ headerToken.charCodeAt(i)
  }

  return result === 0
}

/**
 * CSRF middleware for API routes
 */
export async function csrfMiddleware(req: Request): Promise<{
  valid: boolean
  error?: string
}> {
  // Skip CSRF for safe methods
  const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  if (safeMethod) {
    return { valid: true }
  }

  // Get tokens
  const cookieHeader = req.headers.get('cookie') || ''
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((c) => {
      const [key, ...val] = c.trim().split('=')
      return [key, val.join('=')]
    })
  )

  const cookieToken = cookies[CSRF_COOKIE_NAME]
  const headerToken = req.headers.get(CSRF_HEADER_NAME) || undefined

  if (!validateCsrfToken(cookieToken, headerToken)) {
    return {
      valid: false,
      error: 'Invalid or missing CSRF token',
    }
  }

  return { valid: true }
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Add nextSecurityHeaders to next.config.ts
[ ] Enable HSTS in production (after confirming HTTPS)
[ ] Customize CSP directives for your application
[ ] Configure CORS allowed origins
[ ] Implement CSRF token generation on login
[ ] Validate CSRF token on all state-changing requests
[ ] Test security headers with securityheaders.com
[ ] Review and update CSP when adding new resources
*/
