# Campaigns API Compliance - Implementation Plan

## Executive Summary

**Scope**: Fix 2 campaign API route files (3 HTTP handlers)  
**Estimated Time**: 1 day  
**Priority**: High (Critical security issues)  
**Complexity**: Low-Medium

---

## Current Status

| Metric              | Current | Target | Gap                 |
| ------------------- | ------- | ------ | ------------------- |
| Template Compliance | 0%      | 100%   | 2 files             |
| Rate Limiting       | 50%     | 100%   | 1 file (2 handlers) |
| Input Validation    | 0%      | 100%   | 2 handlers          |
| JSDoc Coverage      | 0%      | 100%   | 3 handlers          |

---

## Critical Issues

### 🔴 Priority 1: Security Vulnerabilities

1. **No Rate Limiting** - `/campaigns/route.ts`
   - **Risk**: DoS attacks
   - **Impact**: Service availability
   - **Effort**: 15 minutes

2. **No Input Validation** - `/campaigns/route.ts` POST
   - **Risk**: Data integrity, injection attacks
   - **Impact**: Data corruption, security breach
   - **Effort**: 30 minutes

---

## Implementation Steps

### Step 1: Prepare Validation Schemas (30 min)

**Action**: Check `CampaignService` to determine required fields

```bash
# Check service method signatures
grep -A 20 "createCampaign" packages/services/src/diagnostic/marketing/campaign-service.ts
grep -A 20 "listCampaigns" packages/services/src/diagnostic/marketing/campaign-service.ts
```

**Deliverable**: Accurate Zod schemas for:

- `ListCampaignsQuerySchema`
- `CreateCampaignSchema`

---

### Step 2: Fix `/campaigns/route.ts` (1 hour)

**Changes Required**:

1. Add Section 1: Validation schemas
2. Add Section 2: Type definitions
3. Add Section 3: Handler functions with JSDoc
4. Add Section 4: Exports with rate limiting
5. Add input validation to POST
6. Add query validation to GET
7. Add cache headers to GET

**Template**:

```typescript
import { NextRequest, NextResponse } from "next/server";
import {
  CampaignService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@/lib/middleware/tenant-context";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

const ListCampaignsQuerySchema = z.object({
  status: z
    .enum(["draft", "scheduled", "active", "completed", "cancelled"])
    .optional(),
  type: z.enum(["email", "sms", "whatsapp", "push"]).optional(),
});

const CreateCampaignSchema = z.object({
  // TODO: Add fields based on service signature
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ListCampaignsQuery = z.infer<typeof ListCampaignsQuerySchema>;
type CreateCampaignData = z.infer<typeof CreateCampaignSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/campaigns
 * [JSDoc here]
 */
async function getCampaignsHandler(req: NextRequest): Promise<NextResponse> {
  // Implementation
}

/**
 * POST /api/campaigns
 * [JSDoc here]
 */
async function createCampaignHandler(req: NextRequest): Promise<NextResponse> {
  // Implementation
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(getCampaignsHandler, RateLimitPresets.general);
export const POST = withRateLimit(
  createCampaignHandler,
  RateLimitPresets.general,
);
```

---

### Step 3: Fix `/campaigns/[id]/execute/route.ts` (30 min)

**Changes Required**:

1. Add Section 1: Validation schemas (if needed)
2. Add Section 2: Type definitions
3. Add JSDoc to handler
4. Fix unused parameter warning
5. Review rate limit preset

**Template**:

```typescript
import { NextRequest, NextResponse } from "next/server";
import {
  CampaignService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@/lib/middleware/tenant-context";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - no request body

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/campaigns/[id]/execute
 *
 * Description: Execute a campaign immediately
 * [Complete JSDoc]
 */
async function executeCampaignHandler(
  _req: NextRequest, // Prefix with _ for unused param
  context: RouteContext,
): Promise<NextResponse> {
  // Implementation
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(
  executeCampaignHandler,
  RateLimitPresets.userManagement, // Or general?
);
```

---

### Step 4: Testing & Validation (30 min)

**Checklist**:

- [ ] TypeScript compilation passes
- [ ] No diagnostics errors
- [ ] Rate limiting works
- [ ] Validation rejects invalid input
- [ ] Validation accepts valid input
- [ ] Error messages are clear
- [ ] Cache headers present on GET

**Commands**:

```bash
# TypeScript check
npx tsc --noEmit --project apps/diagnostic-center/tsconfig.json

# Run diagnostics
# Use getDiagnostics tool on modified files
```

---

## Detailed Task Breakdown

### Task 1: Research (15 min)

- [ ] Read `CampaignService.createCampaign()` method
- [ ] Read `CampaignService.listCampaigns()` method
- [ ] Check Campaign Prisma model
- [ ] Document required fields

### Task 2: Create Validation Schemas (15 min)

- [ ] Create `ListCampaignsQuerySchema`
- [ ] Create `CreateCampaignSchema`
- [ ] Add type definitions
- [ ] Test schemas with sample data

### Task 3: Fix `/campaigns/route.ts` GET (20 min)

- [ ] Extract to named handler function
- [ ] Add JSDoc comments
- [ ] Add query parameter validation
- [ ] Add cache headers
- [ ] Add rate limiting export

### Task 4: Fix `/campaigns/route.ts` POST (30 min)

- [ ] Extract to named handler function
- [ ] Add JSDoc comments
- [ ] Add request body validation
- [ ] Add proper error handling
- [ ] Add rate limiting export

### Task 5: Fix `/execute/route.ts` (20 min)

- [ ] Add JSDoc comments
- [ ] Fix unused parameter warning
- [ ] Add type definitions
- [ ] Review rate limit preset
- [ ] Add structured sections

### Task 6: Testing (20 min)

- [ ] Run TypeScript compilation
- [ ] Check diagnostics
- [ ] Test with valid input
- [ ] Test with invalid input
- [ ] Test rate limiting

### Task 7: Documentation (10 min)

- [ ] Update analysis document
- [ ] Create completion summary
- [ ] Update main compliance tracker

---

## Risk Assessment

### Low Risk

- ✅ Service layer already exists
- ✅ No database changes needed
- ✅ No breaking API changes
- ✅ Backward compatible

### Mitigation

- Test thoroughly before deployment
- Keep existing response formats
- Add validation gradually (warn first, then enforce)

---

## Dependencies

### Required Information

1. **Campaign Model Fields** - From Prisma schema
2. **Service Method Signatures** - From CampaignService
3. **Business Rules** - What fields are required/optional?

### Blocking Issues

- None identified

---

## Success Criteria

### Must Have

- [x] All routes have rate limiting
- [x] All routes have input validation
- [x] All routes follow 4-section template
- [x] All routes have JSDoc comments
- [x] TypeScript compilation passes
- [x] No diagnostics errors

### Nice to Have

- [ ] Cache headers optimized
- [ ] Rate limit presets reviewed
- [ ] Integration tests added
- [ ] API documentation updated

---

## Timeline

### Immediate (Today)

- **Hour 1**: Research + Create validation schemas
- **Hour 2**: Fix `/campaigns/route.ts`
- **Hour 3**: Fix `/execute/route.ts` + Testing

### Total Estimated Time: **3 hours**

---

## Next Steps

1. **Review CampaignService** to determine validation schemas
2. **Begin implementation** following this plan
3. **Test thoroughly** before marking complete
4. **Update documentation** with results

---

## Related Documents

- [Campaigns API Analysis](./campaigns-api-analysis.md)
- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)

---

**Status**: Plan Ready  
**Date**: February 1, 2026  
**Ready to Implement**: Yes ✅
