# Diagnostic Center Technical Debt Cleanup - Phase 0 & 1

**Date:** January 16, 2026  
**Scope:** Phase 0 (Verify Guardrails) and Phase 1 (Critical Fixes)  
**Status:** Planning

---

## Executive Summary

The Diagnostic Center portal has accumulated technical debt through AI-assisted development. This document outlines the analysis and implementation plan for Phase 0 (verification) and Phase 1 (critical fixes) only.

**Critical Issues Found:**
- 18 TypeScript errors blocking builds
- 100+ ESLint violations (mostly warnings)
- Build currently succeeds only because `ignoreBuildErrors: true` is set

**Good News:**
- ✅ ESLint rules already configured at root level
- ✅ TypeScript strict mode already enabled
- ✅ Pre-commit hooks already set up
- ✅ Lint-staged already configured

---

## Phase 0: Verify Guardrails (Day 1)

### Objective
Document the current state of automated guardrails and verify they are working correctly.

### Current State Analysis

#### 1. ESLint Configuration ✅

**Location:** `eslint.config.js` (root level)

**Rules Already Configured:**
- ✅ `no-restricted-imports` - Prevents direct database imports
- ✅ `no-restricted-syntax` - Prevents hardcoded URLs and password fields
- ✅ `@typescript-eslint/no-explicit-any` - Prevents `any` types (error level)
- ✅ `no-console` - Prevents console.log (warn level)
- ✅ `no-warning-comments` - Prevents TODO comments (warn level)
- ✅ `@typescript-eslint/no-unused-vars` - Prevents unused variables (error level)

**Exceptions Properly Configured:**
- Super Admin portal can import `managementDb`
- Test files have relaxed rules
- Database package can import Prisma directly
- Scripts and seed files have relaxed rules

**Current Limitation:**
- Lint-staged allows `--max-warnings 10` (lenient mode)
- This is intentional for gradual cleanup

#### 2. TypeScript Configuration ✅

**Location:** `packages/tsconfig/base.json`

**Settings Already Enabled:**
- ✅ `"strict": true` - All strict checks enabled
- ✅ `"forceConsistentCasingInFileNames": true`
- ✅ `"skipLibCheck": true`
- ✅ `"esModuleInterop": true`

**Diagnostic Center Config:** `apps/diagnostic-center/tsconfig.json`
- Extends `@healthai/tsconfig/nextjs.json`
- Inherits all strict mode settings

**Current Workaround:**
- ⚠️ `next.config.ts` has `ignoreBuildErrors: true`
- This allows builds to succeed despite TypeScript errors
- Must be removed after Phase 1

#### 3. Pre-commit Hooks ✅

**Location:** `.husky/pre-commit`

**Current Behavior:**
- ✅ Runs `lint-staged` on staged files
- ✅ Formats code with Prettier
- ✅ Runs ESLint with `--fix` flag
- ✅ Allows max 10 warnings

**Lint-staged Config:** `.lintstagedrc.json`
```json
{
  "*.{ts,tsx}": [
    "eslint --fix",
    "prettier --write"
  ]
}
```

#### 4. CI/CD Configuration

**Status:** ⚠️ Needs verification

**Action Required:**
- Check if GitHub Actions workflow exists
- Verify it runs lint and type-check
- Ensure it fails on errors (not just warnings)

### Phase 0 Deliverables

1. **Documentation:**
   - ✅ This analysis document
   - [ ] CI/CD verification report
   - [ ] Baseline metrics report

2. **Baseline Metrics:**
   - [ ] Count of TypeScript errors: 18 (known)
   - [ ] Count of ESLint errors: TBD
   - [ ] Count of ESLint warnings: 100+ (estimated)
   - [ ] Build time: TBD
   - [ ] Test pass rate: TBD

3. **Verification Tests:**
   - [ ] Run `npm run build` and document errors
   - [ ] Run `npm run lint` and document violations
   - [ ] Run `npm run test` and document results
   - [ ] Verify pre-commit hooks work correctly

---

## Phase 1: Critical Fixes (Week 1)

### Objective
Fix all TypeScript errors that block builds, focusing on Next.js 15+ route param compatibility.

### Critical Issue: Next.js 15+ Async Params

**Problem:**
Next.js 15+ requires route params to be awaited as Promises, but current code treats them as synchronous objects.

**Error Pattern:**
```
Type '{ params: Promise<{ id: string; }>; }' is not assignable to type '{ params: { id: string; }; }'.
  Types of property 'params' are incompatible.
    Property 'id' is missing in type 'Promise<{ id: string; }>' but required in type '{ id: string; }'.
```

**Affected Routes (6 files):**
1. `/api/campaigns/[id]/execute/route.ts`
2. `/api/discounts/[id]/route.ts`
3. `/api/leads/import/[batchId]/route.ts`
4. `/api/notifications/[id]/read/route.ts`
5. `/api/packages/[id]/route.ts`
6. `/api/schedules/[id]/route.ts`

### Fix Pattern

**Before (Synchronous):**
```typescript
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params  // ❌ Treats params as synchronous
  // ...
}
```

**After (Asynchronous):**
```typescript
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params  // ✅ Awaits params Promise
  // ...
}
```

### Implementation Plan

#### Task 1.1: Fix `/api/campaigns/[id]/execute/route.ts`

**File:** `apps/diagnostic-center/app/api/campaigns/[id]/execute/route.ts`

**Changes Required:**
1. Update function signature to accept `context: { params: Promise<{ id: string }> }`
2. Add `await` before accessing `context.params`
3. Verify no other code depends on synchronous params

**Testing:**
- Run `npm run build` to verify TypeScript error is fixed
- Run `npm run lint` to check for new violations
- Manually test campaign execution endpoint

#### Task 1.2: Fix `/api/discounts/[id]/route.ts`

**File:** `apps/diagnostic-center/app/api/discounts/[id]/route.ts`

**Changes Required:**
1. Update PUT handler signature
2. Update DELETE handler signature
3. Add `await` before accessing params in both handlers

**Testing:**
- Run `npm run build`
- Test discount update and delete endpoints

#### Task 1.3: Fix `/api/leads/import/[batchId]/route.ts`

**File:** `apps/diagnostic-center/app/api/leads/import/[batchId]/route.ts`

**Changes Required:**
1. Update GET handler signature
2. Add `await` before accessing `batchId`

**Testing:**
- Run `npm run build`
- Test lead import batch status endpoint

#### Task 1.4: Fix `/api/notifications/[id]/read/route.ts`

**File:** `apps/diagnostic-center/app/api/notifications/[id]/read/route.ts`

**Changes Required:**
1. Update PUT handler signature
2. Add `await` before accessing `id`

**Testing:**
- Run `npm run build`
- Test notification mark-as-read endpoint

#### Task 1.5: Fix `/api/packages/[id]/route.ts`

**File:** `apps/diagnostic-center/app/api/packages/[id]/route.ts`

**Changes Required:**
1. Update PUT handler signature
2. Update DELETE handler signature
3. Add `await` before accessing params in both handlers

**Testing:**
- Run `npm run build`
- Test package update and delete endpoints

#### Task 1.6: Fix `/api/schedules/[id]/route.ts`

**File:** `apps/diagnostic-center/app/api/schedules/[id]/route.ts`

**Changes Required:**
1. Update GET handler signature
2. Update PUT handler signature
3. Update DELETE handler signature
4. Add `await` before accessing params in all handlers

**Testing:**
- Run `npm run build`
- Test schedule CRUD endpoints

#### Task 1.7: Verify Build Success

**Actions:**
1. Run `npm run build` from diagnostic-center directory
2. Verify zero TypeScript errors
3. Verify build completes successfully
4. Document any remaining errors

#### Task 1.8: Remove Build Error Workaround

**File:** `apps/diagnostic-center/next.config.ts`

**Change:**
```typescript
// Before
typescript: {
  ignoreBuildErrors: true
}

// After
typescript: {
  ignoreBuildErrors: false  // or remove this section entirely
}
```

**Testing:**
- Run `npm run build` to ensure it still succeeds
- This verifies all TypeScript errors are truly fixed

### Phase 1 Success Criteria

- [ ] All 6 route files updated with async params
- [ ] `npm run build` succeeds with zero TypeScript errors
- [ ] `ignoreBuildErrors: true` removed from next.config.ts
- [ ] All affected endpoints tested manually
- [ ] No new ESLint violations introduced
- [ ] All existing tests still pass

### Phase 1 Risks & Mitigation

**Risk 1: Breaking Existing Functionality**
- **Mitigation:** Test each endpoint manually after changes
- **Rollback:** Each file is a separate commit, can revert individually

**Risk 2: Introducing New Errors**
- **Mitigation:** Run full build and lint after each change
- **Rollback:** Revert commit if new errors appear

**Risk 3: Missing Edge Cases**
- **Mitigation:** Review all usages of params in each file
- **Rollback:** Add additional awaits if issues found in testing

---

## Execution Timeline

### Day 1: Phase 0 (Verification)
- Morning: Document current state (this document)
- Afternoon: Run baseline metrics, verify CI/CD

### Days 2-3: Phase 1 (Critical Fixes)
- Day 2 Morning: Fix routes 1-3
- Day 2 Afternoon: Test routes 1-3, fix routes 4-6
- Day 3 Morning: Test routes 4-6, verify build
- Day 3 Afternoon: Remove ignoreBuildErrors, final testing

### Day 4: Buffer & Documentation
- Buffer time for any issues
- Update documentation
- Prepare for Phase 2

---

## Next Steps After Phase 1

Once Phase 1 is complete and builds are passing:

1. **Phase 2:** Fix security and architectural violations
   - Remove hardcoded URLs
   - Enforce service layer pattern
   - Fix password field violations

2. **Phase 3:** Improve code quality
   - Replace `any` types
   - Remove console.log statements
   - Resolve TODO comments

3. **Phase 4:** Enable strict mode
   - Reduce max warnings from 10 to 0
   - Update pre-commit message

---

## Appendix: Baseline Metrics

### TypeScript Errors (18 total)

**Category: Route Handler Params (18 errors)**
- 3 errors in `/api/campaigns/[id]/execute/route.ts`
- 3 errors in `/api/discounts/[id]/route.ts`
- 3 errors in `/api/leads/import/[batchId]/route.ts`
- 3 errors in `/api/notifications/[id]/read/route.ts`
- 3 errors in `/api/packages/[id]/route.ts`
- 3 errors in `/api/schedules/[id]/route.ts`

### ESLint Violations (100+ total)

**Category: Hardcoded URLs (15+ violations)**
- Test files: 10+ violations
- Production code: 1 violation (dashboard/header.tsx)

**Category: Direct Database Imports (10+ violations)**
- Test files: 8 violations (using mockManagementDb, mockDiagnosticDb)
- Scripts: 2 violations (documented exceptions)

**Category: Explicit Any Types (50+ violations)**
- Socket event handlers: 30+ violations
- Test files: 10+ violations
- Error handling: 5+ violations
- Component props: 5+ violations

**Category: Console Statements (20+ violations)**
- server.ts: 15+ violations
- Scripts: 5+ violations

**Category: Password Field Violations (10+ violations)**
- Test files: 10 violations (change-password.test.ts)

**Category: TODO Comments (5+ violations)**
- example.test.ts: 2 violations
- purchase-order components: 2 violations
- agents route: 1 violation

**Category: Unused Variables (5+ violations)**
- Test files: 5 violations

---

## References

- Platform Standards: `documentation/Platform_Standards.md`
- Safe Cleanup Strategy: `documentation/technical-debt/safe-guidelines.md`
- ADR-001: `documentation/technical-debt/ADR-001-service-layer-pattern.md`
- Root ESLint Config: `eslint.config.js`
- TypeScript Config: `packages/tsconfig/base.json`
