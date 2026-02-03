# Lab Order Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `lab-order-service.ts` (1,257 lines) into 7 focused files
**Strategy**: Facade pattern with specialized services
**Impact**: Zero breaking changes (barrel export alias)
**Timeline**: 7 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── lab-order/
│   ├── lab-order-orchestrator.service.ts      (~200 lines)
│   ├── lab-order-creation.service.ts          (~250 lines)
│   ├── lab-order-query.service.ts             (~200 lines)
│   ├── lab-order-status.service.ts            (~180 lines)
│   ├── lab-order-sample.service.ts            (~300 lines)
│   ├── lab-order-modification.service.ts      (~250 lines)
│   └── lab-order-utils.ts                     (~100 lines)
└── lab-order-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Utility File: lab-order-utils.ts (~100 lines)

**File**: `lab-order-utils.ts`
**Responsibility**: Shared helper functions

#### Functions:

1. **generateOrderNumber** (~15 lines)

   ```typescript
   export function generateOrderNumber(): string {
     const now = new Date();
     const timestamp = now.getTime().toString().slice(-6);
     const random = Math.random().toString(36).substr(2, 9).toUpperCase();
     return `ORD-${Date.now()}-${random}`;
   }
   ```

2. **calculateGST** (~10 lines)

   ```typescript
   export function calculateGST(
     amount: number,
     gstRate: number = 0.18,
   ): number {
     return Math.round(amount * gstRate * 100) / 100;
   }
   ```

3. **calculateNetAmount** (~10 lines)

   ```typescript
   export function calculateNetAmount(
     totalAmount: number,
     gstAmount: number,
   ): number {
     return totalAmount + gstAmount;
   }
   ```

4. **validateStatusTransition** (~30 lines)

   ```typescript
   export function validateStatusTransition(
     currentStatus: string,
     newStatus: string,
   ): { valid: boolean; allowedStatuses: string[] } {
     const validTransitions: Record<string, string[]> = {
       pending: ["collecting", "cancelled"],
       collecting: ["collected", "cancelled"],
       collected: ["processing", "cancelled"],
       processing: ["processed", "cancelled"],
       processed: ["verified"],
       verified: ["released"],
       released: [],
       cancelled: [],
     };

     const allowedStatuses = validTransitions[currentStatus] || [];
     return {
       valid: allowedStatuses.includes(newStatus),
       allowedStatuses,
     };
   }
   ```

5. **generateBarcode** (~15 lines)

   ```typescript
   export function generateBarcode(): string {
     const timestamp = Date.now();
     const random = Math.random().toString(36).substr(2, 9).toUpperCase();
     return `SMPL-${timestamp}-${random}`;
   }
   ```

6. **buildChainOfCustody** (~20 lines)

   ```typescript
   export function buildChainOfCustody(
     userId: string,
     metadata: {
       notes?: string;
       priority?: string;
       fastingStatus?: string;
       actualVolume?: string;
       collectionSite?: string;
       testIds?: string[];
     },
   ): any {
     const chainOfCustody: any = {
       collected: {
         by: userId,
         at: new Date().toISOString(),
         notes: metadata.notes,
       },
     };

     // Add optional fields
     if (metadata.priority) chainOfCustody.priority = metadata.priority;
     if (metadata.fastingStatus)
       chainOfCustody.fastingStatus = metadata.fastingStatus;
     if (metadata.actualVolume)
       chainOfCustody.actualVolume = metadata.actualVolume;
     if (metadata.collectionSite)
       chainOfCustody.collectionSite = metadata.collectionSite;
     if (metadata.testIds) chainOfCustody.testIds = metadata.testIds;

     return chainOfCustody;
   }
   ```

#### Dependencies:

- None (pure functions)

---

### Service 1: LabOrderCreationService (~250 lines)

**File**: `lab-order-creation.service.ts`
**Responsibility**: Order creation and initialization

#### Methods (3 total):

1. **createEmptyOrder** (~85 lines)
   - **TRANSACTION**: Order creation + queue token generation
   - Generates order number
   - Generates queue token (FOR UPDATE locking)
   - Creates order with zero amounts
   - Returns created order

2. **createOrder** (~140 lines)
   - **TRANSACTION**: Order creation + items + queue token generation
   - Generates order number
   - Generates queue token (FOR UPDATE locking)
   - Calculates amounts (total, GST, net)
   - Creates order with items
   - Returns created order

3. **generateBarcode** (~25 lines)
   - Generates unique barcode for samples
   - Format: SMPL-{timestamp}-{random}
   - Returns barcode string

#### Critical Logic:

**Queue Token Generation** (MUST preserve exactly):

```typescript
// Use FOR UPDATE to lock the last order row
const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
  SELECT "queueToken"
  FROM "lab_orders"
  WHERE "tenantId" = ${tenantId}
    AND DATE("queueDate") = DATE(${today})
    AND "queueToken" IS NOT NULL
  ORDER BY "queueToken" DESC
  LIMIT 1
  FOR UPDATE
`;

let nextNumber = 1;
if (lastOrder.length > 0 && lastOrder[0].queueToken) {
  const match = lastOrder[0].queueToken.match(/A(\d+)/);
  if (match) {
    nextNumber = parseInt(match[1]) + 1;
  }
}

queueToken = `A${nextNumber.toString().padStart(3, "0")}`;
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `generateOrderNumber` from `lab-order-utils.ts`
- `calculateGST`, `calculateNetAmount` from `lab-order-utils.ts`
- `generateBarcode` from `lab-order-utils.ts`

---

### Service 2: LabOrderQueryService (~200 lines)

**File**: `lab-order-query.service.ts`
**Responsibility**: Order retrieval and filtering

#### Methods (4 total):

1. **getLabOrders** (~70 lines)
   - Lists orders with filtering
   - Supports status, date range, patient search
   - Pagination support
   - Includes patient and items
   - Returns orders array

2. **getLabOrderById** (~40 lines)
   - Gets single order by ID
   - Includes patient, items, sample tracking
   - Returns order or null

3. **getOrdersByPatient** (~15 lines)
   - Gets all orders for a patient
   - Includes items
   - Returns orders array

4. **getMostRecentOrderForPatient** (~55 lines)
   - Gets latest order for a patient
   - Includes patient, items, and sample tracking
   - Returns order or null

5. **getOrderById** (~5 lines)
   - DEPRECATED - Alias for getLabOrderById
   - Will be removed during refactoring

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`

---

### Service 3: LabOrderStatusService (~180 lines)

**File**: `lab-order-status.service.ts`
**Responsibility**: Order status management

#### Methods (8 total):

1. **updateOrderStatus** (~20 lines)
   - Generic status update
   - Updates status field
   - Returns updated order

2. **markSampleCollectionStarted** (~18 lines)
   - Sets status to "collecting"
   - Records timestamp
   - Returns updated order

3. **markSampleCollected** (~18 lines)
   - Sets status to "collected"
   - Records timestamp
   - Returns updated order

4. **markProcessingStarted** (~18 lines)
   - Sets status to "processing"
   - Records timestamp
   - Returns updated order

5. **markProcessingCompleted** (~18 lines)
   - Sets status to "processed"
   - Records timestamp
   - Returns updated order

6. **markResultsVerified** (~18 lines)
   - Sets status to "verified"
   - Records timestamp
   - Returns updated order

7. **markResultsReleased** (~18 lines)
   - Sets status to "released"
   - Records timestamp
   - Returns updated order

8. **validateStatusTransition** (~20 lines)
   - Helper method using utility function
   - Validates allowed transitions
   - Throws error if invalid

#### Consolidation Opportunity:

All 7 mark\* methods have similar structure. Consider consolidating into:

```typescript
static async updateStatus(
  tenantId: string,
  orderId: string,
  status: string,
  timestampField?: string
)
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `validateStatusTransition` from `lab-order-utils.ts`

---

### Service 4: LabOrderSampleService (~300 lines)

**File**: `lab-order-sample.service.ts`
**Responsibility**: Sample collection and tracking

#### Methods (4 total):

1. **collectSample** (~80 lines)
   - **TRANSACTION**: Sample tracking + order status update
   - Creates sample tracking record
   - Updates order status to "collecting"
   - Returns sample tracking record

2. **collectSamples** (~185 lines)
   - **TRANSACTION**: Multiple sample tracking + order status update
   - Validates barcodes (no duplicates within order)
   - Validates barcodes (no duplicates across orders)
   - Creates multiple sample tracking records
   - Updates order status to "collected"
   - Chain of custody tracking
   - Returns created samples

3. **saveCollectionProgress** (~85 lines)
   - Saves partial collection progress
   - Updates sample tracking records
   - Allows resuming interrupted collections
   - Returns updated samples

4. **updateSampleStatus** (~70 lines)
   - Updates sample lifecycle status
   - Validates status transitions
   - Updates chain of custody
   - Returns updated sample

5. **createSampleTracking** (~30 lines)
   - DEPRECATED - Creates sample tracking record
   - Will be removed during refactoring

#### Critical Logic:

**Barcode Validation** (MUST preserve exactly):

```typescript
// Step 1: Check for duplicate barcodes within the same order
const existingInOrder = await tx.sampleTracking.findMany({
  where: {
    orderId: orderId,
    barcodeNumber: { in: barcodes },
  },
  select: {
    barcodeNumber: true,
  },
});

if (existingInOrder.length > 0) {
  const duplicates = existingInOrder.map((s) => s.barcodeNumber).join(", ");
  throw new Error(`Duplicate barcode(s) detected in this order: ${duplicates}`);
}

// Step 2: Check for duplicate barcodes across different orders
const existingSamples = await tx.sampleTracking.findMany({
  where: {
    barcodeNumber: { in: barcodes },
    orderId: { not: orderId },
  },
  select: {
    barcodeNumber: true,
  },
});

if (existingSamples.length > 0) {
  const duplicates = existingSamples.map((s) => s.barcodeNumber).join(", ");
  throw new Error(
    `Duplicate barcode(s) detected in other orders: ${duplicates}`,
  );
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `buildChainOfCustody` from `lab-order-utils.ts`

---

### Service 5: LabOrderModificationService (~250 lines)

**File**: `lab-order-modification.service.ts`
**Responsibility**: Order updates and deletion

#### Methods (3 total):

1. **updateLabOrderTests** (~115 lines)
   - **TRANSACTION**: Item deletion + creation + amount recalculation
   - Validates order status (must be "pending" or "collecting")
   - Deletes existing items
   - Creates new items
   - Recalculates amounts (total, GST, net)
   - Returns updated order

2. **cancelLabOrder** (~60 lines)
   - **TRANSACTION**: Order status + cancellation metadata
   - Validates cancellable status
   - Updates status to "cancelled"
   - Records cancellation reason and timestamp
   - Returns cancelled order

3. **deleteLabOrder** (~105 lines)
   - **TRANSACTION**: Order + items + sample tracking deletion
   - Validates deletable status
   - Deletes sample tracking records
   - Deletes order items
   - Deletes order
   - Returns success message

#### Critical Logic:

**Amount Recalculation** (MUST preserve exactly):

```typescript
// Calculate new amounts
const totalAmount = tests.reduce((sum, test) => sum + test.price, 0);
const gstAmount = calculateGST(totalAmount);
const netAmount = calculateNetAmount(totalAmount, gstAmount);

// Update order with new amounts
await tx.labOrder.update({
  where: { id: orderId, tenantId },
  data: {
    totalAmount,
    gstAmount,
    netAmount,
  },
});
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `calculateGST`, `calculateNetAmount` from `lab-order-utils.ts`

---

### Service 6: LabOrderOrchestratorService (~200 lines)

**File**: `lab-order-orchestrator.service.ts`
**Responsibility**: Facade maintaining original API

#### Methods (23 total - all original methods):

**Simple Delegation**:

1. createEmptyOrder → LabOrderCreationService
2. createOrder → LabOrderCreationService
3. generateBarcode → LabOrderCreationService
4. getLabOrders → LabOrderQueryService
5. getLabOrderById → LabOrderQueryService
6. getOrdersByPatient → LabOrderQueryService
7. getMostRecentOrderForPatient → LabOrderQueryService
8. updateOrderStatus → LabOrderStatusService
9. markSampleCollectionStarted → LabOrderStatusService
10. markSampleCollected → LabOrderStatusService
11. markProcessingStarted → LabOrderStatusService
12. markProcessingCompleted → LabOrderStatusService
13. markResultsVerified → LabOrderStatusService
14. markResultsReleased → LabOrderStatusService
15. collectSample → LabOrderSampleService
16. collectSamples → LabOrderSampleService
17. saveCollectionProgress → LabOrderSampleService
18. updateSampleStatus → LabOrderSampleService
19. updateLabOrderTests → LabOrderModificationService
20. cancelLabOrder → LabOrderModificationService
21. deleteLabOrder → LabOrderModificationService

**Deprecated Methods** (remove during refactoring): 22. getOrderById → Remove (use getLabOrderById) 23. createSampleTracking → Remove (use collectSample)

#### Structure:

```typescript
import { LabOrderCreationService } from "./lab-order-creation.service";
import { LabOrderQueryService } from "./lab-order-query.service";
import { LabOrderStatusService } from "./lab-order-status.service";
import { LabOrderSampleService } from "./lab-order-sample.service";
import { LabOrderModificationService } from "./lab-order-modification.service";

/**
 * Orchestrator service for lab order operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class LabOrderOrchestratorService {
  // All 21 methods as simple facades (excluding 2 deprecated)
  static async createOrder(...args) {
    return LabOrderCreationService.createOrder(...args);
  }

  // ... etc for all methods
}
```

#### Dependencies:

- All 5 specialized services

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/lab-order
```

### Step 2: Create Utility File

- Create `lab-order-utils.ts`
- Extract and implement utility functions
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **LabOrderCreationService** (depends on utils only)
2. **LabOrderQueryService** (no dependencies on other lab order services)
3. **LabOrderStatusService** (depends on utils only)
4. **LabOrderSampleService** (depends on utils only)
5. **LabOrderModificationService** (depends on utils only)

### Step 4: Create Orchestrator

- Create `LabOrderOrchestratorService`
- Import all specialized services
- Implement all 21 methods as facades (exclude 2 deprecated)

### Step 5: Update Barrel Export

Update `packages/services/src/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { LabOrderOrchestratorService as LabOrderService } from "./diagnostic/lab-order/lab-order-orchestrator.service";

// Also export specialized services for direct access
export { LabOrderCreationService } from "./diagnostic/lab-order/lab-order-creation.service";
export { LabOrderQueryService } from "./diagnostic/lab-order/lab-order-query.service";
export { LabOrderStatusService } from "./diagnostic/lab-order/lab-order-status.service";
export { LabOrderSampleService } from "./diagnostic/lab-order/lab-order-sample.service";
export { LabOrderModificationService } from "./diagnostic/lab-order/lab-order-modification.service";
```

### Step 6: Update Internal Import

Update `packages/services/src/diagnostic/unified-appointment-service.ts`:

```typescript
// Change from:
const { LabOrderService } = await import("./lab-order-service");

// To:
const { LabOrderService } =
  await import("./lab-order/lab-order-orchestrator.service");
```

### Step 7: Delete Original File

```bash
rm packages/services/src/diagnostic/lab-order-service.ts
```

### Step 8: Verify

- Run TypeScript compilation: `npx tsc --noEmit`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                              | Estimated Lines | Status               |
| --------------------------------- | --------------- | -------------------- |
| lab-order-creation.service.ts     | 250             | ✅ Under 400         |
| lab-order-query.service.ts        | 200             | ✅ Under 400         |
| lab-order-status.service.ts       | 180             | ✅ Under 400         |
| lab-order-sample.service.ts       | 300             | ✅ Under 400         |
| lab-order-modification.service.ts | 250             | ✅ Under 400         |
| lab-order-orchestrator.service.ts | 200             | ✅ Under 400         |
| lab-order-utils.ts                | 100             | ✅ Under 400         |
| **Total**                         | **1,480**       | ✅ vs 1,257 original |
| **Average per file**              | **211**         | ✅ Well under 400    |
| **Max file size**                 | **300**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 400 lines ✅

---

## Risk Mitigation

### High-Risk Areas:

1. **Queue Token Generation** (createOrder, createEmptyOrder)
   - **Risk**: Race conditions, duplicate tokens
   - **Mitigation**: Preserve FOR UPDATE locking exactly, test thoroughly

2. **Transaction Boundaries** (7 methods)
   - **Risk**: Breaking atomicity
   - **Mitigation**: Copy exact transaction code, preserve all steps

3. **Barcode Validation** (collectSamples)
   - **Risk**: Duplicate barcodes across orders
   - **Mitigation**: Preserve exact validation logic, test edge cases

4. **Amount Calculations** (createOrder, updateLabOrderTests)
   - **Risk**: Incorrect GST or total calculations
   - **Mitigation**: Extract to utility, add unit tests, verify rounding

### Medium-Risk Areas:

1. **Chain of Custody** (collectSamples)
   - **Risk**: Missing metadata
   - **Mitigation**: Preserve exact object structure

2. **Status Transitions** (all mark\* methods)
   - **Risk**: Invalid state changes
   - **Mitigation**: Extract validation to utility

### Low-Risk Areas:

1. **Simple Queries** (getLabOrderById, getOrdersByPatient)
   - **Risk**: Minimal
   - **Mitigation**: Standard CRUD operations

---

## Testing Strategy

1. **Unit Tests**: Test utility functions (calculations, validations)
2. **Integration Tests**: Test each service method
3. **Transaction Tests**: Verify atomicity with rollback scenarios
4. **Race Condition Tests**: Test queue token generation under load
5. **Barcode Tests**: Test duplicate detection
6. **Amount Tests**: Verify GST and total calculations

---

## Success Criteria

- [ ] All 7 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] All 9 API routes work unchanged
- [ ] Queue token generation works (no duplicates)
- [ ] Amount calculations correct
- [ ] Barcode validation works
- [ ] All 7 transactions preserved
- [ ] FOR UPDATE locking preserved
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated
- [ ] Deprecated methods removed

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (5 Specialized Services): 4-5 hours
- **Step 4** (Orchestrator): 1 hour
- **Step 5-8** (Cleanup + Verify): 30 minutes

**Total**: ~6-7 hours for complete refactoring

---

## Next Steps

1. ✅ Refactoring plan complete
2. ⏭️ Present for approval (Task 6.4)
3. ⏭️ Begin implementation (Task 7)
