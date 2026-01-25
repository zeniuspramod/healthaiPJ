# Lab Orders Domain Checkpoint Report

## Task 6: Lab Orders Domain Checkpoint

**Date:** January 25, 2026  
**Status:** ⚠️ ISSUES FOUND - REQUIRES FIXES

---

## Executive Summary

The Lab Orders domain refactoring has made significant progress with 4 out of 5 APIs refactored. However, several critical issues were identified that must be addressed before proceeding to the Patient Management domain:

1. **Missing Service Methods**: API routes call methods that don't exist in LabOrderService
2. **Raw DB Queries Remaining**: The POST /api/lab-orders/[id]/cancel endpoint still contains raw database queries
3. **Method Name Mismatches**: Inconsistent naming between API routes and service methods

---

## Verification Results

### ✅ 1. All Lab Order APIs Refactored

**Status:** PARTIALLY COMPLETE (4/5 APIs refactored)

| API Endpoint                            | Status            | Service Method                          | Notes                              |
| --------------------------------------- | ----------------- | --------------------------------------- | ---------------------------------- |
| GET /api/lab-orders                     | ✅ Refactored     | `LabOrderService.getLabOrders()`        | **ISSUE: Method doesn't exist**    |
| GET /api/lab-orders/[id]                | ✅ Refactored     | `LabOrderService.getLabOrderById()`     | **ISSUE: Method doesn't exist**    |
| POST /api/lab-orders                    | ✅ Verified       | `LabOrderService.createEmptyOrder()`    | Method exists and is used          |
| PATCH /api/lab-orders/[id]/update-tests | ✅ Refactored     | `LabOrderService.updateLabOrderTests()` | Method exists and is used          |
| DELETE /api/lab-orders/[id]             | ✅ Refactored     | `LabOrderService.deleteLabOrder()`      | Method exists and is used          |
| POST /api/lab-orders/[id]/cancel        | ❌ NOT REFACTORED | N/A                                     | **ISSUE: Contains raw DB queries** |

**Issues Found:**

- API routes call `getLabOrders()` and `getLabOrderById()` but service only has `getOrderById()` and `getOrdersByPatient()`
- POST /api/lab-orders/[id]/cancel still contains raw Prisma queries

---

### ❌ 2. No Raw DB Queries in Lab Order Routes

**Status:** FAILED

**Raw DB Queries Found:**

#### File: `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`

**POST Handler (Lines 48-72):**

```typescript
// Line 52: Raw DB query
const order = await db.labOrder.findFirst({
  where: { id, tenantId },
});

// Line 68: Raw DB query
const cancelledOrder = await db.labOrder.update({
  where: { id },
  data: {
    status: "cancelled",
  },
});
```

**Analysis:**

- The POST handler for cancellation (soft delete) has not been refactored
- It directly uses `db.labOrder.findFirst()` and `db.labOrder.update()`
- This violates the service layer pattern
- The DELETE handler in the same file correctly uses `LabOrderService.deleteLabOrder()`

**Required Fix:**

- Create `LabOrderService.cancelLabOrder()` method
- Refactor POST handler to call the service method
- Remove all raw DB queries from the POST handler

---

### ❌ 3. Template Compliance Across Domain

**Status:** PARTIALLY COMPLIANT

**Template Compliance by File:**

| File                           | API Template     | Service Template | Issues                    |
| ------------------------------ | ---------------- | ---------------- | ------------------------- |
| route.ts (GET /api/lab-orders) | ✅ Compliant     | N/A              | Calls non-existent method |
| [id]/route.ts (GET)            | ✅ Compliant     | N/A              | Calls non-existent method |
| [id]/route.ts (PATCH)          | ✅ Compliant     | N/A              | Correct                   |
| [id]/update-tests/route.ts     | ✅ Compliant     | N/A              | Correct                   |
| [id]/cancel/route.ts (POST)    | ❌ NOT COMPLIANT | N/A              | Contains raw DB queries   |
| [id]/cancel/route.ts (DELETE)  | ✅ Compliant     | N/A              | Correct                   |

**Service Layer Compliance:**

| Method                  | Exists | Template Compliant | Issues                               |
| ----------------------- | ------ | ------------------ | ------------------------------------ |
| `getLabOrders()`        | ❌ NO  | N/A                | **MISSING - Called by API**          |
| `getLabOrderById()`     | ❌ NO  | N/A                | **MISSING - Called by API**          |
| `getOrderById()`        | ✅ YES | ⚠️ Partial         | Exists but not called by API         |
| `createEmptyOrder()`    | ✅ YES | ✅ Compliant       | Correct                              |
| `updateLabOrderTests()` | ✅ YES | ✅ Compliant       | Correct                              |
| `deleteLabOrder()`      | ✅ YES | ✅ Compliant       | Correct                              |
| `cancelLabOrder()`      | ❌ NO  | N/A                | **MISSING - Needed for POST cancel** |

---

## Critical Issues Summary

### Issue #1: Missing Service Methods

**Severity:** HIGH  
**Impact:** API routes will fail at runtime

**Problem:**

- `GET /api/lab-orders` calls `LabOrderService.getLabOrders()` - method doesn't exist
- `GET /api/lab-orders/[id]` calls `LabOrderService.getLabOrderById()` - method doesn't exist

**Current State:**

- Service has `getOrderById()` but API calls `getLabOrderById()`
- Service has `getOrdersByPatient()` but API needs `getLabOrders()` with filtering

**Required Actions:**

1. Add `getLabOrders()` method to LabOrderService with filtering support (status, search, date)
2. Either:
   - Rename `getOrderById()` to `getLabOrderById()`, OR
   - Update API route to call `getOrderById()`

---

### Issue #2: Raw DB Queries in Cancel Endpoint

**Severity:** HIGH  
**Impact:** Violates service layer pattern, inconsistent with other endpoints

**Problem:**

- POST /api/lab-orders/[id]/cancel contains raw Prisma queries
- Does not follow the service layer pattern
- Inconsistent with DELETE handler in same file

**Required Actions:**

1. Create `LabOrderService.cancelLabOrder()` method
2. Move cancellation logic to service method
3. Update POST handler to call service method
4. Remove all raw DB queries from POST handler

---

### Issue #3: Method Naming Inconsistency

**Severity:** MEDIUM  
**Impact:** Confusion, maintenance issues

**Problem:**

- Service has `getOrderById()` but API expects `getLabOrderById()`
- Inconsistent naming convention across the service

**Required Actions:**

- Standardize method naming across the service
- Update either service methods or API routes to match

---

## Recommendations

### Immediate Actions Required (Before Proceeding to Domain 2)

1. **Add Missing Service Methods:**

   ```typescript
   // Add to LabOrderService
   static async getLabOrders(
     tenantId: string,
     filters?: {
       status?: string;
       search?: string;
       date?: string;
     }
   ): Promise<LabOrder[]>

   static async getLabOrderById(
     tenantId: string,
     orderId: string
   ): Promise<LabOrder | null>

   static async cancelLabOrder(
     tenantId: string,
     orderId: string
   ): Promise<LabOrder>
   ```

2. **Refactor POST /api/lab-orders/[id]/cancel:**
   - Remove raw DB queries
   - Call `LabOrderService.cancelLabOrder()`
   - Follow api-template.ts structure

3. **Verify All Endpoints:**
   - Test GET /api/lab-orders
   - Test GET /api/lab-orders/[id]
   - Test POST /api/lab-orders/[id]/cancel
   - Ensure no runtime errors

### Testing Checklist

Before proceeding to Domain 2, user must verify:

- [ ] GET /api/lab-orders returns lab orders with filtering
- [ ] GET /api/lab-orders/[id] returns single lab order
- [ ] POST /api/lab-orders/[id]/cancel successfully cancels orders
- [ ] DELETE /api/lab-orders/[id] successfully deletes orders
- [ ] PATCH /api/lab-orders/[id]/update-tests updates tests correctly
- [ ] No raw DB queries remain in any lab order route
- [ ] All service methods exist and are properly named
- [ ] Template compliance is 100% across all files

---

## Conclusion

The Lab Orders domain refactoring is **NOT READY** to proceed to the next domain. Critical issues must be addressed:

1. Add missing service methods (`getLabOrders`, `getLabOrderById`, `cancelLabOrder`)
2. Refactor POST /api/lab-orders/[id]/cancel to use service layer
3. Verify all endpoints work correctly
4. Achieve 100% template compliance

**Estimated Time to Fix:** 1-2 hours

**Next Steps:**

1. Fix identified issues
2. Re-run checkpoint verification
3. User performs comprehensive domain testing
4. User approves before proceeding to Patient Management domain

---

## Files Requiring Changes

### Service Layer

- `packages/services/src/diagnostic/lab-order-service.ts`
  - Add `getLabOrders()` method
  - Add `getLabOrderById()` method (or rename `getOrderById()`)
  - Add `cancelLabOrder()` method

### API Routes

- `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`
  - Refactor POST handler to use `LabOrderService.cancelLabOrder()`
  - Remove raw DB queries

---

**Report Generated:** January 25, 2026  
**Checkpoint Status:** ❌ FAILED - REQUIRES FIXES
