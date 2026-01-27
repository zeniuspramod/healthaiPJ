# Auth Gateway Template Compliance - Tasks

## Overview

This task list implements the refactoring plan to bring auth-gateway into full compliance with platform templates.

**References:**

- Requirements: FR-3.1 (API Route Compliance), FR-3.2 (Component Compliance), FR-3.3 (Validation Schema Compliance)
- Design: Section 2 (Detailed Analysis), Section 4 (Refactoring Plan)

## Task Status Legend

- `[ ]` - Not started
- `[~]` - Queued
- `[-]` - In progress
- `[x]` - Completed

---

## Phase 1: Critical Security & Stability

### 1. Migrate Rate Limiting to Template Pattern

**Priority:** Critical  
**Estimated Time:** 3 hours  
**Requirements:** FR-3.1.3 (Rate limiting compliance), NFR-4.3.1 (Security)

- [ ] 1.1 Migrate `/api/auth/login` to `withRateLimit`
  - Replace custom `RateLimiter.check()` with `withRateLimit` wrapper
  - Extract handler function named `loginHandler`
  - Use `RateLimitPresets.auth` (5 req/15min)
  - Test rate limiting works (6th request returns 429)

- [ ] 1.2 Migrate `/api/auth/activate` to `withRateLimit`
  - Replace custom `RateLimiter.check()` with `withRateLimit` wrapper
  - Extract handler function named `activateHandler`
  - Use `RateLimitPresets.auth` (5 req/15min)
  - Test rate limiting works

- [ ] 1.3 Migrate `/api/auth/forgot-password` to `withRateLimit`
  - Replace custom `RateLimiter.check()` with `withRateLimit` wrapper
  - Extract handler function named `forgotPasswordHandler`
  - Use `RateLimitPresets.passwordReset` (3 req/15min)
  - Test rate limiting works

- [ ] 1.4 Migrate `/api/auth/reset-password` to `withRateLimit`
  - Replace custom `RateLimiter.check()` with `withRateLimit` wrapper
  - Extract handler function named `resetPasswordHandler`
  - Use `RateLimitPresets.auth` (5 req/15min)
  - Test rate limiting works

- [ ] 1.5 Add rate limiting to `/api/auth/logout`
  - Add `withRateLimit` wrapper with `RateLimitPresets.general`
  - Extract handler function named `logoutHandler`
  - Test rate limiting works

- [ ] 1.6 Add rate limiting to `/api/internal/validate`
  - Add `withRateLimit` wrapper with `RateLimitPresets.general` (100 req/15min)
  - Extract handler function named `validateHandler`
  - Test rate limiting works

- [ ] 1.7 Add rate limiting to `/api/auth/mfa/verify`
  - Add `withRateLimit` wrapper with `RateLimitPresets.auth`
  - Extract handler function named `mfaVerifyHandler`
  - Test rate limiting works

- [ ] 1.8 Add rate limiting to `/api/debug/email`
  - Add `withRateLimit` wrapper with `RateLimitPresets.general`
  - Extract handler function named `debugEmailHandler`
  - Test rate limiting works

### 2. Centralize Validation Schemas

**Priority:** Critical  
**Estimated Time:** 2 hours  
**Requirements:** FR-3.3 (Validation Schema Compliance), FR-3.3.1 (Centralized validation)

- [ ] 2.1 Create validation directory structure
  - Create `apps/auth-gateway/lib/validation/` directory
  - Create `index.ts` for re-exports

- [ ] 2.2 Create `auth-schemas.ts`
  - Move `LoginRequestSchema` from login route (already exists inline)
  - Create `ActivateAccountSchema` with token, email, password, tenantId fields
  - Export TypeScript types using `z.infer`

- [ ] 2.3 Create `mfa-schemas.ts`
  - Move `MfaVerifyRequestSchema` from mfa/verify route (already exists inline)
  - Export TypeScript types

- [ ] 2.4 Create `password-schemas.ts`
  - Move `ForgotPasswordRequestSchema` from forgot-password route (already exists inline)
  - Move `ResetPasswordRequestSchema` from reset-password route (already exists inline)
  - Export TypeScript types

- [ ] 2.5 Create `common-schemas.ts`
  - Create `EmailSchema` field validator with proper error message
  - Create `TokenSchema` field validator for 6-digit codes
  - Create `PasswordSchema` field validator (min 8 chars)
  - Export reusable validators

- [ ] 2.6 Update routes to import centralized schemas
  - Update `/api/auth/login` to import `LoginRequestSchema`
  - Update `/api/auth/activate` to import `ActivateAccountSchema`
  - Update `/api/auth/mfa/verify` to import `MfaVerifyRequestSchema`
  - Update `/api/auth/forgot-password` to import `ForgotPasswordRequestSchema`
  - Update `/api/auth/reset-password` to import `ResetPasswordRequestSchema`
  - Test all validation still works correctly

---

## Phase 2: High Priority Maintainability

### 3. Restructure API Routes to Follow 4-Section Template

**Priority:** High  
**Estimated Time:** 5 hours  
**Requirements:** FR-3.1 (API Route Compliance), NFR-4.4.3 (JSDoc comments)

- [ ] 3.1 Refactor `/api/auth/login/route.ts`
  - Add Section 1: Validation Schemas (import from centralized location)
  - Add Section 2: Type Definitions (if needed)
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Remove inline rate limiting logic
  - Test functionality unchanged

- [ ] 3.2 Refactor `/api/auth/logout/route.ts`
  - Add Section 1: Validation Schemas (none needed)
  - Add Section 2: Type Definitions (none needed)
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Remove CORS headers (should be in middleware)
  - Test functionality unchanged

- [ ] 3.3 Refactor `/api/auth/activate/route.ts`
  - Add Section 1: Validation Schemas (import from centralized location)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Remove inline rate limiting logic
  - Test functionality unchanged

- [ ] 3.4 Refactor `/api/auth/mfa/verify/route.ts`
  - Add Section 1: Validation Schemas (import from centralized location)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Test functionality unchanged

- [ ] 3.5 Refactor `/api/auth/forgot-password/route.ts`
  - Add Section 1: Validation Schemas (import from centralized location)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Remove inline rate limiting logic
  - Test functionality unchanged

- [ ] 3.6 Refactor `/api/auth/reset-password/route.ts`
  - Add Section 1: Validation Schemas (import from centralized location)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Remove inline rate limiting logic
  - Test functionality unchanged

- [ ] 3.7 Refactor `/api/internal/validate/route.ts`
  - Add Section 1: Validation Schemas (none needed)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Test functionality unchanged

- [ ] 3.8 Refactor `/api/debug/email/route.ts`
  - Add Section 1: Validation Schemas (query param validation)
  - Add Section 2: Type Definitions
  - Add Section 3: Handler Function with comprehensive JSDoc
  - Add Section 4: Export with `withRateLimit`
  - Test functionality unchanged

### 4. Add Comprehensive JSDoc Documentation

**Priority:** High  
**Estimated Time:** 3 hours  
**Requirements:** FR-3.1.6 (JSDoc comments), NFR-4.4.3 (Documentation)

**Note:** JSDoc will be added as part of Task 3 (restructuring routes). This task tracks verification.

- [ ] 4.1 Verify JSDoc completeness for all routes
  - Check `/api/auth/login` has complete JSDoc
  - Check `/api/auth/logout` has complete JSDoc
  - Check `/api/auth/activate` has complete JSDoc
  - Check `/api/auth/mfa/verify` has complete JSDoc
  - Check `/api/auth/forgot-password` has complete JSDoc
  - Check `/api/auth/reset-password` has complete JSDoc
  - Check `/api/internal/validate` has complete JSDoc
  - Check `/api/debug/email` has complete JSDoc

- [ ] 4.2 Verify JSDoc includes required sections
  - HTTP method and path documented
  - Description present
  - Authentication requirements documented
  - Request format documented (body/query/params)
  - Response codes documented (200, 400, 401, 404, 429, 500)
  - Rate limit documented
  - Example request/response (where applicable)

---

## Phase 3: Medium Priority Code Quality

### 5. Extract Helper Functions

**Priority:** Medium  
**Estimated Time:** 1.5 hours  
**Requirements:** NFR-4.4.1 (DRY principles)

- [ ] 5.1 Create `apps/auth-gateway/lib/utils/` directory
  - Create directory structure for utilities

- [ ] 5.2 Create `formatting.ts` helper
  - Extract `maskPhone` function from login route
  - Add JSDoc documentation
  - Export helper function

- [ ] 5.3 Update routes to use helper functions
  - Update `/api/auth/login` to import and use `maskPhone`
  - Test functionality unchanged

**Note:** IP extraction is now handled by `withRateLimit`, so no need for separate helper.

### 6. Improve Component Documentation

**Priority:** Medium  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.2 (Component Compliance)

- [ ] 6.1 Add JSDoc to `AuthCard.tsx`
  - Document component purpose
  - Document props with proper interface
  - Add usage example
  - Extract inline props type to named interface

- [ ] 6.2 Add JSDoc to `MfaVerifyForm.tsx`
  - Document component purpose
  - Document props (already has interface)
  - Add usage example
  - Document event handlers

- [ ] 6.3 Add JSDoc to `AuthLayout.tsx`
  - Document component purpose
  - Document props
  - Add usage example

- [ ] 6.4 Add JSDoc to `AuthFeatureGrid.tsx`
  - Document component purpose
  - Document props
  - Add usage example

---

## Phase 4: Low Priority Enhancements

### 7. Add Type Definitions

**Priority:** Low  
**Estimated Time:** 1.5 hours  
**Requirements:** NFR-4.1.1 (TypeScript strict mode)

- [ ] 7.1 Create `apps/auth-gateway/types/api.ts`
  - Create `LoginResponse` interface
  - Create `MfaResponse` interface
  - Create `ActivateResponse` interface
  - Create `ValidateResponse` interface
  - Create `ErrorResponse` interface
  - Export all types

- [ ] 7.2 Update routes to use type definitions
  - Update `/api/auth/login` return type
  - Update `/api/auth/mfa/verify` return type
  - Update `/api/internal/validate` return type
  - Test TypeScript compilation passes

### 8. Standardize Error Responses

**Priority:** Low  
**Estimated Time:** 1.5 hours  
**Requirements:** NFR-4.4.2 (Self-documenting code)

- [ ] 8.1 Create `apps/auth-gateway/lib/utils/errors.ts`
  - Create `ApiError` class
  - Create `ValidationError` class
  - Create `AuthenticationError` class
  - Create `RateLimitError` class
  - Create error response formatter

- [ ] 8.2 Update routes to use error classes (optional)
  - Update `/api/auth/login` error handling
  - Update `/api/auth/activate` error handling
  - Update `/api/internal/validate` error handling
  - Test error responses maintain format

### 9. Move CORS to Middleware

**Priority:** Low  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1 (API Route Compliance)

- [ ]\* 9.1 Create CORS middleware
  - Create `apps/auth-gateway/middleware.ts`
  - Add CORS headers configuration
  - Handle OPTIONS requests
  - Test CORS works

- [ ]\* 9.2 Remove CORS logic from routes
  - Remove CORS headers from `/api/auth/logout`
  - Remove OPTIONS handler from `/api/auth/logout`
  - Test CORS still works via middleware

---

## Phase 5: Testing & Validation

### 10. Manual Testing

**Priority:** Critical  
**Estimated Time:** 2 hours  
**Requirements:** NFR-4.1.3 (Maintain existing functionality)

- [ ] 10.1 Test login flow
  - Test successful login
  - Test invalid credentials
  - Test rate limiting (6th request returns 429)
  - Test validation errors (invalid email, missing password)
  - Test MFA flow triggers correctly

- [ ] 10.2 Test activation flow
  - Test successful activation
  - Test invalid token
  - Test rate limiting
  - Test validation errors

- [ ] 10.3 Test password reset flow
  - Test forgot password request
  - Test reset password with valid token
  - Test invalid token
  - Test rate limiting
  - Test validation errors

- [ ] 10.4 Test logout flow
  - Test successful logout
  - Test logout without token
  - Test rate limiting

- [ ] 10.5 Test session validation
  - Test valid session
  - Test invalid session
  - Test expired session
  - Test rate limiting

### 11. Code Quality Checks

**Priority:** High  
**Estimated Time:** 1 hour  
**Requirements:** NFR-4.1.1, NFR-4.1.2 (Code quality)

- [ ] 11.1 Run TypeScript compiler
  - Run `npm run type-check` or `tsc --noEmit`
  - Fix any TypeScript errors
  - Ensure strict mode passes

- [ ] 11.2 Run linter
  - Run `npm run lint`
  - Fix any linting errors
  - Verify no console.logs in production code (except intentional logging)

- [ ] 11.3 Review compliance checklist
  - Verify all API routes follow 4-section structure
  - Verify all routes have rate limiting via `withRateLimit`
  - Verify all routes have centralized validation schemas
  - Verify all routes have comprehensive JSDoc
  - Verify components use `@healthai/ui` (already compliant)

---

## Phase 6: Documentation

### 12. Update Documentation

**Priority:** Medium  
**Estimated Time:** 1.5 hours  
**Requirements:** FR-3.5 (Documentation Generation)

- [ ] 12.1 Update README
  - Document validation schemas location (`lib/validation/`)
  - Document helper utilities location (`lib/utils/`)
  - Document rate limiting approach (using `withRateLimit`)
  - Document testing procedures

- [ ] 12.2 Create compliance report
  - Document compliance score improvement (before: 60%, after: 100%)
  - Document changes made (rate limiting, validation, structure)
  - Document remaining optional tasks (if any)
  - Document lessons learned

---

## Summary

**Total Tasks:** 62 tasks (60 required, 2 optional)
**Estimated Total Time:** 22 hours (3 days)

**Phase Breakdown:**

- Phase 1 (Critical Security): 4 hours
- Phase 2 (High Priority): 8 hours
- Phase 3 (Medium Priority): 2.5 hours
- Phase 4 (Low Priority): 4 hours
- Phase 5 (Testing): 3 hours
- Phase 6 (Documentation): 1.5 hours

**Priority Distribution:**

- Critical: 16 tasks (26%)
- High: 18 tasks (29%)
- Medium: 10 tasks (16%)
- Low: 16 tasks (26%)
- Testing: 2 tasks (3%)

**Key Changes from Original Plan:**

- Removed task 1.1 (no need for custom rate limit helpers, using `withRateLimit`)
- Consolidated validation schema tasks (schemas already exist inline)
- Simplified helper function extraction (IP extraction handled by `withRateLimit`)
- Merged JSDoc tasks into restructuring tasks
- Reduced testing time (focused on critical paths)
- Removed unnecessary type definitions (auth.ts types not needed)

**Recommended Execution Order:**

1. Phase 1 (Security) - Migrate rate limiting
2. Phase 2 (Maintainability) - Centralize validation and restructure routes
3. Phase 5 (Testing) - Test after major changes
4. Phase 3 (Code Quality) - Extract helpers and document components
5. Phase 4 (Enhancements) - Optional improvements
6. Phase 6 (Documentation) - Final documentation
