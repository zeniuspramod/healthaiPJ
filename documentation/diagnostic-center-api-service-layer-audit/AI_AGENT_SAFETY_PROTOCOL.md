# AI Agent Safety Protocol for Refactoring

## The Problem You Identified

**You're 100% correct.** AI coding agents have a dangerous pattern:

```
❌ AI Agent Creates:
Schema (10 fields) → Service (different logic) → API (different logic) → Frontend (different logic)
Result: 4 different versions of truth, massive technical debt
```

**This protocol prevents that from happening during refactoring.**

---

## 🛡️ Core Safety Principles

### 1. **Test-First, Always**
Never let AI refactor without tests proving current behavior works.

### 2. **Single Source of Truth**
Schema is the source of truth. Everything else must match it.

### 3. **Incremental Changes**
One API at a time. Verify. Then next.

### 4. **Human Verification Gates**
AI proposes, human approves, AI executes.

### 5. **Rollback Ready**
Every change must be easily reversible.

---

## 📋 Step-by-Step Safety Protocol

### Phase 0: Pre-Refactoring Setup (DO THIS FIRST)

#### Step 0.1: Create Test Harness
```bash
# Create integration tests for CURRENT behavior
# This captures what the system ACTUALLY does today
```

**AI Agent Instructions:**
```
TASK: Create integration test for /api/results/entry
CONSTRAINTS:
1. Test CURRENT behavior only (don't fix bugs)
2. Use REAL database schema (read from Prisma schema)
3. Test ALL fields that currently exist
4. Capture ACTUAL response format
5. Test error cases that currently exist

VERIFICATION:
- Run test against current code
- Test must PASS before any refactoring
- If test fails, fix test (not code)
```

**Human Verification:**
- [ ] Test runs and passes
- [ ] Test covers main happy path
- [ ] Test covers at least 2 error cases
- [ ] Test uses actual database schema

---

#### Step 0.2: Document Current Behavior
```bash
# Create a "Current Behavior" document
```

**AI Agent Instructions:**
```
TASK: Document current behavior of /api/results/entry
CONSTRAINTS:
1. Read the ACTUAL code (don't assume)
2. List ALL database operations in order
3. List ALL fields being written
4. List ALL business logic rules
5. List ALL side effects (events, notifications)

OUTPUT FORMAT:
## Current Behavior: /api/results/entry

### Database Operations:
1. Read: labOrder (fields: id, orderNumber, patientId)
2. Create: labResult (fields: tenantId, reportNumber, orderId, ...)
3. CreateMany: labResultItem (fields: resultId, testId, ...)
4. Update: labOrder (fields: status, processingCompletedAt)

### Business Logic:
1. Generate report number: RPT-{orderNumber}-{timestamp}
2. Detect critical values: results.some(r => r.isCritical)
3. Set status to 'draft'

### Side Effects:
1. Emit Socket.IO event: LabOrderResultsEntered
```

**Human Verification:**
- [ ] Document matches actual code
- [ ] All database operations listed
- [ ] All fields documented
- [ ] Business logic captured

---

### Phase 1: Schema Verification (CRITICAL)

#### Step 1.1: Extract Schema Truth
```bash
# Read Prisma schema and create type definitions
```

**AI Agent Instructions:**
```
TASK: Extract schema for LabResult and related models
CONSTRAINTS:
1. Read from packages/database/prisma/schema.prisma
2. Copy EXACT field names and types
3. Note required vs optional fields
4. Note relationships
5. DO NOT invent fields that don't exist

OUTPUT:
Create TypeScript interfaces matching EXACT schema
```

**Example Output:**
```typescript
// Generated from Prisma schema - DO NOT MODIFY
interface LabResultFromSchema {
  id: string
  tenantId: string
  reportNumber: string
  orderId: string
  patientId: string
  status: string
  hasCriticalValues: boolean
  enteredBy?: string | null
  createdAt: Date
  updatedAt: Date
}
```

**Human Verification:**
- [ ] Compare generated types to actual Prisma schema
- [ ] Field names match exactly
- [ ] Types match exactly
- [ ] Required/optional matches

---

### Phase 2: Service Layer Creation (SAFE)

#### Step 2.1: Create Service with Schema Types
```bash
# Create service using ONLY schema types
```

**AI Agent Instructions:**
```
TASK: Create ResultService.enterResults() method
CONSTRAINTS:
1. Use ONLY types from Step 1.1 (schema types)
2. Accept ONLY fields that exist in schema
3. Return ONLY fields that exist in schema
4. Copy business logic from "Current Behavior" doc
5. Use transactions for multi-step operations
6. DO NOT add new fields
7. DO NOT change field names
8. DO NOT add new business logic

VERIFICATION CHECKLIST:
- [ ] All input types match schema
- [ ] All output types match schema
- [ ] Business logic matches current behavior
- [ ] Uses database transaction
- [ ] No new fields invented
```

**Example (CORRECT):**
```typescript
// ✅ CORRECT: Uses exact schema types
import { LabResultFromSchema } from './schema-types'

export class ResultService {
  static async enterResults(
    tenantId: string,
    data: {
      labOrderId: string
      results: Array<{
        testId?: string
        parameterId?: string | null
        testName: string
        parameter: string
        value: string
        unit?: string
        referenceRange?: string
        flag?: string
        isCritical?: boolean
      }>
      enteredBy: string
    }
  ): Promise<LabResultFromSchema> {
    const { db } = await getDiagnosticTenantContext(tenantId)

    return db.$transaction(async (tx) => {
      // 1. Get order (from current behavior doc)
      const order = await tx.labOrder.findUnique({
        where: { id: data.labOrderId },
        include: { patient: { select: { firstName: true, lastName: true } } }
      })

      if (!order) throw new Error('Order not found')

      // 2. Generate report number (from current behavior doc)
      const reportNumber = `RPT-${order.orderNumber}-${Date.now().toString().slice(-6)}`

      // 3. Create lab result (using ONLY schema fields)
      const labResult = await tx.labResult.create({
        data: {
          tenantId,
          reportNumber,
          orderId: data.labOrderId,
          patientId: order.patientId,
          status: 'draft',
          hasCriticalValues: data.results.some(r => r.isCritical),
          enteredBy: data.enteredBy
        }
      })

      // ... rest of logic from current behavior doc

      return labResult
    })
  }
}
```

**Example (WRONG - AI Agent Mistake):**
```typescript
// ❌ WRONG: AI invented new fields not in schema
export class ResultService {
  static async enterResults(
    tenantId: string,
    data: {
      labOrderId: string
      results: Array<...>
      enteredBy: string
      // ❌ AI invented these fields:
      verifiedBy?: string  // NOT IN SCHEMA
      verificationDate?: Date  // NOT IN SCHEMA
      approvalStatus?: string  // NOT IN SCHEMA
    }
  ) {
    // ❌ AI tries to save invented fields
    const labResult = await tx.labResult.create({
      data: {
        tenantId,
        reportNumber,
        orderId: data.labOrderId,
        patientId: order.patientId,
        status: 'draft',
        hasCriticalValues: data.results.some(r => r.isCritical),
        enteredBy: data.enteredBy,
        verifiedBy: data.verifiedBy,  // ❌ WILL FAIL - field doesn't exist
        verificationDate: data.verificationDate,  // ❌ WILL FAIL
        approvalStatus: data.approvalStatus  // ❌ WILL FAIL
      }
    })
  }
}
```

**Human Verification:**
- [ ] Run TypeScript compiler - must pass
- [ ] Compare service types to schema types
- [ ] No new fields added
- [ ] Business logic matches current behavior doc
- [ ] Uses transactions

---

### Phase 3: API Layer Refactoring (SAFE)

#### Step 3.1: Refactor API to Use Service
```bash
# Replace raw DB calls with service calls
```

**AI Agent Instructions:**
```
TASK: Refactor /api/results/entry to use ResultService
CONSTRAINTS:
1. Keep EXACT same request format (don't change API contract)
2. Keep EXACT same response format
3. Keep EXACT same error messages
4. Use service method from Step 2.1
5. DO NOT change validation rules
6. DO NOT add new fields to request/response
7. DO NOT change HTTP status codes

VERIFICATION CHECKLIST:
- [ ] Request format unchanged
- [ ] Response format unchanged
- [ ] Error messages unchanged
- [ ] HTTP status codes unchanged
- [ ] Integration test still passes
```

**Example (CORRECT):**
```typescript
// ✅ CORRECT: Same API contract, uses service
export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  try {
    const { labOrderId, results } = await req.json()

    // Use service (business logic moved there)
    const result = await ResultService.enterResults(user.tenantId, {
      labOrderId,
      results,
      enteredBy: user.id
    })

    // Same response format as before
    return NextResponse.json({
      success: true,
      message: 'Results entered successfully'
    })
  } catch (error: any) {
    console.error("Error entering results:", error)
    return new NextResponse(error.message, { status: 500 })
  }
}
```

**Human Verification:**
- [ ] Run integration test - must still pass
- [ ] API contract unchanged
- [ ] Response format matches test expectations
- [ ] Error handling preserved

---

### Phase 4: Verification & Testing (CRITICAL)

#### Step 4.1: Run All Tests
```bash
npm run test -- apps/diagnostic-center/__tests__/api/results/entry.test.ts
```

**Success Criteria:**
- [ ] All existing tests pass
- [ ] No new test failures
- [ ] Response format matches expectations

#### Step 4.2: Manual Testing Checklist
```
Test Case 1: Happy Path
- [ ] Create lab order
- [ ] Enter results via API
- [ ] Verify result created in database
- [ ] Verify order status updated
- [ ] Verify Socket.IO event emitted

Test Case 2: Error Cases
- [ ] Invalid order ID → 404 error
- [ ] Missing required fields → 400 error
- [ ] Database error → 500 error

Test Case 3: Edge Cases
- [ ] Critical values detected correctly
- [ ] Report number generated correctly
- [ ] Transaction rollback on error
```

**Human Verification:**
- [ ] All manual tests pass
- [ ] Behavior identical to before refactoring
- [ ] No regressions found

---

## 🚫 AI Agent Anti-Patterns to Prevent

### Anti-Pattern 1: Field Invention
```typescript
// ❌ WRONG: AI invents fields
interface LabResult {
  id: string
  reportNumber: string
  // AI invents these:
  reportType?: string  // NOT IN SCHEMA
  priority?: number  // NOT IN SCHEMA
  reviewedBy?: string  // NOT IN SCHEMA
}
```

**Prevention:**
- Always generate types from Prisma schema first
- Use TypeScript strict mode
- Run compiler before committing

---

### Anti-Pattern 2: Logic Divergence
```typescript
// ❌ WRONG: Different logic in different places

// In Service:
const reportNumber = `RPT-${orderNumber}-${Date.now()}`

// In API:
const reportNumber = `REPORT-${Date.now()}-${orderNumber}`

// In Frontend:
const reportNumber = `R-${orderNumber}`
```

**Prevention:**
- Document current logic first
- Copy exact logic to service
- Remove logic from API and frontend
- Single source of truth in service

---

### Anti-Pattern 3: Silent Behavior Changes
```typescript
// ❌ WRONG: AI "improves" behavior without asking

// Current behavior:
status: 'draft'

// AI changes to:
status: hasCriticalValues ? 'pending_review' : 'draft'  // ❌ BEHAVIOR CHANGE
```

**Prevention:**
- Document current behavior explicitly
- Tests capture current behavior
- Any behavior change must be intentional and approved

---

### Anti-Pattern 4: Over-Engineering
```typescript
// ❌ WRONG: AI adds unnecessary complexity

// Current: Simple function
static async enterResults(tenantId: string, data: any) { ... }

// AI over-engineers:
class ResultEntryStrategy {
  constructor(private validator: IValidator, private logger: ILogger) {}
  async execute(context: ExecutionContext): Promise<Result<LabResult>> {
    // 200 lines of abstraction
  }
}
```

**Prevention:**
- Keep it simple
- Match current complexity level
- No design patterns unless necessary

---

## 🎯 Pilot Refactoring: Prove the Process

### Choose ONE Low-Risk API First

**Recommended Pilot:** `/api/tests` (GET)

**Why:**
- Simple query (no complex logic)
- Low risk (read-only)
- Service already exists (LabTestService)
- Easy to verify

**Pilot Steps:**

1. **Create test** (30 min)
2. **Document current behavior** (15 min)
3. **Extract schema types** (15 min)
4. **Verify service exists** (15 min)
5. **Refactor API** (30 min)
6. **Run tests** (15 min)
7. **Manual verification** (15 min)

**Total Time:** 2.5 hours

**Success Criteria:**
- [ ] Test passes before refactoring
- [ ] Test passes after refactoring
- [ ] Response format unchanged
- [ ] No new bugs introduced
- [ ] TypeScript compiles
- [ ] Manual testing confirms identical behavior

**If pilot succeeds:** Proceed to next API  
**If pilot fails:** Fix process before continuing

---

## 📝 AI Agent Prompt Template

Use this exact prompt for each refactoring task:

```
REFACTORING TASK: [API Path]

PHASE 1: CAPTURE CURRENT BEHAVIOR
1. Read the current API code at [path]
2. Read the Prisma schema for [models]
3. Create "current-behavior-[api-name].md" documenting:
   - All database operations (in order)
   - All fields being read/written
   - All business logic rules
   - All side effects
4. Create integration test capturing current behavior
5. Run test - must pass before proceeding

PHASE 2: CREATE/VERIFY SERVICE
1. Generate TypeScript types from Prisma schema
2. Check if service exists: [ServiceName]
3. If service exists: verify it has needed methods
4. If service missing method: create it using:
   - ONLY schema types
   - EXACT business logic from current behavior doc
   - Database transactions for multi-step operations
5. Write unit tests for service method
6. Run tests - must pass before proceeding

PHASE 3: REFACTOR API
1. Replace raw DB calls with service calls
2. Keep EXACT same request format
3. Keep EXACT same response format
4. Keep EXACT same error messages
5. Keep EXACT same HTTP status codes
6. Run integration test - must still pass

PHASE 4: VERIFICATION
1. Run all tests
2. Manual testing checklist
3. Compare before/after behavior
4. Verify no regressions

CONSTRAINTS:
- DO NOT invent new fields
- DO NOT change API contracts
- DO NOT add new business logic
- DO NOT change behavior
- DO NOT over-engineer
- USE ONLY fields from Prisma schema
- COPY EXACT logic from current behavior doc

VERIFICATION GATES:
- [ ] TypeScript compiles with no errors
- [ ] All tests pass
- [ ] Manual testing confirms identical behavior
- [ ] No new fields added
- [ ] API contract unchanged

If ANY verification gate fails, STOP and report the issue.
```

---

## 🔒 Human Review Checklist

Before approving any AI refactoring:

### Code Review
- [ ] Compare refactored code to current behavior doc
- [ ] Verify no new fields added
- [ ] Verify API contract unchanged
- [ ] Verify business logic matches exactly
- [ ] Check for over-engineering

### Testing Review
- [ ] All tests pass
- [ ] Integration test still passes
- [ ] Manual testing completed
- [ ] No regressions found

### Schema Review
- [ ] Service uses only schema fields
- [ ] No type mismatches
- [ ] TypeScript compiles

### Behavior Review
- [ ] Response format unchanged
- [ ] Error messages unchanged
- [ ] Side effects preserved
- [ ] Performance not degraded

**Only approve if ALL checkboxes are checked.**

---

## 🚨 Red Flags - Stop Immediately If You See:

1. **New fields in service that don't exist in schema**
2. **Different logic in service vs current behavior doc**
3. **Changed API request/response format**
4. **Tests failing after refactoring**
5. **TypeScript compilation errors**
6. **"Improved" behavior without approval**
7. **Over-engineered abstractions**
8. **Missing transaction for multi-step operations**

**If you see any red flag: STOP, ROLLBACK, FIX PROCESS**

---

## 📊 Success Metrics

Track these for each refactoring:

- **Test Pass Rate:** 100% (before and after)
- **Behavior Changes:** 0 (unless intentional)
- **New Bugs:** 0
- **Schema Mismatches:** 0
- **Time to Refactor:** <4 hours per API
- **Rollbacks Required:** 0

**If any metric fails, improve the process before continuing.**

---

## 🎓 Key Principles

1. **Schema is Truth** - Everything else must match it
2. **Test First** - Capture current behavior before changing
3. **Incremental** - One API at a time
4. **Verify Everything** - Human review at each gate
5. **Rollback Ready** - Easy to undo if something breaks
6. **No Surprises** - Behavior should be identical after refactoring

---

## ✅ Summary: How This Prevents Your Problem

**Your Problem:**
```
Schema (10 fields) → Service (different) → API (different) → Frontend (different)
```

**Our Solution:**
```
1. Extract schema types (10 fields) ✅
2. Service uses ONLY those 10 fields ✅
3. API uses service (same 10 fields) ✅
4. Frontend uses API (same 10 fields) ✅
5. Tests verify all layers match ✅
```

**Result:** Single source of truth, no divergence, no technical debt.

---

**Protocol Version:** 1.0  
**Last Updated:** January 23, 2026  
**Status:** Ready for Pilot  
**Next Review:** After pilot completion
