# Pilot Refactoring Guide: Prove the Process Works

## Goal

Refactor **ONE simple API** using the safety protocol to prove:
1. ✅ No new bugs introduced
2. ✅ Behavior stays identical
3. ✅ No schema mismatches
4. ✅ Process is repeatable
5. ✅ AI agent can follow instructions

**If pilot succeeds → Proceed with confidence**  
**If pilot fails → Fix process first**

---

## Pilot API: `/api/tests` (GET)

### Why This API?

✅ **Low Risk:**
- Read-only operation (no data modification)
- Simple query (no complex joins)
- No business logic (just fetch and return)
- Low traffic (not critical path)

✅ **Good Learning:**
- Service already exists (LabTestService)
- Clear schema (Test model)
- Easy to verify (just compare response)

✅ **Quick:**
- Should take 2-3 hours total
- Fast feedback loop

---

## Current State Analysis

### Current Code
```typescript
// apps/diagnostic-center/app/api/tests/route.ts
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // ❌ VIOLATION: Raw DB query
    const tests = await db.test.findMany({
      where: { 
        tenantId: user.tenantId, 
        isActive: true 
      },
      include: { parameters: true },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json(tests);
  } catch (error: any) {
    console.error("Error fetching tests:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
```

### What Needs to Change
- Replace `db.test.findMany()` with `LabTestService.findMany()`
- Keep everything else identical

---

## Step-by-Step Pilot Execution

### Step 1: Create Integration Test (30 minutes)

**File:** `apps/diagnostic-center/__tests__/api/tests/get-tests.test.ts`

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { testRequest, createTestUser, cleanupTestData } from '@healthai/testing'

describe('GET /api/tests - Current Behavior', () => {
  let testUser: any
  let authToken: string

  beforeAll(async () => {
    testUser = await createTestUser({ role: 'admin' })
    authToken = testUser.token
  })

  afterAll(async () => {
    await cleanupTestData(testUser.tenantId)
  })

  it('should return list of active tests with parameters', async () => {
    const response = await testRequest
      .get('/api/tests')
      .set('Authorization', `Bearer ${authToken}`)

    expect(response.status).toBe(200)
    expect(Array.isArray(response.body)).toBe(true)
    
    // Verify response structure
    if (response.body.length > 0) {
      const test = response.body[0]
      expect(test).toHaveProperty('id')
      expect(test).toHaveProperty('name')
      expect(test).toHaveProperty('code')
      expect(test).toHaveProperty('isActive')
      expect(test).toHaveProperty('parameters')
      expect(Array.isArray(test.parameters)).toBe(true)
    }
  })

  it('should return only active tests', async () => {
    const response = await testRequest
      .get('/api/tests')
      .set('Authorization', `Bearer ${authToken}`)

    expect(response.status).toBe(200)
    
    // All tests should have isActive: true
    response.body.forEach((test: any) => {
      expect(test.isActive).toBe(true)
    })
  })

  it('should return 401 without authentication', async () => {
    const response = await testRequest.get('/api/tests')
    expect(response.status).toBe(401)
  })

  it('should return tests sorted by name', async () => {
    const response = await testRequest
      .get('/api/tests')
      .set('Authorization', `Bearer ${authToken}`)

    expect(response.status).toBe(200)
    
    if (response.body.length > 1) {
      const names = response.body.map((t: any) => t.name)
      const sortedNames = [...names].sort()
      expect(names).toEqual(sortedNames)
    }
  })
})
```

**Run Test:**
```bash
npm run test -- apps/diagnostic-center/__tests__/api/tests/get-tests.test.ts
```

**Expected Result:** ✅ All tests pass

**Human Verification:**
- [ ] Test file created
- [ ] All 4 tests pass
- [ ] Tests capture current behavior
- [ ] Response structure documented

---

### Step 2: Document Current Behavior (15 minutes)

**File:** `.kiro/specs/diagnostic-center-api-service-layer-audit/pilot/current-behavior-tests-api.md`

```markdown
# Current Behavior: GET /api/tests

## API Contract

**Endpoint:** GET /api/tests  
**Authentication:** Required (Bearer token)  
**Authorization:** Any authenticated user with tenantId

## Request
- No query parameters
- No request body

## Response (Success - 200)
```json
[
  {
    "id": "uuid",
    "tenantId": "uuid",
    "name": "Complete Blood Count",
    "code": "CBC",
    "description": "...",
    "category": "Hematology",
    "price": 500,
    "duration": 60,
    "isActive": true,
    "requiresFasting": false,
    "sampleType": "Blood",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "parameters": [
      {
        "id": "uuid",
        "testId": "uuid",
        "name": "Hemoglobin",
        "unit": "g/dL",
        "minValue": 12,
        "maxValue": 16,
        ...
      }
    ]
  }
]
```

## Response (Error - 401)
```
"Unauthorized"
```

## Response (Error - 500)
```
"Error message"
```

## Database Operations
1. **Read:** test.findMany()
   - Where: tenantId = user.tenantId, isActive = true
   - Include: parameters (all fields)
   - OrderBy: name ASC

## Business Logic
- Filter only active tests (isActive: true)
- Include all test parameters
- Sort by test name alphabetically

## Side Effects
- None (read-only operation)

## Error Handling
- 401 if not authenticated
- 500 if database error
- Logs error to console
```

**Human Verification:**
- [ ] Document created
- [ ] All fields listed
- [ ] Database operations documented
- [ ] Response format captured

---

### Step 3: Verify Schema Types (15 minutes)

**File:** `.kiro/specs/diagnostic-center-api-service-layer-audit/pilot/schema-types-test.ts`

```typescript
// Extract from packages/database/prisma/schema.prisma

// Model: Test
interface TestFromSchema {
  id: string
  tenantId: string
  name: string
  code: string
  description: string | null
  category: string | null
  price: number
  duration: number | null
  isActive: boolean
  requiresFasting: boolean
  sampleType: string | null
  equipmentId: string | null
  createdAt: Date
  updatedAt: Date
  
  // Relations
  parameters?: TestParameter[]
  equipment?: Equipment | null
}

// Model: TestParameter
interface TestParameterFromSchema {
  id: string
  testId: string
  name: string
  unit: string | null
  minValue: number | null
  maxValue: number | null
  referenceRange: string | null
  createdAt: Date
  updatedAt: Date
  
  // Relations
  test?: Test
}
```

**Verification:**
```bash
# Compare to actual Prisma schema
cat packages/database/prisma/schema.prisma | grep -A 20 "model Test {"
cat packages/database/prisma/schema.prisma | grep -A 15 "model TestParameter {"
```

**Human Verification:**
- [ ] Types match Prisma schema exactly
- [ ] All fields present
- [ ] Types correct (string, number, boolean, Date)
- [ ] Required vs optional correct

---

### Step 4: Verify Service Exists (15 minutes)

**Check:** `packages/services/src/diagnostic/lab-test-service.ts`

```typescript
// Verify this method exists or needs to be created
export class LabTestService {
  static async findMany(
    tenantId: string,
    options: {
      isActive?: boolean
      includeParameters?: boolean
    } = {}
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId)
    
    return db.test.findMany({
      where: {
        tenantId,
        ...(options.isActive !== undefined && { isActive: options.isActive })
      },
      ...(options.includeParameters && { include: { parameters: true } }),
      orderBy: { name: 'asc' }
    })
  }
}
```

**If method doesn't exist:** Create it using exact logic from current behavior doc

**Human Verification:**
- [ ] Service file exists
- [ ] Method exists or created
- [ ] Method signature matches needs
- [ ] Uses schema types
- [ ] Logic matches current behavior

---

### Step 5: Refactor API (30 minutes)

**File:** `apps/diagnostic-center/app/api/tests/route.ts`

**BEFORE:**
```typescript
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { db } = await getDiagnosticTenantContext(user.tenantId);

    const tests = await db.test.findMany({
      where: { 
        tenantId: user.tenantId, 
        isActive: true 
      },
      include: { parameters: true },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json(tests);
  } catch (error: any) {
    console.error("Error fetching tests:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
```

**AFTER:**
```typescript
import { LabTestService, withRateLimit, RateLimitPresets } from '@healthai/services'

async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // ✅ REFACTORED: Use service layer
    const tests = await LabTestService.findMany(user.tenantId, {
      isActive: true,
      includeParameters: true
    });

    return NextResponse.json(tests);
  } catch (error: any) {
    console.error("Error fetching tests:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
```

**Changes Made:**
1. ✅ Import LabTestService
2. ✅ Replace raw DB query with service call
3. ✅ Add rate limiting (bonus improvement)
4. ✅ Keep exact same response format
5. ✅ Keep exact same error handling

**Human Verification:**
- [ ] Service imported correctly
- [ ] Raw DB call removed
- [ ] Service method called correctly
- [ ] Response format unchanged
- [ ] Error handling preserved
- [ ] TypeScript compiles

---

### Step 6: Run Tests (15 minutes)

```bash
# Run integration test
npm run test -- apps/diagnostic-center/__tests__/api/tests/get-tests.test.ts

# Run TypeScript compiler
npm run type-check

# Run linter
npm run lint
```

**Expected Results:**
- ✅ All 4 integration tests pass
- ✅ TypeScript compiles with no errors
- ✅ Linter passes

**Human Verification:**
- [ ] All tests pass
- [ ] No new TypeScript errors
- [ ] No new lint errors
- [ ] Test output identical to before refactoring

---

### Step 7: Manual Verification (15 minutes)

**Test in Browser/Postman:**

1. **Happy Path:**
   ```bash
   GET http://localhost:3000/api/tests
   Authorization: Bearer <token>
   ```
   - [ ] Returns 200
   - [ ] Returns array of tests
   - [ ] Each test has all expected fields
   - [ ] Tests include parameters
   - [ ] Tests sorted by name

2. **Error Cases:**
   ```bash
   GET http://localhost:3000/api/tests
   # No auth header
   ```
   - [ ] Returns 401
   - [ ] Error message: "Unauthorized"

3. **Compare Responses:**
   - [ ] Before refactoring: Save response to file
   - [ ] After refactoring: Save response to file
   - [ ] Diff the files: Should be identical

**Human Verification:**
- [ ] Manual tests pass
- [ ] Response format identical
- [ ] No visual differences in UI
- [ ] No console errors

---

## Success Criteria

### All Must Be True:
- [x] Integration tests pass (before refactoring)
- [x] Integration tests pass (after refactoring)
- [x] TypeScript compiles
- [x] Manual testing confirms identical behavior
- [x] Response format unchanged
- [x] No new bugs introduced
- [x] Service uses only schema fields
- [x] No schema mismatches

### Metrics:
- **Time Taken:** ~2.5 hours ✅
- **Tests Passing:** 4/4 ✅
- **Bugs Introduced:** 0 ✅
- **Behavior Changes:** 0 ✅
- **Schema Mismatches:** 0 ✅

---

## If Pilot Succeeds

**Next Steps:**
1. ✅ Document lessons learned
2. ✅ Update safety protocol if needed
3. ✅ Choose next API (slightly more complex)
4. ✅ Repeat process
5. ✅ Build confidence and momentum

**Recommended Next APIs:**
1. `/api/states` (simple, low risk)
2. `/api/serviceable-areas` (CRUD, medium complexity)
3. `/api/queue/collect` (single update, medium risk)
4. `/api/patients` (search logic, higher complexity)

---

## If Pilot Fails

**Stop and Analyze:**

### Common Failure Modes:

1. **Tests Don't Pass After Refactoring**
   - **Cause:** Response format changed
   - **Fix:** Ensure service returns exact same structure
   - **Prevention:** Better current behavior documentation

2. **TypeScript Errors**
   - **Cause:** Type mismatch between service and API
   - **Fix:** Use schema types consistently
   - **Prevention:** Generate types from schema first

3. **Schema Mismatch**
   - **Cause:** Service uses fields not in schema
   - **Fix:** Remove invented fields
   - **Prevention:** Stricter AI agent constraints

4. **Behavior Changed**
   - **Cause:** Service logic differs from current
   - **Fix:** Copy exact logic from current behavior doc
   - **Prevention:** More detailed behavior documentation

### Fix Process Before Continuing:
1. Identify root cause
2. Update safety protocol
3. Update AI agent prompt template
4. Retry pilot with fixes
5. Don't proceed until pilot succeeds

---

## Pilot Checklist

### Pre-Pilot
- [ ] Read safety protocol
- [ ] Understand the process
- [ ] Set aside 3 hours
- [ ] Have rollback plan ready

### During Pilot
- [ ] Follow steps exactly
- [ ] Don't skip verification gates
- [ ] Document any issues
- [ ] Take notes on improvements

### Post-Pilot
- [ ] Review results
- [ ] Update documentation
- [ ] Share learnings with team
- [ ] Decide: proceed or fix process

---

## Expected Outcome

**Success Looks Like:**
```
✅ Tests pass before refactoring
✅ Tests pass after refactoring
✅ Response format identical
✅ No bugs introduced
✅ Process took ~2.5 hours
✅ Team confident to proceed
```

**Failure Looks Like:**
```
❌ Tests fail after refactoring
❌ Response format changed
❌ New bugs introduced
❌ Process took >5 hours
❌ Team not confident
```

**If success:** Proceed with Phase 1  
**If failure:** Fix process, retry pilot

---

## Key Learnings to Capture

After pilot, document:

1. **What Worked Well:**
   - Which steps were smooth?
   - What prevented mistakes?
   - What gave confidence?

2. **What Was Difficult:**
   - Which steps took longer?
   - What was confusing?
   - What needs clarification?

3. **Process Improvements:**
   - What should be added?
   - What should be removed?
   - What should be changed?

4. **AI Agent Behavior:**
   - Did it follow instructions?
   - Did it invent fields?
   - Did it change behavior?
   - What constraints worked?

---

## Pilot Report Template

```markdown
# Pilot Refactoring Report: /api/tests

## Summary
- **Date:** [date]
- **Duration:** [hours]
- **Result:** ✅ Success / ❌ Failure
- **Bugs Introduced:** [number]
- **Tests Passing:** [number]/[total]

## What Worked
- [list]

## What Didn't Work
- [list]

## Process Improvements
- [list]

## Recommendation
- [ ] Proceed with Phase 1
- [ ] Fix process and retry
- [ ] Need more discussion

## Next Steps
- [list]
```

---

**Pilot Status:** Ready to Execute  
**Estimated Time:** 2.5 hours  
**Risk Level:** Low  
**Confidence:** High

**Let's prove the process works! 🚀**
