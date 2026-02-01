# Campaigns API Compliance Analysis

## Overview

This document analyzes all API routes in `apps/diagnostic-center/app/api/campaigns/` for compliance with:

1. **API Template** (`documentation/templates/api-template.ts`)
2. **ADR-001** (Service Layer Pattern)

## Files Analyzed

1. `/api/campaigns/route.ts` (GET, POST)
2. `/api/campaigns/[id]/execute/route.ts` (POST)

**Total Routes**: 2 files, 3 HTTP handlers

---

## Compliance Summary

| File                               | Template Compliance | ADR-001 Compliance | Severity |
| ---------------------------------- | ------------------- | ------------------ | -------- |
| `/campaigns/route.ts`              | ❌ Fail             | ✅ Pass            | High     |
| `/campaigns/[id]/execute/route.ts` | ⚠️ Partial          | ✅ Pass            | Medium   |

**Overall Score**: 0/2 files fully compliant (0%)

---

## Detailed Analysis

### 1. `/api/campaigns/route.ts`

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
- Inline query parameter extraction (should use Zod)

**Violations**:

```typescript
// ❌ No validation schema
const status = searchParams.get('status') || undefined
const type = searchParams.get('type') || undefined

// ❌ No validation for POST body
const body = await req.json()
// Should validate with Zod schema

// ❌ No rate limiting
export async function GET(req: NextRequest) { ... }
export async function POST(req: NextRequest) { ... }
// Should be: export const GET = withRateLimit(handler, RateLimitPresets.general)
```

**Code Issues**:

```typescript
// ❌ No input validation for POST
const campaign = await CampaignService.createCampaign(context.tenantId, {
  ...body, // Spreading unvalidated body
  createdBy: context.userId,
});
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `CampaignService` for all operations
- No direct database access
- Proper service layer pattern

---

### 2. `/api/campaigns/[id]/execute/route.ts`

#### Template Compliance: ⚠️ Partial (60%)

**✅ Present**:

- Authentication check
- Service layer usage
- Error handling
- Rate limiting ✅
- Named handler function ✅

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- No JSDoc comments
- No structured sections
- Unused parameter warning (`req`)

**Violations**:

```typescript
// ❌ Unused parameter
async function postHandler(
  req: NextRequest, // Not used
  context: { params: Promise<{ id: string }> },
);

// ⚠️ Rate limit preset may be wrong
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
// userManagement preset (30 req/min) - should this be 'general' (60 req/min)?
```

**Positive Points**:

```typescript
// ✅ Good: Named handler function
async function postHandler(...) { ... }

// ✅ Good: Rate limiting present
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)

// ✅ Good: Proper error handling
return NextResponse.json(
  { error: error instanceof Error ? error.message : 'Failed to execute campaign' },
  { status: 500 }
)
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `CampaignService.executeCampaign()`
- No direct database access

---

## Violation Categories

### Critical Violations (Must Fix)

1. **No Rate Limiting** (`/campaigns/route.ts`)
   - Severity: **CRITICAL**
   - Impact: DoS vulnerability
   - Files: 1 (2 handlers: GET, POST)

2. **No Input Validation** (`/campaigns/route.ts` POST)
   - Severity: **HIGH**
   - Impact: Security vulnerability, data integrity
   - Files: 1

### Major Violations (Should Fix)

3. **Missing Validation Schemas** (2 files)
   - Severity: **MEDIUM**
   - Impact: Input validation gaps
   - Files: All

4. **No Structured Sections** (2 files)
   - Severity: **MEDIUM**
   - Impact: Code organization, maintainability
   - Files: All

### Minor Violations (Nice to Fix)

5. **Missing JSDoc Comments** (2 files)
   - Severity: **LOW**
   - Impact: Documentation, maintainability
   - Files: All

6. **Unused Parameters** (1 file)
   - Severity: **LOW**
   - Impact: Code cleanliness
   - Files: `/execute/route.ts`

7. **No Cache Headers** (1 file)
   - Severity: **LOW**
   - Impact: Performance
   - Files: `/campaigns/route.ts` GET endpoint

---

## Recommended Fixes

### Priority 1: Critical (Immediate)

#### Fix 1.1: Add Rate Limiting to `/campaigns/route.ts`

**Changes**:

```typescript
// Before
export async function GET(req: NextRequest) { ... }
export async function POST(req: NextRequest) { ... }

// After
async function getCampaignsHandler(req: NextRequest) { ... }
async function createCampaignHandler(req: NextRequest) { ... }

export const GET = withRateLimit(getCampaignsHandler, RateLimitPresets.general)
export const POST = withRateLimit(createCampaignHandler, RateLimitPresets.general)
```

**Impact**: Fixes DoS vulnerability

#### Fix 1.2: Add Input Validation

**Create Validation Schemas**:

```typescript
// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema for listing campaigns
 */
const ListCampaignsQuerySchema = z.object({
  status: z
    .enum(["draft", "scheduled", "active", "completed", "cancelled"])
    .optional(),
  type: z.enum(["email", "sms", "whatsapp", "push"]).optional(),
});

/**
 * Request validation schema for creating campaign
 */
const CreateCampaignSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  type: z.enum(["email", "sms", "whatsapp", "push"]),
  targetAudience: z.object({
    // Define audience targeting fields
  }),
  content: z.object({
    // Define content fields based on type
  }),
  scheduledAt: z.string().datetime().optional(),
  // Add other required fields
});
```

**Impact**: Fixes security vulnerability and data integrity issues

---

### Priority 2: Major (Week 1)

#### Fix 2.1: Add Structured Sections to All Routes

**Pattern**: Follow API template with 4 sections:

1. Validation schemas
2. Type definitions
3. Handler function with JSDoc
4. Export with rate limiting

**Files**: Both routes

#### Fix 2.2: Add JSDoc Comments

**Template**:

```typescript
/**
 * GET /api/campaigns
 *
 * Description: List all campaigns for the current tenant
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Query Parameters:
 * - status: Filter by campaign status (optional)
 * - type: Filter by campaign type (optional)
 *
 * Response:
 * - 200: { campaigns: Campaign[] }
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
```

---

### Priority 3: Minor (Week 2)

#### Fix 3.1: Remove Unused Parameters

**File**: `/execute/route.ts`

```typescript
// Before
async function postHandler(
  req: NextRequest, // Unused
  context: { params: Promise<{ id: string }> },
);

// After
async function postHandler(
  _req: NextRequest, // Prefix with _ to indicate intentionally unused
  context: { params: Promise<{ id: string }> },
);
```

#### Fix 3.2: Add Cache Headers

**For GET endpoint** (`/campaigns/route.ts`):

```typescript
return NextResponse.json(
  { campaigns },
  {
    status: 200,
    headers: {
      "Cache-Control": "private, s-maxage=30, stale-while-revalidate=60",
    },
  },
);
```

#### Fix 3.3: Review Rate Limit Preset

**File**: `/execute/route.ts`

Current: `RateLimitPresets.userManagement` (30 req/min)

Consider:

- Is campaign execution a user management operation?
- Should it use `RateLimitPresets.general` (60 req/min)?
- Or create custom preset for campaign operations?

---

## Implementation Plan

### Week 1: Critical Fixes

**Day 1**: Add Rate Limiting

- [ ] Update `/campaigns/route.ts` GET handler
- [ ] Update `/campaigns/route.ts` POST handler
- [ ] Extract handlers to named functions
- [ ] Add rate limiting exports

**Day 2**: Add Validation Schemas

- [ ] Create `ListCampaignsQuerySchema`
- [ ] Create `CreateCampaignSchema`
- [ ] Add validation to GET handler
- [ ] Add validation to POST handler

**Day 3**: Restructure Routes

- [ ] Add 4-section structure to `/campaigns/route.ts`
- [ ] Add 4-section structure to `/execute/route.ts`
- [ ] Add type definitions
- [ ] Add JSDoc comments

**Day 4**: Testing & Validation

- [ ] Run TypeScript compilation
- [ ] Run tests
- [ ] Manual API testing

**Day 5**: Minor Fixes

- [ ] Remove unused parameters
- [ ] Add cache headers
- [ ] Review rate limit presets
- [ ] Final review

---

## Success Metrics

### Before

- Template Compliance: 0% (0/2 files)
- ADR-001 Compliance: 100% (2/2 files)
- Rate Limiting: 50% (1/2 files)
- JSDoc Coverage: 0%
- Input Validation: 0%

### After (Target)

- Template Compliance: 100% (2/2 files)
- ADR-001 Compliance: 100% (2/2 files)
- Rate Limiting: 100% (2/2 files)
- JSDoc Coverage: 100%
- Input Validation: 100%

---

## Required Validation Schemas

Based on `CampaignService` usage, we need to define:

### 1. Campaign Status Enum

```typescript
type CampaignStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "completed"
  | "cancelled";
```

### 2. Campaign Type Enum

```typescript
type CampaignType = "email" | "sms" | "whatsapp" | "push";
```

### 3. Create Campaign Input

Need to check `CampaignService.createCampaign()` signature to determine required fields.

**Action**: Review service method to create accurate validation schema.

---

## Questions to Resolve

1. **Campaign Schema**: What are the required fields for creating a campaign?
   - Check `CampaignService.createCampaign()` method signature
   - Review Campaign model in Prisma schema

2. **Rate Limit Preset**: Should `/execute` use `userManagement` or `general`?
   - Consider frequency of campaign execution
   - Consider impact of rate limiting on operations

3. **Cache Strategy**: Should campaign list be cached?
   - Consider data freshness requirements
   - Consider user experience

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [Platform Standards](../../documentation/Platform_Standards.md)
- [AI Agents API Analysis](./agents-api-analysis.md)
- [Auth API Analysis](./auth-api-analysis.md)

---

**Status**: Analysis Complete
**Date**: February 1, 2026
**Next Step**: Review CampaignService to determine validation schemas, then begin implementation
