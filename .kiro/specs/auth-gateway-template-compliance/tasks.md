# Auth Gateway Template Compliance - Tasks

## Overview

This task list implements the refactoring plan to bring auth-gateway into full compliance with platform templates. The current codebase has been analyzed and tasks have been updated to reflect only the remaining work needed.

**Current Status:**

- ✅ All API routes have rate limiting (using custom RateLimiter class)
- ✅ All API routes have validation schemas (inline)
- ⚠️ Routes need migration to `withRateLimit` wrapper for consistency
- ⚠️ Validation schemas need to be centralized
- ⚠️ Routes need 4-section structure and comprehensive JSDoc
- ⚠️ Components need JSDoc documentation

**References:**

- Requirements: FR-3.1 (API Route Compliance), FR-3.2 (Component Compliance), FR-3.3 (Validation Schema Compliance)
- Design: Section 2 (Detailed Analysis), Section 4 (Refactoring Plan)

## Task Status Legend

- `[ ]` - Not started
- `[~]` - Queued
- `[-]` - In progress
- `[x]` - Completed

---

## Phase 1: Validation Schema Organization

### 1. Create Centralized Validation Schemas

**Priority:** High  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.3.1 (Centralized validation), FR-3.3.2 (Error messages)

- [x] 1.1 Create validation directory structure
- [x] 1.2 Create auth validation schemas
- [x] 1.3 Create password validation schemas
- [x] 1.4 Create activation validation schema
- [x] 1.5 Create MFA validation schema
- [x] 1.6 Create index file for exports

---

## Phase 2: API Route Refactoring

### 2. Refactor `/api/auth/login` Route

**Priority:** Critical  
**Estimated Time:** 1.5 hours  
**Requirements:** FR-3.1.3 (Rate limiting), FR-3.1.1 (Validation), NFR-4.3.1 (Security)

- [x] 2.1 Update imports and validation
- [x] 2.2 Restructure to 4-section template
- [x] 2.3 Add comprehensive JSDoc
- [x] 2.4 Extract helper function
- [x] 2.5 Test the refactored route

---

### 3. Refactor `/api/auth/activate` Route

**Priority:** Critical  
**Estimated Time:** 1.5 hours  
**Requirements:** FR-3.1.3 (Rate limiting), FR-3.1.1 (Validation), NFR-4.3.1 (Security)

- [ ] 3.1 Update imports and add validation
- [ ] 3.2 Restructure to 4-section template
- [ ] 3.3 Add comprehensive JSDoc
- [ ] 3.4 Test the refactored route

---

### 4. Refactor `/api/auth/forgot-password` Route

**Priority:** Critical  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1.3 (Rate limiting), FR-3.1.1 (Validation)

- [ ] 4.1 Update imports
- [ ] 4.2 Restructure to 4-section template
- [ ] 4.3 Add comprehensive JSDoc
- [ ] 4.4 Test the refactored route

---

### 5. Refactor `/api/auth/reset-password` Route

**Priority:** Critical  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1.3 (Rate limiting), FR-3.1.1 (Validation)

- [ ] 5.1 Update imports
- [ ] 5.2 Restructure to 4-section template
- [ ] 5.3 Add comprehensive JSDoc
- [ ] 5.4 Test the refactored route

---

### 6. Refactor `/api/auth/logout` Route

**Priority:** Critical  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1.3 (Rate limiting)

- [ ] 6.1 Add rate limiting
- [ ] 6.2 Restructure to 4-section template
- [ ] 6.3 Add comprehensive JSDoc
- [ ] 6.4 Test the refactored route

---

### 7. Refactor `/api/internal/validate` Route

**Priority:** Critical  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1.3 (Rate limiting)

- [ ] 7.1 Add rate limiting
- [ ] 7.2 Restructure to 4-section template
- [ ] 7.3 Add comprehensive JSDoc
- [ ] 7.4 Test the refactored route

---

### 8. Refactor `/api/auth/mfa/verify` Route

**Priority:** Critical  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.1.3 (Rate limiting), FR-3.1.1 (Validation)

- [ ] 8.1 Update imports
- [ ] 8.2 Restructure to 4-section template
- [ ] 8.3 Add comprehensive JSDoc
- [ ] 8.4 Test the refactored route

---

### 9. Refactor `/api/debug/email` Route

**Priority:** Medium  
**Estimated Time:** 45 minutes  
**Requirements:** FR-3.1.3 (Rate limiting)

- [ ] 9.1 Add rate limiting
- [ ] 9.2 Restructure to 4-section template
- [ ] 9.3 Add comprehensive JSDoc
- [ ] 9.4 Test the refactored route

---

## Phase 3: Component Documentation

### 10. Add JSDoc to Components

**Priority:** Medium  
**Estimated Time:** 1.5 hours  
**Requirements:** FR-3.2 (Component Compliance)

- [x] 10.1 Add JSDoc to `AuthCard.tsx`
- [x] 10.2 Add JSDoc to `MfaVerifyForm.tsx`
- [x] 10.3 Add JSDoc to `AuthLayout.tsx`
- [x] 10.4 Add JSDoc to `AuthFeatureGrid.tsx`

---

## Phase 4: Code Quality & Documentation

### 11. Code Quality Checks

**Priority:** High  
**Estimated Time:** 30 minutes  
**Requirements:** NFR-4.1.1, NFR-4.1.2

- [ ] 11.1 Run TypeScript compiler
- [ ] 11.2 Run linter
- [ ] 11.3 Review compliance checklist

---

### 12. Final Documentation

**Priority:** Medium  
**Estimated Time:** 1 hour  
**Requirements:** FR-3.5 (Documentation)

- [ ] 12.1 Update README
- [ ] 12.2 Create compliance report

---

## Summary

**Total Tasks:** 12 major tasks
**Estimated Total Time:** 12-14 hours (1.5-2 days)

**Phase Breakdown:**

- Phase 1 (Validation Schemas): 1 hour
- Phase 2 (API Routes): 8-9 hours (8 routes × 1-1.5 hours each)
- Phase 3 (Components): 1.5 hours
- Phase 4 (Quality & Docs): 1.5 hours

**Current Implementation Status:**

- ✅ All routes have custom rate limiting (need migration to `withRateLimit`)
- ✅ All routes have inline validation (need centralization)
- ⚠️ Routes missing 4-section structure
- ⚠️ Routes missing comprehensive JSDoc
- ⚠️ Components missing JSDoc
- ⚠️ No centralized validation directory

**Recommended Execution Order:**

1. Create centralized validation schemas (Task 1)
2. Refactor critical auth routes (Tasks 2-5: login, activate, forgot-password, reset-password)
3. Refactor remaining routes (Tasks 6-9: logout, validate, mfa/verify, debug/email)
4. Add component documentation (Task 10)
5. Run quality checks and update documentation (Tasks 11-12)

**Risk Assessment:**

- **Low Risk:** Structural changes only, no business logic modifications
- **Testing:** Each route should be tested after refactoring
- **Rollback:** Git history allows easy rollback if needed
