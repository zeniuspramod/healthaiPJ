# Security Implementation

This document outlines the security measures implemented in the HealthAI portal to protect against common web vulnerabilities.

## Table of Contents

1. [Input Sanitization](#input-sanitization)
2. [Security Headers](#security-headers)
3. [HTTPS Enforcement](#https-enforcement)
4. [Rate Limiting](#rate-limiting)
5. [CSRF Protection](#csrf-protection)
6. [Best Practices](#best-practices)

## Input Sanitization

### Overview

All user input is sanitized to prevent XSS (Cross-Site Scripting) and SQL injection attacks. The sanitization utilities are located in `lib/security/sanitization.ts`.

### Sanitization Functions

#### `sanitizeString(input: string)`

- Removes null bytes
- Escapes HTML special characters (`<`, `>`, `&`, `"`, `'`, `/`)
- Removes script tags and event handlers
- Blocks `javascript:` and `data:text/html` schemes

#### `sanitizeEmail(email: string)`

- Converts to lowercase
- Removes invalid characters
- Validates email format with regex

#### `sanitizePhone(phone: string)`

- Keeps only digits, `+`, spaces, hyphens, and parentheses
- Removes excessive spaces

#### `sanitizeUrl(url: string)`

- Blocks dangerous protocols (`javascript:`, `data:`, `vbscript:`, `file:`)
- Only allows `http:`, `https:`, `mailto:`, and `tel:` protocols

#### `sanitizeHtml(html: string)`

- Strips all HTML tags
- Returns plain text only
- Re-escapes to prevent XSS

#### `sanitizeSqlInput(input: string)`

- Escapes single quotes
- Removes SQL comment markers (`--`, `/*`, `*/`)
- Removes semicolons
- Filters common SQL injection patterns

### Usage in API Routes

All API routes that accept user input use sanitization:

```typescript
import { sanitizeLeadFormData } from "@/lib/security";

// In API handler
const sanitizedData = sanitizeLeadFormData({
  name: validatedData.name,
  email: validatedData.email,
  // ... other fields
});
```

### Pattern Detection

Two helper functions detect suspicious patterns:

- `containsXssPatterns(input: string)` - Detects XSS attempts
- `containsSqlInjectionPatterns(input: string)` - Detects SQL injection attempts

API routes reject requests with suspicious patterns:

```typescript
if (containsXssPatterns(field) || containsSqlInjectionPatterns(field)) {
  return NextResponse.json(
    { error: "Invalid input detected. Please check your submission." },
    { status: 400 },
  );
}
```

## Security Headers

### Content Security Policy (CSP)

Implemented in `next.config.ts` to prevent XSS attacks:

```
default-src 'self'
script-src 'self' 'unsafe-eval' 'unsafe-inline' *.google-analytics.com
style-src 'self' 'unsafe-inline' fonts.googleapis.com
img-src 'self' data: https: blob:
font-src 'self' data: fonts.gstatic.com
connect-src 'self' *.google-analytics.com
frame-src 'self' *.youtube.com *.vimeo.com
object-src 'none'
base-uri 'self'
form-action 'self'
frame-ancestors 'none'
upgrade-insecure-requests
```

### X-Frame-Options

Set to `DENY` to prevent clickjacking attacks. The portal cannot be embedded in iframes.

### X-Content-Type-Options

Set to `nosniff` to prevent MIME type sniffing attacks.

### Strict-Transport-Security (HSTS)

Forces HTTPS connections for 2 years:

```
max-age=63072000; includeSubDomains; preload
```

### X-XSS-Protection

Enables browser's XSS filter:

```
1; mode=block
```

### Referrer-Policy

Controls referrer information:

```
strict-origin-when-cross-origin
```

### Permissions-Policy

Disables unnecessary browser features:

```
camera=(), microphone=(), geolocation=(), interest-cohort=()
```

## HTTPS Enforcement

### Proxy Implementation

The `proxy.ts` file (Next.js 16+ convention) enforces HTTPS in production:

```typescript
if (isProduction && protocol !== "https") {
  const httpsUrl = request.url.replace("http://", "https://");
  return NextResponse.redirect(httpsUrl, 301);
}
```

### Configuration

- **Development**: HTTP allowed for local testing
- **Production**: All HTTP requests redirected to HTTPS with 301 status

**Note**: Next.js 16+ uses `proxy.ts` instead of the deprecated `middleware.ts` convention.

## Rate Limiting

### Implementation

Rate limiting is implemented using `@healthai/services` package with the `withRateLimit` wrapper.

### Presets

- **Auth Preset**: 5 requests per 15 minutes per IP
  - Used for: Login, password reset, lead capture, newsletter subscription

### Usage

```typescript
export const POST = withRateLimit(leadCaptureHandler, RateLimitPresets.auth);
```

### Response

When rate limit is exceeded:

- Status: `429 Too Many Requests`
- Message: "Too many requests. Please try again later."

## CSRF Protection

### Next.js Built-in Protection

Next.js provides built-in CSRF protection for:

- Form submissions
- API routes
- Server actions

### Additional Measures

1. **SameSite Cookies**: Session cookies use `SameSite=Lax` or `SameSite=Strict`
2. **Origin Validation**: API routes validate the `Origin` header
3. **Token Validation**: Critical operations require CSRF tokens

## Best Practices

### For Developers

1. **Always Sanitize Input**
   - Use sanitization functions for all user input
   - Never trust client-side validation alone
   - Validate on both client and server

2. **Use Parameterized Queries**
   - Always use Prisma or parameterized queries
   - Never concatenate SQL strings with user input
   - Sanitization is defense-in-depth, not primary protection

3. **Validate with Zod**
   - Define schemas for all API inputs
   - Use `.safeParse()` for validation
   - Return clear error messages

4. **Log Security Events**
   - Log suspicious input patterns
   - Monitor for attack attempts
   - Alert on repeated failures

5. **Keep Dependencies Updated**
   - Regularly update npm packages
   - Monitor security advisories
   - Use `npm audit` to check for vulnerabilities

### For Content Managers

1. **User-Generated Content**
   - All user input is automatically sanitized
   - HTML tags are stripped from messages
   - Links are validated for safe protocols

2. **Email Templates**
   - Use sanitized data in email templates
   - Avoid rendering raw HTML from user input
   - Test emails for proper escaping

### For Security Auditors

1. **Testing XSS Protection**

   ```bash
   # Test lead capture with XSS payload
   curl -X POST http://localhost:3004/api/leads/capture \
     -H "Content-Type: application/json" \
     -d '{"name":"<script>alert(1)</script>","email":"test@example.com","source":"test"}'
   ```

2. **Testing SQL Injection Protection**

   ```bash
   # Test with SQL injection payload
   curl -X POST http://localhost:3004/api/leads/capture \
     -H "Content-Type: application/json" \
     -d '{"name":"admin'\'' OR '\''1'\''='\''1","email":"test@example.com","source":"test"}'
   ```

3. **Testing Rate Limiting**

   ```bash
   # Send 6 requests rapidly
   for i in {1..6}; do
     curl -X POST http://localhost:3004/api/leads/capture \
       -H "Content-Type: application/json" \
       -d '{"name":"Test","email":"test'$i'@example.com","source":"test"}'
   done
   ```

4. **Testing Security Headers**
   ```bash
   # Check headers
   curl -I https://healthai.example.com
   ```

## Security Checklist

- [x] Input sanitization implemented for all forms
- [x] XSS protection with HTML escaping
- [x] SQL injection prevention with parameterized queries
- [x] Content Security Policy configured
- [x] X-Frame-Options set to DENY
- [x] X-Content-Type-Options set to nosniff
- [x] HTTPS enforcement in production
- [x] Rate limiting on public endpoints
- [x] CSRF protection enabled
- [x] Secure session management
- [x] Security headers on all responses
- [x] Permissions policy configured
- [x] HSTS enabled with preload

## Reporting Security Issues

If you discover a security vulnerability, please email security@healthai.example.com with:

1. Description of the vulnerability
2. Steps to reproduce
3. Potential impact
4. Suggested fix (if any)

**Do not** create public GitHub issues for security vulnerabilities.

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [Content Security Policy Reference](https://content-security-policy.com/)
- [Security Headers Best Practices](https://securityheaders.com/)
