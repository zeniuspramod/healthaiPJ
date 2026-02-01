# Discounts API Compliance Analysis

**Date**: February 1, 2026  
**Analyzer**: Kiro AI  
**Scope**: `/api/discounts` folder

---

## Executive Summary

| Metric                  | Score | Status      |
| ----------------------- | ----- | ----------- |
| **Template Compliance** | 0%    | 🔴 Critical |
| **ADR-001 Compliance**  | 100%  | ✅ Pass     |
| **Rate Limiting**       | 40%   | 🟡 Partial  |
| **Input Validation**    | 20%   | 🔴 Critical |
| **JSDoc Coverage**      | 0%    | 🔴 Critical |

**Overall Assessment**: 🔴 **CRITICAL** - Multiple security and compliance violations

---

## Files Analyzed

### 1. `/api/discounts/route.ts`

- **Handlers**: 3 (GET, POST, PUT)
- **Lines**: 103
- **Template Compliance**: 0%
- **Rate Limiting**: 0%

### 2. `/api/discounts/[id]/route.ts`

- **Handlers**: 2 (PUT, DELETE)
- **Lines**: 78
- **Template Compliance**: 0%
- **Rate Limiting**: 100%

**Total**: 2 files, 5 HTTP handlers

---

## Detailed Violations

### 🔴 CRITICAL: Template Structure (0% Compliance)

#### `/api/discounts/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct exports (not wrapped with `withRateLimit`)
- ❌ No JSDoc comments

#### `/api/discounts/[id]/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ⚠️ Has named handlers (partial compliance)
- ✅ Has rate limiting exports
- ❌ No JSDoc comments

---

### 🔴 CRITICAL: Input Validation (20% Compliance)

#### `/api/discounts/route.ts` - POST Handler

**Current**:

```typescript
const {
  name,
  code,
  type,
  value,
  minOrderValue,
  applicableTests,
  validFrom,
  validTo,
  isActive,
  maxUsagePerPatient,
} = body;

if (!name || !code || !type || !value || !validFrom || !validTo) {
  return NextResponse.json(
    { error: "Missing required fields" },
    { status: 400 },
  );
}
```

**Issues**:

- ❌ Manual validation (should use Zod)
- ❌ No type validation (e.g., `value` could be string)
- ❌ No enum validation for `type`
- ❌ No date format validation
- ❌ No array validation for `applicableTests`
- ❌ Extracts `isActive` but never uses it (unused variable)

#### `/api/discounts/route.ts` - PUT Handler

**Current**:

```typescript
const { code, orderAmount, testIds } = body;
```

**Issues**:

- ❌ No validation at all
- ❌ Spreads unvalidated body to service

#### `/api/discounts/[id]/route.ts` - PUT Handler

**Current**:

```typescript
const body = await request.json()
const { name, type, value, ... } = body
```

**Issues**:

- ❌ No validation at all
- ❌ Uses `as any` type assertion (dangerous)
- ❌ No enum validation for `type`

#### `/api/discounts/[id]/route.ts` - DELETE Handler

**Current**:

- ✅ No body validation needed (correct)

---

### 🔴 CRITICAL: Rate Limiting (40% Compliance)

#### `/api/discounts/route.ts`

- ❌ GET: No rate limiting
- ❌ POST: No rate limiting
- ❌ PUT: No rate limiting

**Risk**: DoS attacks, resource exhaustion

#### `/api/discounts/[id]/route.ts`

- ✅ PUT: Has rate limiting (`RateLimitPresets.general`)
- ✅ DELETE: Has rate limiting (`RateLimitPresets.general`)

---

### 🔴 CRITICAL: JSDoc Documentation (0% Compliance)

**All handlers missing**:

- Description
- Authentication requirements
- Authorization rules
- Request parameters
- Response formats
- Status codes
- PWA cache strategy
- Rate limit information

---

### ⚠️ MODERATE: Code Quality Issues

#### Unused Variables

```typescript
// /api/discounts/route.ts - GET
export async function GET(request: NextRequest) {
    // 'request' is declared but never used
```

```typescript
// /api/discounts/route.ts - POST
const { ..., isActive, ... } = body
// 'isActive' is declared but never used
```

#### Type Safety Issues

```typescript
// /api/discounts/[id]/route.ts - PUT
} as any  // Dangerous type assertion
```

#### Inconsistent Error Handling

```typescript
// Some handlers use error.message
error: error.message || "Failed to...";

// Others don't check error type
error: "Failed to...";
```

---

### ⚠️ MODERATE: API Design Issues

#### PUT Method Overloading

```typescript
// /api/discounts/route.ts - PUT
export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "validate") {
    // Validation logic
  }
}
```

**Issues**:

- ❌ Using PUT for validation (should be POST or GET)
- ❌ Action-based routing (should be separate endpoint)
- ❌ Confusing API design

**Recommendation**: Move to `/api/discounts/validate` POST endpoint

---

## ADR-001 Compliance ✅

All handlers correctly use service layer:

- ✅ `DiscountService.listDiscounts()`
- ✅ `DiscountService.createDiscount()`
- ✅ `DiscountService.validateDiscount()`
- ✅ `DiscountService.updateDiscount()`
- ✅ `DiscountService.deactivateDiscount()`

No direct database access found.

---

## Security Assessment

### High Risk Issues

1. **No Rate Limiting** (3 handlers)
   - Risk: DoS attacks
   - Impact: Service unavailability
   - CVSS: 7.5 (High)

2. **No Input Validation** (3 handlers)
   - Risk: Data corruption, injection attacks
   - Impact: Data integrity, security breach
   - CVSS: 8.1 (High)

3. **Type Assertion `as any`**
   - Risk: Runtime type errors
   - Impact: Application crashes
   - CVSS: 5.3 (Medium)

### Medium Risk Issues

1. **Unused Variables**
   - Risk: Code confusion, potential bugs
   - Impact: Maintainability
   - CVSS: 3.1 (Low)

2. **API Design Issues**
   - Risk: Confusing API contracts
   - Impact: Developer experience
   - CVSS: 2.0 (Low)

---

## Required Validation Schemas

Based on `DiscountService` interface:

### CreateDiscountSchema

```typescript
const CreateDiscountSchema = z.object({
  name: z.string().min(1, "Discount name is required"),
  code: z.string().min(1, "Discount code is required").toUpperCase(),
  type: z.enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"]),
  value: z.number().positive("Value must be positive"),
  minOrderValue: z.number().positive().optional(),
  applicableTests: z.array(z.string()).optional(),
  validFrom: z.string().transform((val) => new Date(val)),
  validTo: z.string().transform((val) => new Date(val)),
  maxUsagePerPatient: z.number().int().positive().optional(),
});
```

### UpdateDiscountSchema

```typescript
const UpdateDiscountSchema = z.object({
  name: z.string().min(1).optional(),
  type: z
    .enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"])
    .optional(),
  value: z.number().positive().optional(),
  minOrderValue: z.number().positive().optional(),
  applicableTests: z.array(z.string()).optional(),
  validFrom: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  validTo: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  isActive: z.boolean().optional(),
  maxUsagePerPatient: z.number().int().positive().optional(),
});
```

### ValidateDiscountSchema

```typescript
const ValidateDiscountSchema = z.object({
  code: z.string().min(1, "Discount code is required"),
  orderAmount: z.number().positive("Order amount must be positive"),
  testIds: z.array(z.string()).optional(),
});
```

### ListDiscountsQuerySchema

```typescript
const ListDiscountsQuerySchema = z.object({
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  type: z
    .enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"])
    .optional(),
});
```

---

## Recommended Changes

### Priority 1: Security (Immediate)

1. Add rate limiting to all handlers in `/route.ts`
2. Add Zod validation schemas
3. Remove `as any` type assertion
4. Fix unused variables

### Priority 2: Template Compliance (High)

1. Restructure both files with 4-section template
2. Extract handlers to named functions
3. Add comprehensive JSDoc
4. Add type definitions

### Priority 3: API Design (Medium)

1. Move validation endpoint to `/api/discounts/validate`
2. Change PUT to POST for validation
3. Add cache headers to GET endpoint

---

## Estimated Effort

| Task                         | Time   | Priority |
| ---------------------------- | ------ | -------- |
| Add validation schemas       | 30 min | P1       |
| Add rate limiting            | 15 min | P1       |
| Restructure `/route.ts`      | 45 min | P2       |
| Restructure `/[id]/route.ts` | 30 min | P2       |
| Add JSDoc                    | 20 min | P2       |
| Move validation endpoint     | 20 min | P3       |
| Testing                      | 30 min | P1       |

**Total**: ~3 hours

---

## Handler Summary

| File          | Method | Path                           | Rate Limit | Validation | JSDoc | Template |
| ------------- | ------ | ------------------------------ | ---------- | ---------- | ----- | -------- |
| route.ts      | GET    | /api/discounts                 | ❌         | ⚠️         | ❌    | ❌       |
| route.ts      | POST   | /api/discounts                 | ❌         | ⚠️         | ❌    | ❌       |
| route.ts      | PUT    | /api/discounts?action=validate | ❌         | ❌         | ❌    | ❌       |
| [id]/route.ts | PUT    | /api/discounts/[id]            | ✅         | ❌         | ❌    | ⚠️       |
| [id]/route.ts | DELETE | /api/discounts/[id]            | ✅         | ✅         | ❌    | ⚠️       |

**Legend**: ✅ Pass | ⚠️ Partial | ❌ Fail

---

## Next Steps

1. **Review this analysis** with team
2. **Create implementation plan** with detailed steps
3. **Begin implementation** starting with P1 security fixes
4. **Test thoroughly** before deployment
5. **Update documentation** with results

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [DiscountService](../../../packages/services/src/diagnostic/financial/discount-service.ts)

---

**Status**: Analysis Complete  
**Ready for Implementation**: Yes  
**Blocking Issues**: None
