# Auth API Compliance Analysis

## Overview

This document analyzes all API routes in `apps/diagnostic-center/app/api/auth/` for compliance with:

1. **API Template** (`documentation/templates/api-template.ts`)
2. **ADR-001** (Service Layer Pattern)

## Files Analyzed

1. `/api/auth/change-password/route.ts` (POST)
2. `/api/auth/mfa/enable/route.ts` (POST)
3. `/api/auth/mfa/disable/route.ts` (POST)
4. `/api/auth/mfa/setup/route.ts` (POST)
5. `/api/auth/mfa/status/route.ts` (GET)

**Total Routes**: 5 files, 5 HTTP handlers

---

## Compliance Summary

| File                             | Template Compliance | ADR-001 Compliance | Severity |
| -------------------------------- | ------------------- | ------------------ | -------- |
| `/auth/change-password/route.ts` | ⚠️ Partial          | ❌ **VIOLATION**   | High     |
| `/auth/mfa/enable/route.ts`      | ❌ Fail             | ✅ Pass            | High     |
| `/auth/mfa/disable/route.ts`     | ❌ Fail             | ✅ Pass            | High     |
| `/auth/mfa/setup/route.ts`       | ❌ Fail             | ✅ Pass            | High     |
| `/auth/mfa/status/route.ts`      | ❌ Fail             | ✅ Pass            | High     |

**Overall Score**: 0/5 files fully compliant (0%)

---

## Detailed Analysis

### 1. `/api/auth/change-password/route.ts`

#### Template Compliance: ⚠️ Partial (40%)

**✅ Present**:

- Authentication check
- Input validation (Zod schema)
- Service layer usage (mostly)
- Error handling
- Rate limiting

**❌ Missing**:

- Section 1: Validation schema not at top (imported from external file)
- Section 2: No type definitions section
- No JSDoc comments
- No structured sections (1-4)

**Violations**:

```typescript
// ❌ Schema imported, not defined at top
import { ChangePasswordSchema } from "@/lib/validation/schemas";

// ❌ Direct bcrypt usage in API route (should be in service)
const passwordHash = await bcrypt.hash(validated.newPassword, 10);

// ❌ Direct database import (even though not used directly)
import { getDiagnosticTenantContext } from "@healthai/database";
```

#### ADR-001 Compliance: ❌ **VIOLATION**

**❌ Business Logic in API Route**:

```typescript
// ❌ Password hashing should be in service layer
const passwordHash = await bcrypt.hash(validated.newPassword, 10);
```

**Impact**:

- Business logic in API route
- Hard to test
- Violates separation of concerns

**Required Fix**: Move password hashing to `AuthIdentityService`

---

### 2. `/api/auth/mfa/enable/route.ts`

#### Template Compliance: ❌ Fail (30%)

**✅ Present**:

- Authentication check
- Service layer usage
- Error handling

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- No JSDoc comments
- No structured sections
- Inline validation (should use Zod)

**Violations**:

```typescript
// ❌ No validation schema
if (!token || !secret) {
    return NextResponse.json({ error: 'Missing token or secret' }, { status: 400 })
}

// ❌ No rate limiting
export async function POST(req: NextRequest) { ... }
// Should be: export const POST = withRateLimit(handler, RateLimitPresets.auth)
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AuthIdentityService` and `MfaService`
- No direct database access

---

### 3. `/api/auth/mfa/disable/route.ts`

#### Template Compliance: ❌ Fail (30%)

**✅ Present**:

- Authentication check
- Service layer usage
- Error handling

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- No JSDoc comments
- No structured sections

**Violations**:

```typescript
// ❌ No rate limiting
export async function POST(req: NextRequest) { ... }
// Should be: export const POST = withRateLimit(handler, RateLimitPresets.auth)
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AuthIdentityService`
- No direct database access

---

### 4. `/api/auth/mfa/setup/route.ts`

#### Template Compliance: ❌ Fail (30%)

**✅ Present**:

- Authentication check
- Service layer usage
- Error handling

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- No JSDoc comments
- No structured sections
- Unused import (`cookies`)

**Violations**:

```typescript
// ❌ Unused import
import { cookies } from 'next/headers'

// ❌ No rate limiting
export async function POST(req: NextRequest) { ... }
// Should be: export const POST = withRateLimit(handler, RateLimitPresets.auth)

// ❌ console.error instead of proper logging
console.error('MFA setup error', error)
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `MfaService`
- No direct database access

---

### 5. `/api/auth/mfa/status/route.ts`

#### Template Compliance: ❌ Fail (30%)

**✅ Present**:

- Authentication check
- Service layer usage
- Error handling

**❌ Missing**:

- Section 1: No validation schemas (N/A for GET)
- Section 2: No type definitions
- Section 4: No rate limiting
- No JSDoc comments
- No structured sections
- No cache headers (GET endpoint)

**Violations**:

```typescript
// ❌ No rate limiting
export async function GET(req: NextRequest) { ... }
// Should be: export const GET = withRateLimit(handler, RateLimitPresets.general)

// ❌ No cache headers for GET endpoint
return NextResponse.json({ enabled: user.mfaEnabled })
// Should include cache headers
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AuthIdentityService`
- No direct database access

---

## Violation Categories

### Critical Violations (Must Fix)

1. **Business Logic in API Route** (`change-password/route.ts`)
   - Severity: **HIGH**
   - Impact: Violates separation of concerns, hard to test
   - Files: 1

2. **No Rate Limiting** (4 files)
   - Severity: **CRITICAL**
   - Impact: DoS vulnerability, especially for auth endpoints
   - Files: `/mfa/enable`, `/mfa/disable`, `/mfa/setup`, `/mfa/status`

### Major Violations (Should Fix)

3. **Missing Validation Schemas** (4 files)
   - Severity: **MEDIUM**
   - Impact: Input validation gaps
   - Files: All MFA routes

4. **No Structured Sections** (5 files)
   - Severity: **MEDIUM**
   - Impact: Code organization, maintainability
   - Files: All

### Minor Violations (Nice to Fix)

5. **Missing JSDoc Comments** (5 files)
   - Severity: **LOW**
   - Impact: Documentation, maintainability
   - Files: All

6. **No Cache Headers** (1 file)
   - Severity: **LOW**
   - Impact: Performance
   - Files: `/mfa/status`

7. **Unused Imports** (1 file)
   - Severity: **LOW**
   - Impact: Code cleanliness
   - Files: `/mfa/setup`

---

## Recommended Fixes

### Priority 1: Critical (Immediate)

#### Fix 1.1: Move Password Hashing to Service Layer

**File**: `packages/services/src/auth/auth-identity-service.ts`

**Add Method**:

```typescript
/**
 * Change user password
 * Handles password hashing and validation
 */
static async changePassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  // Verify current password
  const identity = await this.findIdentity(email);
  if (!identity) {
    throw new Error('Identity not found');
  }

  const isValid = await this.verifyPassword(identity, currentPassword);
  if (!isValid) {
    throw new Error('Current password is incorrect');
  }

  // Hash new password
  const passwordHash = await bcrypt.hash(newPassword, 10);

  // Update identity
  await this.updateIdentity(email, { passwordHash });
}
```

**Impact**: Fixes ADR-001 violation in `/change-password/route.ts`

#### Fix 1.2: Add Rate Limiting to All Auth Routes

**Files**: All 5 routes

**Changes**:

```typescript
// Before
export async function POST(req: NextRequest) { ... }

// After
async function handler(req: NextRequest) { ... }
export const POST = withRateLimit(handler, RateLimitPresets.auth)
```

**Impact**: Fixes DoS vulnerability

---

### Priority 2: Major (Week 1)

#### Fix 2.1: Add Validation Schemas

**Pattern**:

```typescript
// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

const EnableMfaSchema = z.object({
  token: z.string().length(6, "Token must be 6 digits"),
  secret: z.string().min(1, "Secret is required"),
});
```

**Files**: All MFA routes

#### Fix 2.2: Add Structured Sections

**Pattern**: Follow API template with 4 sections:

1. Validation schemas
2. Type definitions
3. Handler function with JSDoc
4. Export with rate limiting

**Files**: All 5 routes

---

### Priority 3: Minor (Week 2)

#### Fix 3.1: Add JSDoc Comments

**Template**:

```typescript
/**
 * POST /api/auth/mfa/enable
 *
 * Description: Enable MFA for authenticated user
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request Body:
 * - token: 6-digit verification code
 * - secret: MFA secret from setup
 *
 * Response:
 * - 200: { success: true }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 5 requests/15 minutes
 */
```

#### Fix 3.2: Add Cache Headers

**For GET endpoints** (`/mfa/status`):

```typescript
return NextResponse.json(
  { enabled: user.mfaEnabled },
  {
    status: 200,
    headers: {
      "Cache-Control": "private, s-maxage=30, stale-while-revalidate=60",
    },
  },
);
```

#### Fix 3.3: Remove Unused Imports

**File**: `/mfa/setup/route.ts`

```typescript
// Remove this line
import { cookies } from "next/headers";
```

---

## Implementation Plan

### Week 1: Critical Fixes

**Day 1**: Move Password Hashing to Service

- [ ] Add `changePassword()` method to `AuthIdentityService`
- [ ] Update `/change-password/route.ts` to use service method
- [ ] Remove direct bcrypt usage from API route
- [ ] Add tests

**Day 2**: Add Rate Limiting

- [ ] Update `/change-password/route.ts`
- [ ] Update `/mfa/enable/route.ts`
- [ ] Update `/mfa/disable/route.ts`
- [ ] Update `/mfa/setup/route.ts`
- [ ] Update `/mfa/status/route.ts`

**Day 3**: Add Validation Schemas

- [ ] Create schemas for all MFA routes
- [ ] Move `ChangePasswordSchema` to route file
- [ ] Add validation to all handlers

**Day 4**: Restructure All Routes

- [ ] Add 4-section structure to all routes
- [ ] Extract handlers to named functions
- [ ] Add type definitions

**Day 5**: Testing & Validation

- [ ] Run TypeScript compilation
- [ ] Run tests
- [ ] Manual API testing

---

## Success Metrics

### Before

- Template Compliance: 0% (0/5 files)
- ADR-001 Compliance: 80% (4/5 files)
- Rate Limiting: 20% (1/5 files)
- JSDoc Coverage: 0%

### After (Target)

- Template Compliance: 100% (5/5 files)
- ADR-001 Compliance: 100% (5/5 files)
- Rate Limiting: 100% (5/5 files)
- JSDoc Coverage: 100%

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [Platform Standards](../../documentation/Platform_Standards.md)
- [AI Agents API Analysis](./agents-api-analysis.md)

---

**Status**: Analysis Complete
**Date**: February 1, 2026
**Next Step**: Begin implementation of fixes
