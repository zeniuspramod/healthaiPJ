# Imaging Order Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `imaging-order-service.ts` (1,238 lines) into 8 focused files
**Strategy**: Facade pattern with specialized services
**Impact**: Zero breaking changes (barrel export alias)
**Timeline**: 8 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── imaging-order/
│   ├── imaging-order-orchestrator.service.ts      (~250 lines)
│   ├── imaging-order-creation.service.ts          (~220 lines)
│   ├── imaging-order-query.service.ts             (~280 lines)
│   ├── imaging-order-status.service.ts            (~100 lines)
│   ├── imaging-order-report.service.ts            (~180 lines)
│   ├── imaging-order-verification.service.ts      (~280 lines)
│   ├── imaging-order-modification.service.ts      (~150 lines)
│   └── imaging-order-utils.ts                     (~80 lines)
└── imaging-order-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Utility File: imaging-order-utils.ts (~80 lines)

**File**: `imaging-order-utils.ts`
**Responsibility**: Shared helper functions

#### Functions:

1. **generateOrderNumber** (~10 lines)

   ```typescript
   export function generateOrderNumber(): string {
     return `IMG-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
   }
   ```

2. **calculateTotalAmount** (~10 lines)

   ```typescript
   export function calculateTotalAmount(
     items: Array<{ price: number }>,
   ): number {
     return items.reduce((sum, item) => sum + item.price, 0);
   }
   ```

3. **getUserDisplayName** (~30 lines)

   ```typescript
   export async function getUserDisplayName(
     db: any,
     userId: string | null,
   ): Promise<string> {
     if (!userId) return "Unknown";

     try {
       const user = await db.user.findUnique({
         where: { id: userId },
         select: {
           firstName: true,
           lastName: true,
         },
       });
       if (user) {
         return `${user.firstName} ${user.lastName}`.trim();
       }
     } catch (error) {
       console.error("Error fetching user:", error);
     }

     return "Unknown";
   }
   ```

4. **buildOrderWhereClause** (~30 lines)

   ```typescript
   export function buildOrderWhereClause(
     tenantId: string,
     options?: {
       status?: string | string[];
       patientId?: string;
       dateFrom?: Date;
       dateTo?: Date;
       search?: string;
     },
   ): any {
     const where: any = { tenantId };

     if (options?.status) {
       if (Array.isArray(options.status)) {
         where.status = { in: options.status };
       } else {
         where.status = options.status;
       }
     }

     if (options?.patientId) {
       where.patientId = options.patientId;
     }

     if (options?.dateFrom || options?.dateTo) {
       where.createdAt = {};
       if (options.dateFrom) {
         where.createdAt.gte = options.dateFrom;
       }
       if (options.dateTo) {
         where.createdAt.lte = options.dateTo;
       }
     }

     if (options?.search) {
       where.OR = [
         { orderNumber: { contains: options.search, mode: "insensitive" } },
         {
           patient: {
             firstName: { contains: options.search, mode: "insensitive" },
           },
         },
         {
           patient: {
             lastName: { contains: options.search, mode: "insensitive" },
           },
         },
         {
           patient: { mrn: { contains: options.search, mode: "insensitive" } },
         },
       ];
     }

     return where;
   }
   ```

#### Dependencies:

- None (pure functions, except getUserDisplayName which takes db as parameter)

---

### Service 1: ImagingOrderCreationService (~220 lines)

**File**: `imaging-order-creation.service.ts`
**Responsibility**: Order creation and initialization

#### Methods (2 total):

1. **createOrder** (~180 lines)
   - **TRANSACTION**: Order creation + items + commission ledger (with advisory lock)
   - Generates order number
   - Generates queue token with advisory lock
   - Calculates total amount
   - Creates order with items
   - Auto-creates commission ledger
   - Returns created order

2. **createImagingOrder** (~30 lines)
   - Alias for createOrder
   - Maintains naming consistency

#### Critical Logic:

**Advisory Lock Usage** (MUST preserve exactly):

```typescript
// Acquire advisory lock to prevent race conditions on token generation
const lockId = getTokenLockId(tenantId, "imaging");
await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;

// Generate queue token with proper locking
const now = new Date();
const localDateString = now.toLocaleDateString("en-CA");
const today = new Date(localDateString + "T00:00:00.000Z");
const queueDate = today;

// Query for the last order created today (now protected by advisory lock)
const lastOrder = await tx.$queryRaw<Array<{ queueToken: string }>>`
  SELECT "queueToken"
  FROM "imaging_orders"
  WHERE "tenantId" = ${tenantId}
    AND DATE("queueDate") = DATE(${today})
    AND "queueToken" IS NOT NULL
    AND "queueToken" LIKE 'I%'
  ORDER BY "queueToken" DESC
  LIMIT 1
  FOR UPDATE
`;

let nextNumber = 1;
if (lastOrder.length > 0 && lastOrder[0].queueToken) {
  const match = lastOrder[0].queueToken.match(/I(\d+)/);
  if (match) {
    nextNumber = parseInt(match[1]) + 1;
  }
}

const queueToken = `I${nextNumber.toString().padStart(3, "0")}`;
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `getTokenLockId` from `../token-lock-helper`
- `generateOrderNumber`, `calculateTotalAmount` from `imaging-order-utils.ts`

---

### Service 2: ImagingOrderQueryService (~280 lines)

**File**: `imaging-order-query.service.ts`
**Responsibility**: Order retrieval and filtering

#### Methods (7 total):

1. **getImagingOrders** (~110 lines)
   - Lists orders with filtering and pagination
   - Supports status, patient, date range, search filters
   - Returns paginated results with metadata

2. **getImagingOrderById** (~20 lines)
   - Gets single order by ID
   - Includes items, patient, referring provider

3. **getOrdersByPatient** (~15 lines)
   - Gets all orders for a patient
   - Includes items

4. **getOrdersByStatus** (~15 lines)
   - Gets orders by status
   - Includes items and patient

5. **getActiveQueue** (~30 lines)
   - Gets scheduled and in-progress orders
   - Orders by priority then FIFO

6. **getOrderWithDetails** (~20 lines)
   - Gets order with full details
   - Includes service information

7. **getOrderById** (~5 lines)
   - DEPRECATED - Alias for getImagingOrderById
   - Will be kept for backward compatibility

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `buildOrderWhereClause` from `imaging-order-utils.ts`

---

### Service 3: ImagingOrderStatusService (~100 lines)

**File**: `imaging-order-status.service.ts`
**Responsibility**: Order status management

#### Methods (4 total):

1. **updateOrderStatus** (~20 lines)
   - Generic status update
   - Validates tenant ownership

2. **markImagingStarted** (~15 lines)
   - Sets status to "in_progress"
   - Records imagingStartedAt timestamp

3. **markImagingCompleted** (~15 lines)
   - Records imagingCompletedAt timestamp

4. **markReportStarted** (~15 lines)
   - Records reportStartedAt timestamp

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`

---

### Service 4: ImagingOrderReportService (~180 lines)

**File**: `imaging-order-report.service.ts`
**Responsibility**: Report management

#### Methods (2 total):

1. **uploadReport** (~25 lines)
   - Uploads imaging report
   - Sets findings, impression, images
   - Sets status to "completed"

2. **updateImagingOrder** (~75 lines)
   - Updates order status and report data
   - Automatically sets workflow timestamps
   - Handles status transitions
   - Complex logic for timestamp management

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`

---

### Service 5: ImagingOrderVerificationService (~280 lines)

**File**: `imaging-order-verification.service.ts`
**Responsibility**: Verification workflow management

#### Methods (5 total):

1. **getVerificationQueue** (~70 lines)
   - Gets orders awaiting verification/release
   - Includes submitter information
   - Orders by priority then oldest first
   - Uses getUserDisplayName utility

2. **verifyReport** (~40 lines)
   - Changes status from "draft" to "verified"
   - Validates report completeness

3. **rejectReport** (~80 lines)
   - **TRANSACTION**: History creation + order status update
   - Reverts status to "completed"
   - Clears report data
   - Creates history record

4. **releaseReport** (~90 lines)
   - **TRANSACTION**: Status + commission + appointment sync
   - Changes status from "verified" to "released"
   - Updates commission ledger
   - Syncs appointment status

5. **getOrderHistory** (~60 lines)
   - Gets order history records
   - Transforms user IDs to names
   - Uses getUserDisplayName utility

#### Critical Logic:

**Appointment Sync** (MUST preserve exactly):

```typescript
// Sync appointment status if this order is linked to an appointment
const appointment = await tx.appointment.findFirst({
  where: {
    tenantId,
    serviceId: orderId,
    serviceType: "imaging",
  },
  select: {
    id: true,
  },
});

if (appointment) {
  const { UnifiedAppointmentService } =
    await import("../unified-appointment-service");
  await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
    tenantId,
    appointment.id,
    "released",
    "imaging",
  );
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `getUserDisplayName` from `imaging-order-utils.ts`

---

### Service 6: ImagingOrderModificationService (~150 lines)

**File**: `imaging-order-modification.service.ts`
**Responsibility**: Order updates and deletion

#### Methods (2 total):

1. **cancelImagingOrder** (~70 lines)
   - **TRANSACTION**: Order status + payment updates
   - Validates cancellable status
   - Updates payment records to "REFUNDED"

2. **deleteImagingOrder** (~80 lines)
   - **TRANSACTION**: Order + items + history + payment deletion
   - Validates deletable status (scheduled only)
   - Deletes in correct order (foreign keys)

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`

---

### Service 7: ImagingOrderOrchestratorService (~250 lines)

**File**: `imaging-order-orchestrator.service.ts`
**Responsibility**: Facade maintaining original API

#### Methods (26 total - all original methods):

**Simple Delegation**:

1. createOrder → ImagingOrderCreationService
2. createImagingOrder → ImagingOrderCreationService
3. getImagingOrders → ImagingOrderQueryService
4. getImagingOrderById → ImagingOrderQueryService
5. getOrdersByPatient → ImagingOrderQueryService
6. getOrdersByStatus → ImagingOrderQueryService
7. getActiveQueue → ImagingOrderQueryService
8. getOrderWithDetails → ImagingOrderQueryService
9. getOrderById → ImagingOrderQueryService (deprecated)
10. updateOrderStatus → ImagingOrderStatusService
11. markImagingStarted → ImagingOrderStatusService
12. markImagingCompleted → ImagingOrderStatusService
13. markReportStarted → ImagingOrderStatusService
14. uploadReport → ImagingOrderReportService
15. updateImagingOrder → ImagingOrderReportService
16. getVerificationQueue → ImagingOrderVerificationService
17. verifyReport → ImagingOrderVerificationService
18. rejectReport → ImagingOrderVerificationService
19. releaseReport → ImagingOrderVerificationService
20. getOrderHistory → ImagingOrderVerificationService
21. cancelImagingOrder → ImagingOrderModificationService
22. deleteImagingOrder → ImagingOrderModificationService

#### Structure:

```typescript
import { ImagingOrderCreationService } from "./imaging-order-creation.service";
import { ImagingOrderQueryService } from "./imaging-order-query.service";
import { ImagingOrderStatusService } from "./imaging-order-status.service";
import { ImagingOrderReportService } from "./imaging-order-report.service";
import { ImagingOrderVerificationService } from "./imaging-order-verification.service";
import { ImagingOrderModificationService } from "./imaging-order-modification.service";

/**
 * Orchestrator service for imaging order operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class ImagingOrderOrchestratorService {
  // All 26 methods as simple facades
  static async createOrder(...args) {
    return ImagingOrderCreationService.createOrder(...args);
  }

  // ... etc for all methods
}
```

#### Dependencies:

- All 6 specialized services

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/imaging-order
```

### Step 2: Create Utility File

- Create `imaging-order-utils.ts`
- Extract and implement utility functions
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **ImagingOrderCreationService** (depends on utils and token-lock-helper)
2. **ImagingOrderQueryService** (depends on utils only)
3. **ImagingOrderStatusService** (no dependencies on other imaging order services)
4. **ImagingOrderReportService** (no dependencies on other imaging order services)
5. **ImagingOrderVerificationService** (depends on utils only)
6. **ImagingOrderModificationService** (no dependencies on other imaging order services)

### Step 4: Create Orchestrator

- Create `ImagingOrderOrchestratorService`
- Import all specialized services
- Implement all 26 methods as facades

### Step 5: Update Barrel Export

Update `packages/services/src/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { ImagingOrderOrchestratorService as ImagingOrderService } from "./diagnostic/imaging-order/imaging-order-orchestrator.service";

// Also export specialized services for direct access
export { ImagingOrderCreationService } from "./diagnostic/imaging-order/imaging-order-creation.service";
export { ImagingOrderQueryService } from "./diagnostic/imaging-order/imaging-order-query.service";
export { ImagingOrderStatusService } from "./diagnostic/imaging-order/imaging-order-status.service";
export { ImagingOrderReportService } from "./diagnostic/imaging-order/imaging-order-report.service";
export { ImagingOrderVerificationService } from "./diagnostic/imaging-order/imaging-order-verification.service";
export { ImagingOrderModificationService } from "./diagnostic/imaging-order/imaging-order-modification.service";
```

### Step 6: Update Internal Import

Update `packages/services/src/diagnostic/unified-appointment-service.ts`:

```typescript
// Change from:
const { ImagingOrderService } = await import("./imaging-order-service");

// To:
const { ImagingOrderOrchestratorService: ImagingOrderService } =
  await import("./imaging-order/imaging-order-orchestrator.service");
```

### Step 7: Delete Original File

```bash
rm packages/services/src/diagnostic/imaging-order-service.ts
```

### Step 8: Verify

- Run TypeScript compilation: `npx tsc --noEmit`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                                  | Estimated Lines | Status               |
| ------------------------------------- | --------------- | -------------------- |
| imaging-order-creation.service.ts     | 220             | ✅ Under 400         |
| imaging-order-query.service.ts        | 280             | ✅ Under 400         |
| imaging-order-status.service.ts       | 100             | ✅ Under 400         |
| imaging-order-report.service.ts       | 180             | ✅ Under 400         |
| imaging-order-verification.service.ts | 280             | ✅ Under 400         |
| imaging-order-modification.service.ts | 150             | ✅ Under 400         |
| imaging-order-orchestrator.service.ts | 250             | ✅ Under 400         |
| imaging-order-utils.ts                | 80              | ✅ Under 400         |
| **Total**                             | **1,540**       | ✅ vs 1,238 original |
| **Average per file**                  | **193**         | ✅ Well under 400    |
| **Max file size**                     | **280**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 400 lines ✅

---

## Risk Mitigation

### High-Risk Areas:

1. **Advisory Lock Usage** (createOrder)
   - **Risk**: Breaking race condition prevention
   - **Mitigation**: Preserve exact advisory lock logic, test thoroughly

2. **Transaction Boundaries** (4 methods)
   - **Risk**: Breaking atomicity
   - **Mitigation**: Copy exact transaction code, preserve all steps

3. **Commission Ledger** (createOrder, releaseReport)
   - **Risk**: Breaking commission tracking
   - **Mitigation**: Preserve exact commission logic

4. **Appointment Sync** (releaseReport)
   - **Risk**: Breaking appointment status sync
   - **Mitigation**: Preserve exact sync logic with dynamic import

### Medium-Risk Areas:

1. **Verification Workflow** (5 methods)
   - **Risk**: Breaking draft → verified → released flow
   - **Mitigation**: Preserve exact status transitions

2. **History Tracking** (rejectReport, getOrderHistory)
   - **Risk**: Missing audit trail
   - **Mitigation**: Preserve exact history creation

3. **User Name Lookups** (getVerificationQueue, getOrderHistory)
   - **Risk**: Breaking display logic
   - **Mitigation**: Extract to utility, preserve pattern

### Low-Risk Areas:

1. **Simple Queries** (getImagingOrderById, getOrdersByPatient)
   - **Risk**: Minimal
   - **Mitigation**: Standard CRUD operations

---

## Testing Strategy

1. **Unit Tests**: Test utility functions (number generation, user lookups)
2. **Integration Tests**: Test each service method
3. **Transaction Tests**: Verify atomicity with rollback scenarios
4. **Advisory Lock Tests**: Test queue token generation under load
5. **Verification Workflow Tests**: Test draft → verified → released flow
6. **Commission Tests**: Verify commission ledger creation and updates
7. **Appointment Sync Tests**: Verify appointment status sync

---

## Success Criteria

- [ ] All 8 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] All 10 API routes work unchanged
- [ ] Queue token generation works (no duplicates)
- [ ] Commission ledger creation works
- [ ] Appointment sync works
- [ ] Verification workflow works
- [ ] All 4 transactions preserved
- [ ] Advisory lock preserved
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated
- [ ] Deprecated method preserved for compatibility

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (6 Specialized Services): 5-6 hours
- **Step 4** (Orchestrator): 1 hour
- **Step 5-8** (Cleanup + Verify): 30 minutes

**Total**: ~7-8 hours for complete refactoring

---

## Next Steps

1. ✅ Refactoring plan complete
2. ⏭️ Present for approval (Task 9.4)
3. ⏭️ Begin implementation (Task 10)
