# CRITICAL TASK EXECUTION RULES

## ⚠️ MANDATORY APPROVAL WORKFLOW

### Rule 1: STOP at "Discuss with user and get approval" subtasks

When you reach ANY subtask with "Discuss with user and get approval":

1. **STOP IMMEDIATELY** - Do not proceed to the next subtask
2. **PRESENT the analysis** to the user clearly
3. **WAIT for explicit approval** - User must say "yes", "proceed", "approved", or similar
4. **DO NOT assume approval** - Silence is NOT approval
5. **DO NOT proceed to implementation** without explicit user confirmation

### Rule 2: Template Compliance is MANDATORY

All code MUST follow these templates exactly:

#### API Routes MUST follow: `documentation/templates/api-template.ts`

**Required Structure:**

- ✅ Section 1: Type Definitions (if needed)
- ✅ Section 2: Handler Functions with:
  - Step 1: Authentication
  - Step 2: Extract and Validate Input
  - Step 3: Call Service Layer (NO raw DB queries)
  - Step 4: Return Response
  - Step 5: Error Handling
- ✅ Section 3: Exports WITH RATE LIMITING using `withRateLimit()`
- ✅ Complete JSDoc comments
- ✅ Use `NextResponse.json()` with proper error objects
- ✅ NO raw Prisma queries

#### Service Methods MUST follow: `documentation/templates/service-template.ts`

**Required Structure:**

- ✅ Complete JSDoc comments with:
  - Purpose
  - Parameters
  - Return type
  - Business Logic description
  - Validations
  - Side Effects
- ✅ Use `getDiagnosticTenantContext(tenantId)`
- ✅ Use ONLY fields from Prisma schema
- ✅ Use transactions for multi-step operations
- ✅ Proper error handling

### Rule 3: Verification Before Proceeding

Before marking ANY implementation subtask as complete:

1. ✅ Verify template compliance
2. ✅ Verify no raw DB queries in API routes
3. ✅ Verify rate limiting is applied
4. ✅ Verify JSDoc comments are complete
5. ✅ Run getDiagnostics to check for errors
6. ✅ Verify all Prisma schema fields exist

## Example Correct Workflow

### ❌ WRONG (What you did before):

```
Task 2.1: Analyze ✅
Task 2.2: Discuss with user ✅ (marked complete without waiting)
Task 2.3: Create service method ✅ (proceeded without approval)
Task 2.4: Update API route ✅ (proceeded without approval)
```

### ✅ CORRECT (What you should do):

```
Task 2.1: Analyze ✅
Task 2.2: Discuss with user
  → Present analysis to user
  → STOP and WAIT
  → User says "yes, proceed"
  → Mark complete ✅
Task 2.3: Create service method
  → Follow service-template.ts exactly
  → Verify template compliance
  → Mark complete ✅
Task 2.4: Update API route
  → Follow api-template.ts exactly
  → Add rate limiting
  → Verify template compliance
  → Mark complete ✅
```

## Approval Phrases to Look For

User approval can be indicated by:

- "yes"
- "proceed"
- "approved"
- "go ahead"
- "looks good"
- "continue"

User rejection/request for changes:

- "no"
- "wait"
- "make changes"
- "I need to review"
- "hold on"

## Template Compliance Checklist

### For API Routes:

- [ ] Imports include `withRateLimit` and `RateLimitPresets`
- [ ] Type definitions section present
- [ ] Handler function has all 5 steps clearly marked
- [ ] Handler function has complete JSDoc
- [ ] Exports use `withRateLimit(handler, RateLimitPresets.general)`
- [ ] No raw Prisma imports
- [ ] No direct database queries
- [ ] Uses `NextResponse.json()` with error objects
- [ ] Error handling covers all cases

### For Service Methods:

- [ ] Complete JSDoc with all sections
- [ ] Uses `getDiagnosticTenantContext(tenantId)`
- [ ] All fields exist in Prisma schema
- [ ] Transactions used for multi-step operations
- [ ] Tenant isolation enforced
- [ ] Proper error handling
- [ ] No invented fields

## Consequences of Not Following Rules

If you proceed without approval or don't follow templates:

1. User will have to review and request changes
2. Code will need to be refactored again
3. Time is wasted
4. Trust is broken
5. The entire task may need to be redone

## Remember

**STOP. WAIT. GET APPROVAL. FOLLOW TEMPLATES.**

This is not optional. This is mandatory.
