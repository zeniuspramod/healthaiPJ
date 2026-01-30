# Lab Order Service - Dependency Analysis

## Executive Summary

**Analysis Date**: January 30, 2026
**Service**: `packages/services/src/diagnostic/lab-order-service.ts`
**Impact Scope**: 9 API routes, 2 test files, 1 service file
**Breaking Change Risk**: LOW (using facade pattern with barrel export)

## API Routes Using LabOrderService

### 1. `/api/lab-orders` (GET)

**File**: `apps/diagnostic-center/app/api/lab-orders/route.ts`
**Methods Used**:

- `LabOrderService.getLabOrders(tenantId, filters)`

**Usage**:

```typescript
const orders = await LabOrderService.getLabOrders(user.tenantId, {
  status: statusParam || undefined,
  search: search || undefined,
});
```

**Impact**: Query service - will delegate to LabOrderQueryService

---

### 2. `/api/lab-orders/[id]` (GET)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/route.ts`
**Methods Used**:

- `LabOrderService.getLabOrderById(tenantId, id)`

**Usage**:

```typescript
const order = await LabOrderService.getLabOrderById(user.tenantId, id);
```

**Impact**: Query service - will delegate to LabOrderQueryService

---

### 3. `/api/lab-orders/[id]` (PATCH)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/route.ts`
**Methods Used**:

- `LabOrderService.markSampleCollectionStarted(tenantId, id)`
- `LabOrderService.markSampleCollected(tenantId, id)`
- `LabOrderService.markProcessingStarted(tenantId, id)`
- `LabOrderService.markProcessingCompleted(tenantId, id)`
- `LabOrderService.markResultsVerified(tenantId, id)`
- `LabOrderService.markResultsReleased(tenantId, id)`

**Usage**:

```typescript
switch (action) {
  case "start_collection":
    result = await LabOrderService.markSampleCollectionStarted(tenantId, id);
    break;
  case "complete_collection":
    result = await LabOrderService.markSampleCollected(tenantId, id);
    break;
  // ... 4 more cases
}
```

**Impact**: Status service - will delegate to LabOrderStatusService

---

### 4. `/api/lab-orders/[id]/collect-sample` (POST)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/collect-sample/route.ts`
**Methods Used**:

- `LabOrderService.collectSample(tenantId, orderId, data)`

**Usage**:

```typescript
const result = await LabOrderService.collectSample(tenantId, orderId, {
  sampleType,
  barcodeNumber,
  collectedBy: user.id,
  collectedAt: new Date(),
  notes,
});
```

**Impact**: Sample service - will delegate to LabOrderSampleService

---

### 5. `/api/lab-orders/[id]/collect-samples` (POST)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/collect-samples/route.ts`
**Methods Used**:

- `LabOrderService.collectSamples(tenantId, orderId, userId, samples)`

**Usage**:

```typescript
const result = await LabOrderService.collectSamples(
  user.tenantId,
  orderId,
  user.id,
  samples.map((s) => ({
    sampleType: s.sampleType,
    barcode: s.barcode,
    // ... more fields
  })),
);
```

**Impact**: Sample service - will delegate to LabOrderSampleService

---

### 6. `/api/lab-orders/[id]/save-collection-progress` (POST)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/save-collection-progress/route.ts`
**Methods Used**:

- `LabOrderService.saveCollectionProgress(tenantId, orderId, samples)`

**Usage**:

```typescript
await LabOrderService.saveCollectionProgress(user.tenantId, orderId, samples);
```

**Impact**: Sample service - will delegate to LabOrderSampleService

---

### 7. `/api/lab-orders/[id]/update-tests` (PATCH)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/update-tests/route.ts`
**Methods Used**:

- `LabOrderService.updateLabOrderTests(tenantId, id, tests)`

**Usage**:

```typescript
const updatedOrder = await LabOrderService.updateLabOrderTests(
  user.tenantId,
  id,
  tests,
);
```

**Impact**: Modification service - will delegate to LabOrderModificationService

---

### 8. `/api/lab-orders/[id]/cancel` (POST)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`
**Methods Used**:

- `LabOrderService.cancelLabOrder(tenantId, id)`

**Usage**:

```typescript
const cancelledOrder = await LabOrderService.cancelLabOrder(tenantId, id);
```

**Impact**: Modification service - will delegate to LabOrderModificationService

---

### 9. `/api/lab-orders/[id]/cancel` (DELETE)

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`
**Methods Used**:

- `LabOrderService.deleteLabOrder(tenantId, id)`

**Usage**:

```typescript
const result = await LabOrderService.deleteLabOrder(tenantId, id);
```

**Impact**: Modification service - will delegate to LabOrderModificationService

---

### 10. `/api/queue/register` (POST)

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`
**Methods Used**:

- `LabOrderService.getOrderById(tenantId, labOrderId)` (DEPRECATED)

**Usage**:

```typescript
const labOrder = await LabOrderService.getOrderById(
  user.tenantId,
  result.labOrderId,
);
```

**Impact**: Query service - will delegate to LabOrderQueryService
**Note**: Uses deprecated method - should be updated to getLabOrderById

---

## Test Files Using LabOrderService

### 1. Lab Orders GET Test

**File**: `apps/diagnostic-center/__tests__/api/lab-orders-get.test.ts`
**Methods Used**:

- Imports LabOrderService for mocking

**Impact**: Test will continue to work with orchestrator

---

### 2. Collect Samples Test

**File**: `apps/diagnostic-center/app/api/lab-orders/[id]/collect-samples/route.test.ts`
**Methods Used**:

- `LabOrderService.collectSamples` (mocked)

**Impact**: Test will continue to work with orchestrator

---

## Service Files Using LabOrderService

### 1. Unified Appointment Service

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`
**Methods Used**:

- `LabOrderService.createOrder(tenantId, data)` (dynamic import)
- `LabOrderService.createEmptyOrder(tenantId, data)` (dynamic import)

**Usage**:

```typescript
const { LabOrderService } = await import("./lab-order-service");
await LabOrderService.createOrder(tenantId, { ... });
```

**Impact**: Creation service - will delegate to LabOrderCreationService
**Note**: Uses dynamic import to avoid circular dependencies

---

### 2. Smart Sample Collection Spec

**File**: `.kiro/specs/smart-sample-collection/TASK_1.4_USAGE_EXAMPLE.ts`
**Methods Used**:

- Example usage only (not production code)

**Impact**: None - documentation file

---

## Database Operations Analysis

### Tables Accessed:

1. **labOrder** (primary table)
   - CREATE: createOrder, createEmptyOrder
   - READ: getLabOrders, getLabOrderById, getOrdersByPatient, getMostRecentOrderForPatient
   - UPDATE: updateOrderStatus, all mark\* methods, updateLabOrderTests, cancelLabOrder
   - DELETE: deleteLabOrder

2. **labOrderItem** (related table)
   - CREATE: createOrder, updateLabOrderTests
   - READ: All query methods (via include)
   - DELETE: deleteLabOrder, updateLabOrderTests

3. **sampleTracking** (related table)
   - CREATE: collectSample, collectSamples
   - READ: All query methods (via include)
   - UPDATE: updateSampleStatus, saveCollectionProgress
   - DELETE: deleteLabOrder

4. **patient** (joined table)
   - READ: All query methods (via include)

5. **labTest** (joined table)
   - READ: createOrder, updateLabOrderTests (for name lookup)

6. **testPackage** (joined table)
   - READ: createOrder, updateLabOrderTests (for name lookup)

### Transaction Boundaries:

**7 Critical Transactions** that MUST be preserved:

1. **createEmptyOrder**: Order creation + queue token generation
2. **createOrder**: Order creation + items + queue token generation
3. **collectSample**: Sample tracking + order status update
4. **collectSamples**: Multiple sample tracking + order status update
5. **updateLabOrderTests**: Item deletion + creation + amount recalculation
6. **cancelLabOrder**: Order status + cancellation metadata
7. **deleteLabOrder**: Order + items + sample tracking deletion

### Locking Mechanisms:

**FOR UPDATE** used in queue token generation:

```sql
SELECT "queueToken"
FROM "lab_orders"
WHERE "tenantId" = ${tenantId}
  AND DATE("queueDate") = DATE(${today})
  AND "queueToken" IS NOT NULL
ORDER BY "queueToken" DESC
LIMIT 1
FOR UPDATE
```

**CRITICAL**: This locking mechanism prevents race conditions in queue token generation and MUST be preserved exactly.

---

## Import Pattern Analysis

### Current Import Pattern:

```typescript
import { LabOrderService } from "@healthai/services";
```

### After Refactoring (Zero Breaking Changes):

```typescript
// Barrel export in packages/services/src/index.ts
export { LabOrderOrchestratorService as LabOrderService } from "./diagnostic/lab-order/lab-order-orchestrator.service";

// Also export specialized services for direct access
export { LabOrderCreationService } from "./diagnostic/lab-order/lab-order-creation.service";
export { LabOrderQueryService } from "./diagnostic/lab-order/lab-order-query.service";
export { LabOrderStatusService } from "./diagnostic/lab-order/lab-order-status.service";
export { LabOrderSampleService } from "./diagnostic/lab-order/lab-order-sample.service";
export { LabOrderModificationService } from "./diagnostic/lab-order/lab-order-modification.service";
```

**Result**: All existing imports continue to work unchanged ✅

---

## Impact Summary

### Files Requiring Changes:

- **0 API routes** (zero breaking changes via facade)
- **0 test files** (zero breaking changes via facade)
- **0 service files** (zero breaking changes via facade)
- **1 barrel export** (packages/services/src/index.ts)
- **1 deprecated method usage** (queue/register/route.ts - should update to getLabOrderById)

### Files Created:

- **7 new service files** (lab-order directory)
- **1 orchestrator** (facade maintaining original API)
- **1 utilities file** (shared helpers)

### Files Deleted:

- **1 original file** (lab-order-service.ts)

---

## Risk Assessment

### Breaking Change Risk: **LOW** ✅

- Facade pattern maintains exact API
- Barrel export aliases orchestrator as LabOrderService
- All method signatures preserved
- All return types preserved

### Transaction Risk: **MEDIUM** ⚠️

- 7 transactions must be preserved exactly
- FOR UPDATE locking must be preserved
- Nested transaction logic must be maintained

### Queue Token Risk: **HIGH** 🔴

- Race condition prevention critical
- FOR UPDATE locking must be preserved exactly
- Sequential numbering logic must be maintained
- Date-based token generation must work correctly

### Amount Calculation Risk: **MEDIUM** ⚠️

- GST calculations must be exact
- Total amount calculations must be correct
- Rounding logic must be preserved

### Barcode Validation Risk: **MEDIUM** ⚠️

- Duplicate detection across orders critical
- Validation logic must be preserved exactly

---

## Migration Strategy

### Phase 1: Preparation

1. Create lab-order directory structure
2. Extract utilities (number generation, calculations)
3. Create specialized services

### Phase 2: Implementation

1. Create LabOrderCreationService (with queue token logic)
2. Create LabOrderQueryService
3. Create LabOrderStatusService
4. Create LabOrderSampleService (with barcode validation)
5. Create LabOrderModificationService
6. Create LabOrderOrchestratorService (facade)

### Phase 3: Integration

1. Update barrel export (alias orchestrator)
2. Update unified-appointment-service.ts import
3. Delete original lab-order-service.ts
4. Verify TypeScript compilation
5. Run all tests

### Phase 4: Validation

1. Verify all API routes work
2. Verify all tests pass
3. Verify queue token generation (no race conditions)
4. Verify amount calculations
5. Verify barcode validation

---

## Success Criteria

- [ ] All 9 API routes work unchanged
- [ ] All 2 test files pass
- [ ] Unified appointment service works
- [ ] Queue token generation works (no duplicates)
- [ ] Amount calculations correct
- [ ] Barcode validation works
- [ ] All 7 transactions preserved
- [ ] FOR UPDATE locking preserved
- [ ] TypeScript compiles without errors
- [ ] All files under 500 lines
- [ ] Original file deleted
- [ ] Barrel export updated

---

## Next Steps

1. ✅ Dependency analysis complete
2. ⏭️ Create detailed refactoring plan (Task 6.3)
3. ⏭️ Present for approval (Task 6.4)
4. ⏭️ Begin implementation (Task 7)
