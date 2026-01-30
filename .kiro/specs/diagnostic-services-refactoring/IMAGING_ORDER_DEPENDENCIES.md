# Imaging Order Service - Dependency Analysis

## Executive Summary

**Analysis Date**: January 30, 2026
**Service**: `packages/services/src/diagnostic/imaging-order-service.ts`
**Impact Scope**: 8 API routes, 1 test file, 2 service files
**Breaking Change Risk**: LOW (using facade pattern with barrel export)

## API Routes Using ImagingOrderService

### 1. `/api/imaging-orders` (POST)

**File**: `apps/diagnostic-center/app/api/imaging-orders/route.ts`
**Methods Used**:

- `ImagingOrderService.createImagingOrder(tenantId, data)`

**Usage**:

```typescript
const imagingOrder = await ImagingOrderService.createImagingOrder(
  user.tenantId,
  {
    patientId: data.patientId,
    referringProviderId: data.referringProviderId,
    clinicalIndication: data.clinicalIndication,
    items: data.items,
    checkedInAt: data.checkedInAt,
  },
);
```

**Impact**: Creation service - will delegate to ImagingOrderCreationService

---

### 2. `/api/imaging-orders` (GET)

**File**: `apps/diagnostic-center/app/api/imaging-orders/route.ts`
**Methods Used**:

- `ImagingOrderService.getImagingOrders(tenantId, filters)`

**Usage**:

```typescript
const result = await ImagingOrderService.getImagingOrders(user.tenantId, {
  status: statusFilter,
  patientId,
  dateFrom,
  dateTo,
  search,
  skip,
  take,
  orderBy,
});
```

**Impact**: Query service - will delegate to ImagingOrderQueryService

---

### 3. `/api/imaging-orders/[id]` (GET)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`
**Methods Used**:

- `ImagingOrderService.getOrderWithDetails(tenantId, orderId)`

**Usage**:

```typescript
const order = await ImagingOrderService.getOrderWithDetails(
  user.tenantId,
  orderId,
);
```

**Impact**: Query service - will delegate to ImagingOrderQueryService

---

### 4. `/api/imaging-orders/[id]` (PATCH)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/route.ts`
**Methods Used**:

- `ImagingOrderService.updateImagingOrder(tenantId, orderId, data)`

**Usage**:

```typescript
const updatedOrder = await ImagingOrderService.updateImagingOrder(
  user.tenantId,
  orderId,
  {
    status,
    findings,
    impression,
    imageUrls,
    reportedAt,
    radiologistId,
  },
);
```

**Impact**: Report service - will delegate to ImagingOrderReportService

---

### 5. `/api/imaging-orders/[id]/cancel` (POST)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/cancel/route.ts`
**Methods Used**:

- `ImagingOrderService.cancelImagingOrder(tenantId, orderId)`

**Usage**:

```typescript
const cancelledOrder = await ImagingOrderService.cancelImagingOrder(
  tenantId,
  id,
);
```

**Impact**: Modification service - will delegate to ImagingOrderModificationService

---

### 6. `/api/imaging-orders/[id]/cancel` (DELETE)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/cancel/route.ts`
**Methods Used**:

- `ImagingOrderService.deleteImagingOrder(tenantId, orderId)`

**Usage**:

```typescript
const result = await ImagingOrderService.deleteImagingOrder(tenantId, id);
```

**Impact**: Modification service - will delegate to ImagingOrderModificationService

---

### 7. `/api/imaging-orders/[id]/verify` (POST)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/verify/route.ts`
**Methods Used**:

- `ImagingOrderService.verifyReport(tenantId, orderId, userId)`
- `ImagingOrderService.rejectReport(tenantId, orderId, reason, userId)`

**Usage**:

```typescript
if (action === "verify") {
  result = await ImagingOrderService.verifyReport(
    user.tenantId,
    orderId,
    user.id,
  );
} else {
  result = await ImagingOrderService.rejectReport(
    user.tenantId,
    orderId,
    reason,
    user.id,
  );
}
```

**Impact**: Verification service - will delegate to ImagingOrderVerificationService

---

### 8. `/api/imaging-orders/verification-queue` (GET)

**File**: `apps/diagnostic-center/app/api/imaging-orders/verification-queue/route.ts`
**Methods Used**:

- `ImagingOrderService.getVerificationQueue(tenantId)`

**Usage**:

```typescript
const queue = await ImagingOrderService.getVerificationQueue(user.tenantId);
```

**Impact**: Verification service - will delegate to ImagingOrderVerificationService

---

### 9. `/api/imaging-orders/[id]/release` (POST)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/release/route.ts`
**Methods Used**:

- `ImagingOrderService.releaseReport(tenantId, orderId, deliveryMode)`

**Usage**:

```typescript
const result = await ImagingOrderService.releaseReport(
  user.tenantId,
  orderId,
  deliveryMode,
);
```

**Impact**: Verification service - will delegate to ImagingOrderVerificationService

---

### 10. `/api/imaging-orders/[id]/history` (GET)

**File**: `apps/diagnostic-center/app/api/imaging-orders/[id]/history/route.ts`
**Methods Used**:

- `ImagingOrderService.getOrderHistory(tenantId, orderId)`

**Usage**:

```typescript
const history = await ImagingOrderService.getOrderHistory(
  user.tenantId,
  orderId,
);
```

**Impact**: Verification service - will delegate to ImagingOrderVerificationService

---

### 11. `/api/queue/register` (POST)

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`
**Methods Used**:

- `ImagingOrderService.getOrderById(tenantId, orderId)` (DEPRECATED)

**Usage**:

```typescript
const imagingOrder = await ImagingOrderService.getOrderById(
  user.tenantId,
  result.imagingOrderId,
);
```

**Impact**: Query service - will delegate to ImagingOrderQueryService
**Note**: Uses deprecated method - should be updated to getImagingOrderById

---

## Test Files Using ImagingOrderService

### 1. Imaging Queue Test

**File**: `apps/diagnostic-center/__tests__/api/imaging-queue.test.ts`
**Methods Used**:

- `ImagingOrderService.getActiveQueue` (mocked)

**Impact**: Test will continue to work with orchestrator

---

## Service Files Using ImagingOrderService

### 1. Queue Service

**File**: `packages/services/src/diagnostic/queue-service.ts`
**Methods Used**:

- `ImagingOrderService.createOrder(tenantId, data)` (2 usages)

**Usage**:

```typescript
imagingOrder = await ImagingOrderService.createOrder(tenantId, {
  patientId: appointment.patientId,
  referringProviderId: referringProviderId,
  clinicalIndication: clinicalIndication,
  items: imagingTests.map(...),
  checkedInAt: new Date(),
});
```

**Impact**: Creation service - will delegate to ImagingOrderCreationService

---

### 2. Unified Appointment Service

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`
**Methods Used**:

- `ImagingOrderService.createOrder(tenantId, data)` (dynamic import, 2 usages)

**Usage**:

```typescript
const { ImagingOrderService } = await import("./imaging-order-service");
await ImagingOrderService.createOrder(tenantId, {
  patientId: data.patientId,
  referringProviderId: data.referringProviderId,
  clinicalIndication: data.clinicalIndication,
  items: imagingItems.map(...),
  checkedInAt: data.checkedInAt,
});
```

**Impact**: Creation service - will delegate to ImagingOrderCreationService
**Note**: Uses dynamic import to avoid circular dependencies

---

## Database Operations Analysis

### Tables Accessed:

1. **imagingOrder** (primary table)
   - CREATE: createOrder, createImagingOrder
   - READ: All query methods
   - UPDATE: updateOrderStatus, mark\* methods, uploadReport, updateImagingOrder, cancelImagingOrder, verifyReport, rejectReport, releaseReport
   - DELETE: deleteImagingOrder

2. **imagingOrderItem** (related table)
   - CREATE: createOrder (via nested create)
   - READ: All query methods (via include)
   - DELETE: deleteImagingOrder

3. **imagingOrderHistory** (related table)
   - CREATE: rejectReport
   - READ: getOrderHistory
   - DELETE: deleteImagingOrder

4. **patient** (joined table)
   - READ: All query methods (via include)

5. **referringProvider** (joined table)
   - READ: All query methods (via include)
   - READ: createOrder (for commission calculation)

6. **service** (joined table)
   - READ: getOrderWithDetails (via include)

7. **payment** (related table)
   - UPDATE: cancelImagingOrder
   - DELETE: deleteImagingOrder

8. **commissionLedger** (related table)
   - CREATE: createOrder
   - UPDATE: releaseReport

9. **appointment** (related table)
   - READ: releaseReport (for sync)

10. **user** (for name lookups)
    - READ: getVerificationQueue, getOrderHistory

### Transaction Boundaries:

**4 Critical Transactions** that MUST be preserved:

1. **createOrder**: Order creation + items + commission ledger (with advisory lock)
2. **cancelImagingOrder**: Order status + payment updates
3. **deleteImagingOrder**: Order + items + history + payment deletion
4. **rejectReport**: History creation + order status update
5. **releaseReport**: Status + commission + appointment sync

### Locking Mechanisms:

**Advisory Lock** used in order creation:

```typescript
const lockId = getTokenLockId(tenantId, "imaging");
await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;
```

**CRITICAL**: This advisory lock prevents race conditions in queue token generation and MUST be preserved exactly.

---

## Import Pattern Analysis

### Current Import Pattern:

```typescript
import { ImagingOrderService } from "@healthai/services";
```

### After Refactoring (Zero Breaking Changes):

```typescript
// Barrel export in packages/services/src/index.ts
export { ImagingOrderOrchestratorService as ImagingOrderService } from "./diagnostic/imaging-order/imaging-order-orchestrator.service";

// Also export specialized services for direct access
export { ImagingOrderCreationService } from "./diagnostic/imaging-order/imaging-order-creation.service";
export { ImagingOrderQueryService } from "./diagnostic/imaging-order/imaging-order-query.service";
export { ImagingOrderStatusService } from "./diagnostic/imaging-order/imaging-order-status.service";
export { ImagingOrderReportService } from "./diagnostic/imaging-order/imaging-order-report.service";
export { ImagingOrderVerificationService } from "./diagnostic/imaging-order/imaging-order-verification.service";
export { ImagingOrderModificationService } from "./diagnostic/imaging-order/imaging-order-modification.service";
```

**Result**: All existing imports continue to work unchanged ✅

---

## Impact Summary

### Files Requiring Changes:

- **0 API routes** (zero breaking changes via facade)
- **0 test files** (zero breaking changes via facade)
- **0 service files** (zero breaking changes via facade)
- **1 barrel export** (packages/services/src/index.ts)
- **1 deprecated method usage** (queue/register/route.ts - should update to getImagingOrderById)

### Files Created:

- **8 new service files** (imaging-order directory)
- **1 orchestrator** (facade maintaining original API)
- **1 utilities file** (shared helpers)

### Files Deleted:

- **1 original file** (imaging-order-service.ts)

---

## Risk Assessment

### Breaking Change Risk: **LOW** ✅

- Facade pattern maintains exact API
- Barrel export aliases orchestrator as ImagingOrderService
- All method signatures preserved
- All return types preserved

### Transaction Risk: **MEDIUM** ⚠️

- 4 transactions must be preserved exactly
- Advisory lock must be preserved
- Nested transaction logic must be maintained

### Advisory Lock Risk: **HIGH** 🔴

- Race condition prevention critical
- Advisory lock must be preserved exactly
- Lock ID generation must be maintained
- Token generation logic must work correctly

### Commission Ledger Risk: **MEDIUM** ⚠️

- Auto-creation logic must be preserved
- Status update logic must be preserved

### Appointment Sync Risk: **MEDIUM** ⚠️

- Dynamic import pattern must be maintained
- Sync logic must be preserved exactly

### Verification Workflow Risk: **MEDIUM** ⚠️

- Draft → Verified → Released flow must be preserved
- History tracking must be maintained
- User name lookups must work correctly

---

## Migration Strategy

### Phase 1: Preparation

1. Create imaging-order directory structure
2. Extract utilities (number generation, user lookups)
3. Create specialized services

### Phase 2: Implementation

1. Create ImagingOrderCreationService (with advisory lock logic)
2. Create ImagingOrderQueryService
3. Create ImagingOrderStatusService
4. Create ImagingOrderReportService
5. Create ImagingOrderVerificationService (with history tracking)
6. Create ImagingOrderModificationService
7. Create ImagingOrderOrchestratorService (facade)

### Phase 3: Integration

1. Update barrel export (alias orchestrator)
2. Update unified-appointment-service.ts import
3. Delete original imaging-order-service.ts
4. Verify TypeScript compilation
5. Run all tests

### Phase 4: Validation

1. Verify all API routes work
2. Verify all tests pass
3. Verify queue token generation (no race conditions)
4. Verify commission ledger creation
5. Verify appointment sync
6. Verify verification workflow

---

## Success Criteria

- [ ] All 10 API routes work unchanged
- [ ] All 1 test file passes
- [ ] Queue service works
- [ ] Unified appointment service works
- [ ] Queue token generation works (no duplicates)
- [ ] Commission ledger creation works
- [ ] Appointment sync works
- [ ] Verification workflow works
- [ ] All 4 transactions preserved
- [ ] Advisory lock preserved
- [ ] TypeScript compiles without errors
- [ ] All files under 500 lines
- [ ] Original file deleted
- [ ] Barrel export updated

---

## Next Steps

1. ✅ Dependency analysis complete
2. ⏭️ Create detailed refactoring plan (Task 9.3)
3. ⏭️ Present for approval (Task 9.4)
4. ⏭️ Begin implementation (Task 10)
