# AI Agents API Compliance Analysis

## Overview

This document analyzes all API routes in `apps/diagnostic-center/app/api/aiagents/` (formerly `agents/`) for compliance with:

1. **API Template** (`documentation/templates/api-template.ts`)
2. **ADR-001** (Service Layer Pattern)

## Files Analyzed

1. `/api/aiagents/route.ts` (GET, POST)
2. `/api/aiagents/analytics/route.ts` (GET)
3. `/api/aiagents/[id]/route.ts` (GET, PATCH, DELETE)
4. `/api/aiagents/[id]/handoffs/route.ts` (GET, POST)
5. `/api/aiagents/[id]/test/route.ts` (POST)
6. `/api/aiagents/[id]/test-voice/route.ts` (GET)

**Total Routes**: 6 files, 11 HTTP handlers

---

## Compliance Summary

| File                                 | Template Compliance | ADR-001 Compliance | Severity |
| ------------------------------------ | ------------------- | ------------------ | -------- |
| `/aiagents/route.ts`                 | ⚠️ Partial          | ✅ Pass            | Medium   |
| `/aiagents/analytics/route.ts`       | ❌ Fail             | ❌ **CRITICAL**    | High     |
| `/aiagents/[id]/route.ts`            | ✅ Good             | ✅ Pass            | Low      |
| `/aiagents/[id]/handoffs/route.ts`   | ✅ Good             | ✅ Pass            | Low      |
| `/aiagents/[id]/test/route.ts`       | ❌ Fail             | ⚠️ Partial         | High     |
| `/aiagents/[id]/test-voice/route.ts` | ❌ Fail             | ⚠️ Partial         | High     |

**Overall Score**: 2/6 files fully compliant (33%)

---

## Detailed Analysis

### 1. `/api/aiagents/route.ts`

#### Template Compliance: ⚠️ Partial (70%)

**✅ Present**:

- Authentication check
- Input validation (Zod schemas)
- Service layer usage
- Error handling
- Type safety

**❌ Missing**:

- Section 1: Validation schemas not at top (inline in handler)
- Section 2: No type definitions section
- Section 4: No rate limiting
- JSDoc comments incomplete
- No cache headers

**Violations**:

```typescript
// ❌ Schema defined inline in handler (should be at top)
const schema = z.object({ ... })

// ❌ No rate limiting
export async function GET(request: NextRequest) { ... }
// Should be: export const GET = withRateLimit(handler, RateLimitPresets.general)
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AgentService` for all database operations
- No direct database imports
- Proper tenant context handling

---

### 2. `/api/aiagents/analytics/route.ts`

#### Template Compliance: ❌ Fail (40%)

**✅ Present**:

- Authentication check
- Error handling

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- JSDoc comments missing
- No structured sections

#### ADR-001 Compliance: ❌ **CRITICAL VIOLATION**

**❌ Direct Database Access**:

```typescript
// ❌ FORBIDDEN: Direct database import and usage
import { getDiagnosticTenantContext } from "@healthai/database";

const { db } = await getDiagnosticTenantContext(user.tenantId);

// ❌ Raw database queries
const agentStats = await db.conversation.groupBy({ ... });
const agents = await db.agent.findMany({ ... });
const handoffStats = await db.conversation.count({ ... });
const toolUsage = await db.conversationMessage.groupBy({ ... });
```

**Impact**:

- Bypasses service layer
- No business logic validation
- Hard to test
- Violates Platform Standards

**Required Fix**: Create `AIAgentAnalyticsService` (single focused service)

---

### 3. `/api/aiagents/[id]/route.ts`

#### Template Compliance: ✅ Good (85%)

**✅ Present**:

- All 4 required sections
- Authentication check
- Input validation (Zod)
- Service layer usage
- Error handling
- Rate limiting
- Type definitions
- Proper exports

**❌ Minor Issues**:

- Validation schemas inline (should be at top)
- JSDoc comments incomplete

**Example of Good Pattern**:

```typescript
// ✅ Proper rate limiting
export const GET = withRateLimit(getAgentHandler, RateLimitPresets.general);
export const PATCH = withRateLimit(
  updateAgentHandler,
  RateLimitPresets.general,
);
export const DELETE = withRateLimit(
  deleteAgentHandler,
  RateLimitPresets.general,
);
```

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AgentService` exclusively
- No direct database access
- Proper service layer pattern

---

### 4. `/api/aiagents/[id]/handoffs/route.ts`

#### Template Compliance: ✅ Good (85%)

**✅ Present**:

- All 4 required sections
- Authentication check
- Input validation (Zod)
- Service layer usage
- Error handling
- Rate limiting
- Type definitions

**❌ Minor Issues**:

- Validation schemas inline
- JSDoc comments incomplete

#### ADR-001 Compliance: ✅ Pass

**✅ Correct**:

- Uses `AgentService` for handoff operations
- No direct database access

---

### 5. `/api/aiagents/[id]/test/route.ts`

#### Template Compliance: ❌ Fail (30%)

**✅ Present**:

- Authentication check
- Basic error handling

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- Incomplete implementation (commented out)
- No JSDoc comments
- No structured sections

**Code Issues**:

```typescript
// ❌ Incomplete implementation
// const orchestrator = new MockOrchestrator(agent)
// const result = await orchestrator.handleTestMessage(message)
// return NextResponse.json(result)
```

#### ADR-001 Compliance: ⚠️ Partial

**✅ Correct**:

- Uses `AgentService.getAgentById()`

**⚠️ Concerns**:

- Incomplete implementation makes full assessment impossible
- Mock orchestrator pattern unclear

---

### 6. `/api/aiagents/[id]/test-voice/route.ts`

#### Template Compliance: ❌ Fail (25%)

**✅ Present**:

- Basic error handling
- Service layer usage (partial)

**❌ Missing**:

- Section 1: No validation schemas
- Section 2: No type definitions
- Section 4: No rate limiting
- No authentication check (uses query param)
- No JSDoc comments
- No structured sections

**Security Issues**:

```typescript
// ❌ No authentication - uses query param instead
const tenantId = request.nextUrl.searchParams.get("tenantId");
// Should use: const user = await getCurrentUser()
```

#### ADR-001 Compliance: ⚠️ Partial

**✅ Correct**:

- Uses `AgentService.getAgentById()`
- Uses `VoiceProviderService.getProviderForAgent()`

**⚠️ Concerns**:

- Direct Deepgram SDK usage (should be in service)
- WebSocket handling unclear

---

## Violation Categories

### Critical Violations (Must Fix)

1. **Direct Database Access** (`analytics/route.ts`)
   - Severity: **CRITICAL**
   - Impact: Violates ADR-001, bypasses business logic
   - Files: 1

2. **Missing Authentication** (`test-voice/route.ts`)
   - Severity: **HIGH**
   - Impact: Security vulnerability
   - Files: 1

3. **No Rate Limiting** (4 files)
   - Severity: **HIGH**
   - Impact: DoS vulnerability
   - Files: `/aiagents/route.ts`, `/analytics/route.ts`, `/test/route.ts`, `/test-voice/route.ts`

### Major Violations (Should Fix)

4. **Missing Validation Schemas** (3 files)
   - Severity: **MEDIUM**
   - Impact: Input validation gaps
   - Files: `/analytics/route.ts`, `/test/route.ts`, `/test-voice/route.ts`

5. **Inline Schema Definitions** (3 files)
   - Severity: **MEDIUM**
   - Impact: Code organization, reusability
   - Files: `/aiagents/route.ts`, `/[id]/route.ts`, `/handoffs/route.ts`

### Minor Violations (Nice to Fix)

6. **Missing JSDoc Comments** (6 files)
   - Severity: **LOW**
   - Impact: Documentation, maintainability
   - Files: All

7. **No Cache Headers** (where applicable)
   - Severity: **LOW**
   - Impact: Performance
   - Files: GET endpoints

---

## Recommended Fixes

### Priority 1: Critical (Week 1)

#### Fix 1.1: Create AIAgentAnalyticsService (Single Focused Service)

**File**: `packages/services/src/diagnostic/results/aiagent-analytics-service.ts`

**Purpose**: Single focused service for AI agent analytics - keeps service small and maintainable

**Design Principles**:

- ✅ Single responsibility: AI agent performance analytics only
- ✅ Target size: 200-300 lines (well under 500 line limit)
- ✅ No business logic bloat - focused queries only
- ✅ Reuses existing ConversationService where possible

**Methods** (Keep it minimal):

```typescript
export class AIAgentAnalyticsService {
  /**
   * Get comprehensive AI agent analytics
   * Combines conversation stats, agent metrics, and handoff data
   */
  static async getAgentAnalytics(
    tenantId: string,
    filters: {
      agentId?: string;
      channel?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{
    overview: OverviewMetrics;
    byChannel: ChannelMetrics[];
    bySentiment: SentimentMetrics[];
    agentMetrics: AgentPerformanceMetrics[];
    toolUsageCount: number;
  }>;

  /**
   * Get agent-specific performance stats
   * Used for individual agent detail pages
   */
  static async getAgentPerformance(
    tenantId: string,
    agentId: string,
    dateRange?: { startDate: Date; endDate: Date },
  ): Promise<AgentPerformanceMetrics>;

  /**
   * Get handoff analytics
   * Tracks agent-to-agent handoff patterns
   */
  static async getHandoffMetrics(
    tenantId: string,
    filters: AnalyticsFilters,
  ): Promise<HandoffMetrics>;
}
```

**Why Single Service?**

- Keeps service focused and under 500 lines
- All analytics queries are related (agent performance)
- Easier to test and maintain
- Follows SRP (Single Responsibility Principle)
- Can be extended later if needed without bloat

**Implementation Strategy**:

1. Move all raw DB queries from `/analytics/route.ts`
2. Reuse `ConversationService.getAnalytics()` for base metrics
3. Add agent-specific aggregations
4. Keep methods focused and composable

**Impact**: Fixes ADR-001 violation in `/analytics/route.ts`

#### Fix 1.2: Add Rate Limiting

**Files**: 4 routes missing rate limiting

**Changes**:

```typescript
// Before
export async function GET(request: NextRequest) { ... }

// After
async function getHandler(request: NextRequest) { ... }
export const GET = withRateLimit(getHandler, RateLimitPresets.general)
```

**Impact**: Fixes DoS vulnerability

#### Fix 1.3: Fix Authentication in test-voice

**File**: `/agents/[id]/test-voice/route.ts`

**Changes**:

```typescript
// Before
const tenantId = request.nextUrl.searchParams.get("tenantId");

// After
const user = await getCurrentUser();
if (!user?.tenantId) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

**Impact**: Fixes security vulnerability

---

### Priority 2: Major (Week 2)

#### Fix 2.1: Extract Validation Schemas

**Pattern**:

```typescript
// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

const CreateAIAgentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  // ... rest of schema
});

const UpdateAIAgentSchema = CreateAIAgentSchema.partial();

const QueryParamsSchema = z.object({
  channel: z.string().optional(),
  type: z.string().optional(),
  status: z.enum(["active", "inactive", "all"]).optional(),
});
```

**Files**: `/aiagents/route.ts`, `/[id]/route.ts`, `/handoffs/route.ts`

#### Fix 2.2: Add Missing Validation

**Files**: `/analytics/route.ts`, `/test/route.ts`, `/test-voice/route.ts`

**Add**:

- Query parameter validation
- Request body validation
- Type safety

---

### Priority 3: Minor (Week 3)

#### Fix 3.1: Add JSDoc Comments

**Template**:

```typescript
/**
 * GET /api/aiagents
 *
 * Description: List all AI agents for the current tenant
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Query Parameters:
 * - channel: Filter by channel (voice, chat, whatsapp, email)
 * - type: Filter by agent type (master, specialized, outbound)
 * - status: Filter by status (active, inactive, all)
 *
 * Response:
 * - 200: { agents: Agent[] }
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
```

#### Fix 3.2: Add Cache Headers

**For GET endpoints**:

```typescript
return NextResponse.json(result, {
  status: 200,
  headers: {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
  },
});
```

---

## Implementation Plan

### Week 1: Critical Fixes

**Day 1-2**: Create AIAgentAnalyticsService (Single Focused Service)

- [ ] Create service file: `packages/services/src/diagnostic/results/aiagent-analytics-service.ts`
- [ ] Implement 3 focused methods (keep under 300 lines total)
- [ ] Move analytics logic from API route
- [ ] Reuse ConversationService where possible
- [ ] Add tests
- [ ] Update API route to use service
- [ ] Verify service stays under 500 lines

**Day 3**: Add Rate Limiting

- [ ] Update `/aiagents/route.ts`
- [ ] Update `/analytics/route.ts`
- [ ] Update `/test/route.ts`
- [ ] Update `/test-voice/route.ts`

**Day 4**: Fix Authentication

- [ ] Update `/test-voice/route.ts`
- [ ] Add authentication check
- [ ] Remove query param tenantId

**Day 5**: Testing & Validation

- [ ] Run TypeScript compilation
- [ ] Run tests
- [ ] Manual API testing

### Week 2: Major Fixes

**Day 1-2**: Extract Validation Schemas

- [ ] Extract schemas to top of `/aiagents/route.ts`
- [ ] Extract schemas to top of `/[id]/route.ts`
- [ ] Extract schemas to top of `/handoffs/route.ts`
- [ ] Create reusable schema definitions
- [ ] Update handlers to use extracted schemas

**Day 3-4**: Add Missing Validation

- [ ] Add validation to `/analytics/route.ts`
- [ ] Add validation to `/test/route.ts`
- [ ] Add validation to `/test-voice/route.ts`

**Day 5**: Testing

- [ ] Validate all schemas work
- [ ] Test error cases

### Week 3: Minor Fixes

**Day 1-3**: Add JSDoc Comments

- [ ] Document all 11 handlers
- [ ] Add parameter descriptions
- [ ] Add response descriptions

**Day 4**: Add Cache Headers

- [ ] Identify cacheable endpoints
- [ ] Add appropriate cache headers

**Day 5**: Final Review

- [ ] Code review
- [ ] Documentation review
- [ ] Compliance verification

---

## Success Metrics

### Before

- Template Compliance: 33% (2/6 files)
- ADR-001 Compliance: 67% (4/6 files)
- Rate Limiting: 33% (2/6 files)
- JSDoc Coverage: 10%

### After (Target)

- Template Compliance: 100% (6/6 files)
- ADR-001 Compliance: 100% (6/6 files)
- Rate Limiting: 100% (6/6 files)
- JSDoc Coverage: 100%

---

## Files to Create

1. `packages/services/src/diagnostic/results/aiagent-analytics-service.ts` (Single focused service, ~250 lines)
2. `.kiro/specs/api-compliance-audit/requirements.md`
3. `.kiro/specs/api-compliance-audit/design.md`
4. `.kiro/specs/api-compliance-audit/tasks.md`

## Folder Rename

**Action Required**: Rename API folder

- **From**: `apps/diagnostic-center/app/api/agents/`
- **To**: `apps/diagnostic-center/app/api/aiagents/`

**Reason**: Better naming convention to distinguish AI agents from other agent concepts

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [Platform Standards](../../documentation/Platform_Standards.md)

---

**Status**: Analysis Complete
**Date**: February 1, 2026
**Next Step**: Create spec for implementation
