# Unified Appointment Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `unified-appointment-service.ts` (1,201 lines) into 9 focused files
**Strategy**: Facade pattern with specialized services
**Impact**: Zero breaking changes (barrel export alias)
**Timeline**: 9 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── unified-appointment/
│   ├── unified-appointment-orchestrator.service.ts      (~200 lines)
│   ├── unified-appointment-creation.service.ts          (~400 lines)
│   ├── unified-appointment-scheduling.service.ts        (~100 lines)
│   ├── unified-appointment-lifecycle.service.ts         (~150 lines)
│   ├── unified-appointment-query.service.ts             (~120 lines)
│   ├── unified-appointment-checkin.service.ts           (~180 lines)
│   ├── unified-appointment-sync.service.ts              (~80 lines)
│   ├── unified-appointment-payment.service.ts           (~100 lines)
│   └── unified-appointment-utils.ts                     (~100 lines)
└── unified-appointment-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Utility File: unified-appointment-utils.ts (~100 lines)

**File**: `unified-appointment-utils.ts`
**Responsibility**: Shared helper functions

#### Functions:

1. **generateAppointmentNumber** (~15 lines)

   ```typescript
   export async function generateAppointmentNumber(
     db: any,
     tenantId: string,
   ): Promise<string> {
     const now = new Date();
     const year = now.getFullYear();
     const month = String(now.getMonth() + 1).padStart(2, "0");
     const day = String(now.getDate()).padStart(2, "0");
     const timestamp = now.getTime().toString().slice(-6);
     return `APT-${year}${month}${day}-${timestamp}`;
   }
   ```

2. **calculatePaymentAmounts** (~30 lines)

   ```typescript
   export function calculatePaymentAmounts(
     tests: Array<{ price: number }> | undefined,
     payment: { amount: number } | undefined,
     bookingType: string,
   ): {
     totalAmount: number | null;
     advanceAmount: number;
     paidAmount: number;
     balanceAmount: number | null;
     paymentStatus: string;
     paymentTiming: string;
   } {
     const totalAmount = tests
       ? tests.reduce((sum, t) => sum + t.price, 0)
       : null;
     const advanceAmount = payment?.amount || 0;
     const paidAmount = advanceAmount;
     const balanceAmount = totalAmount ? totalAmount - paidAmount : null;

     let paymentStatus = "PENDING";
     if (paidAmount > 0 && paidAmount < (totalAmount || 0)) {
       paymentStatus = "PARTIAL";
     } else if (paidAmount >= (totalAmount || 0) && totalAmount) {
       paymentStatus = "PAID";
     }

     let paymentTiming = "on_service";
     if (bookingType === "walk_in") {
       paymentTiming = "advance";
     } else if (payment && payment.amount > 0) {
       paymentTiming = "advance";
     }

     return {
       totalAmount,
       advanceAmount,
       paidAmount,
       balanceAmount,
       paymentStatus,
       paymentTiming,
     };
   }
   ```

3. **buildAppointmentWhereClause** (~30 lines)

   ```typescript
   export function buildAppointmentWhereClause(
     tenantId: string,
     filters?: {
       date?: Date;
       status?: string | string[];
       patientId?: string;
       bookingType?: string | string[];
     },
   ): any {
     const where: any = { tenantId };

     if (filters?.date) {
       const year = filters.date.getFullYear();
       const month = filters.date.getMonth();
       const day = filters.date.getDate();
       const startOfDay = new Date(year, month, day, 0, 0, 0, 0);
       const endOfDay = new Date(year, month, day + 1, 0, 0, 0, 0);
       where.appointmentDate = { gte: startOfDay, lt: endOfDay };
     }

     if (filters?.status) {
       where.status = Array.isArray(filters.status)
         ? { in: filters.status }
         : filters.status;
     }

     if (filters?.patientId) {
       where.patientId = filters.patientId;
     }

     if (filters?.bookingType) {
       where.bookingType = Array.isArray(filters.bookingType)
         ? { in: filters.bookingType }
         : filters.bookingType;
     }

     return where;
   }
   ```

4. **parseStoredTests** (~25 lines)

   ```typescript
   export function parseStoredTests(chiefComplaint: string | null): any[] {
     if (!chiefComplaint) return [];

     try {
       const parsed = JSON.parse(chiefComplaint);
       return parsed.tests || [];
     } catch (e) {
       console.warn("Could not parse appointment tests:", e);
       return [];
     }
   }
   ```

#### Dependencies:

- None (pure functions, except generateAppointmentNumber which takes db as parameter)

---

### Service 1: UnifiedAppointmentCreationService (~400 lines)

**File**: `unified-appointment-creation.service.ts`
**Responsibility**: Appointment creation and validation

#### Methods (1 total):

1. **createAppointment** (~390 lines)
   - **Complexity**: Very High
   - Validates booking type requirements
   - Calculates payment amounts
   - Generates appointment number
   - Stores tests for scheduled appointments
   - Creates appointment record
   - Reserves capacity
   - Books home collection slot
   - Creates orders for walk-in and home collection
   - **Transaction**: Should be added (currently partial)

#### Critical Logic:

**Test Storage for Scheduled Appointments**:

```typescript
// Store tests in chiefComplaint for scheduled appointments
if (data.bookingType === "scheduled" && data.tests && data.tests.length > 0) {
  // Fetch test/package/imaging names
  // Store as JSON in chiefComplaint
}
```

**Order Creation Logic**:

```typescript
// Create orders based on booking type
// - Walk-in: Create orders immediately
// - Scheduled: Do NOT create orders (created at check-in)
// - Home collection: Create orders immediately
const shouldCreateOrdersNow =
  data.bookingType === "walk_in" || data.bookingType === "home_collection";
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `CapacityService` from `../capacity-service`
- `HomeCollectionService` from `../home-collection/home-collection-orchestrator.service`
- `LabOrderService` from `../lab-order/lab-order-orchestrator.service`
- `ImagingOrderService` from `../imaging-order/imaging-order-orchestrator.service`
- `generateAppointmentNumber`, `calculatePaymentAmounts` from `unified-appointment-utils.ts`

---

### Service 2: UnifiedAppointmentSchedulingService (~100 lines)

**File**: `unified-appointment-scheduling.service.ts`
**Responsibility**: Slot availability queries

#### Methods (2 total):

1. **getAvailableSlotsGeneric** (~30 lines)
   - Gets capacity blocks for service type
   - Transforms to slot format
   - No test constraints

2. **getAvailableSlotsForTest** (~50 lines)
   - Gets test constraints
   - Filters capacity blocks by constraints
   - Returns available slots

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `CapacityService` from `../capacity-service`
- `LabTestService` from `../lab-test-service`
- `ImagingServiceService` from `../imaging-service-service`

---

### Service 3: UnifiedAppointmentLifecycleService (~150 lines)

**File**: `unified-appointment-lifecycle.service.ts`
**Responsibility**: Appointment lifecycle management

#### Methods (3 total):

1. **rescheduleAppointment** (~70 lines)
   - **CRITICAL FIX**: Wrap in transaction (currently missing)
   - Validates new capacity block
   - Releases old capacity
   - Reserves new capacity
   - Updates appointment
   - **Transaction**: YES - MUST ADD to ensure atomicity
   - **Risk**: Without transaction, capacity could be released but reservation fails

2. **cancelAppointment** (~40 lines)
   - **CRITICAL FIX**: Wrap in transaction (currently missing)
   - Releases capacity
   - Updates appointment status
   - **Transaction**: YES - MUST ADD to ensure atomicity
   - **Risk**: Without transaction, capacity could be released but appointment not updated

3. **confirmAppointment** (~15 lines)
   - Simple status update
   - **Transaction**: Not needed (single operation)

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `CapacityService` from `../capacity-service`

#### CRITICAL TRANSACTION IMPLEMENTATION:

**rescheduleAppointment Transaction**:

```typescript
return await db.$transaction(async (tx) => {
  // 1. Get current appointment
  const currentAppointment = await tx.appointment.findUnique({
    where: { id: appointmentId, tenantId },
  });

  if (!currentAppointment) {
    throw new Error("Appointment not found");
  }

  // 2. Validate new capacity block
  const newCapacityBlock = await tx.capacityBlock.findUnique({
    where: { id: newCapacityBlockId, tenantId },
  });

  if (!newCapacityBlock) {
    throw new Error("New capacity block not found");
  }

  if (newCapacityBlock.availableCapacity < currentAppointment.capacityWeight) {
    throw new Error(`Insufficient capacity`);
  }

  // 3. Release old capacity (pass tx to CapacityService)
  if (currentAppointment.capacityBlockId) {
    await CapacityService.releaseCapacity(
      tenantId,
      currentAppointment.capacityBlockId,
      currentAppointment.capacityWeight,
      true,
      tx, // Pass transaction
    );
  }

  // 4. Reserve new capacity (pass tx to CapacityService)
  await CapacityService.reserveCapacity(
    tenantId,
    newCapacityBlockId,
    currentAppointment.capacityWeight,
    tx, // Pass transaction
  );

  // 5. Update appointment
  const appointment = await tx.appointment.update({
    where: { id: appointmentId, tenantId },
    data: {
      capacityBlockId: newCapacityBlockId,
      appointmentDate: newDate,
      appointmentTime: newTime,
      status: "scheduled",
    },
    include: { patient: true },
  });

  return appointment;
});
```

**cancelAppointment Transaction**:

```typescript
return await db.$transaction(async (tx) => {
  // 1. Get appointment
  const appointment = await tx.appointment.findUnique({
    where: { id: appointmentId, tenantId },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  // 2. Release capacity (pass tx to CapacityService)
  if (appointment.capacityBlockId) {
    await CapacityService.releaseCapacity(
      tenantId,
      appointment.capacityBlockId,
      appointment.capacityWeight,
      true,
      tx, // Pass transaction
    );
  }

  // 3. Update appointment status
  const cancelledAppointment = await tx.appointment.update({
    where: { id: appointmentId, tenantId },
    data: {
      status: "cancelled",
      cancelledAt: new Date(),
      cancellationReason: reason,
    },
    include: { patient: true },
  });

  return cancelledAppointment;
});
```

**NOTE**: CapacityService methods must accept optional `tx` parameter to support transactions

---

### Service 4: UnifiedAppointmentQueryService (~120 lines)

**File**: `unified-appointment-query.service.ts`
**Responsibility**: Appointment retrieval and filtering

#### Methods (3 total):

1. **getAppointments** (~60 lines)
   - Builds where clause with filters
   - Returns appointments with patient details

2. **getAppointmentById** (~30 lines)
   - Gets single appointment by ID
   - Includes patient details

3. **findActiveAppointmentByPhone** (~25 lines)
   - Finds active appointment by phone
   - For Voice Agent

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `buildAppointmentWhereClause` from `unified-appointment-utils.ts`

---

### Service 5: UnifiedAppointmentCheckInService (~180 lines)

**File**: `unified-appointment-checkin.service.ts`
**Responsibility**: Check-in workflow

#### Methods (1 total):

1. **checkInAppointment** (~170 lines)
   - **Transaction**: Yes (wraps all operations)
   - Parses tests from chiefComplaint
   - Creates lab order for lab tests
   - Creates imaging order for imaging tests
   - Updates appointment status
   - Returns appointment with orders

#### Critical Logic:

**Test Parsing**:

```typescript
// Parse stored tests from chiefComplaint
let tests: any[] = [];
try {
  const parsed = JSON.parse(appointment.chiefComplaint || "{}");
  tests = parsed.tests || [];
} catch (e) {
  console.warn("Could not parse appointment tests:", e);
}
```

**Order Creation**:

```typescript
// Separate lab and imaging tests
const labTests = tests.filter(
  (t: any) => t.type === "TEST" || t.type === "PACKAGE",
);
const imagingTests = tests.filter((t: any) => t.type === "IMAGING");

// Create lab order if lab tests exist
// Create imaging order if imaging tests exist
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `LabOrderService` from `../lab-order/lab-order-orchestrator.service`
- `ImagingOrderService` from `../imaging-order/imaging-order-orchestrator.service`
- `parseStoredTests` from `unified-appointment-utils.ts`

---

### Service 6: UnifiedAppointmentSyncService (~80 lines)

**File**: `unified-appointment-sync.service.ts`
**Responsibility**: Status synchronization

#### Methods (1 total):

1. **syncAppointmentStatusFromOrder** (~70 lines)
   - Maps order status to appointment status
   - Updates appointment status and completedAt
   - Logs status changes

#### Critical Logic:

**Status Mapping**:

```typescript
// Determine new appointment status based on order status
let newAppointmentStatus: string | null = null;

if (orderStatus === "released") {
  newAppointmentStatus = "completed";
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`

---

### Service 7: UnifiedAppointmentPaymentService (~100 lines)

**File**: `unified-appointment-payment.service.ts`
**Responsibility**: Payment processing

#### Methods (1 total):

1. **processPayment** (~90 lines)
   - **Transaction**: Yes (wraps all operations)
   - Validates appointment and lab order
   - Creates payment via PaymentService
   - Updates lab order and appointment status

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `PaymentService` from `../payment-service`

---

### Service 8: UnifiedAppointmentOrchestratorService (~200 lines)

**File**: `unified-appointment-orchestrator.service.ts`
**Responsibility**: Facade maintaining original API

#### Methods (13 total - all original methods):

**Simple Delegation**:

1. createAppointment → UnifiedAppointmentCreationService
2. getAvailableSlotsGeneric → UnifiedAppointmentSchedulingService
3. getAvailableSlotsForTest → UnifiedAppointmentSchedulingService
4. rescheduleAppointment → UnifiedAppointmentLifecycleService
5. cancelAppointment → UnifiedAppointmentLifecycleService
6. confirmAppointment → UnifiedAppointmentLifecycleService
7. findActiveAppointmentByPhone → UnifiedAppointmentQueryService
8. checkInAppointment → UnifiedAppointmentCheckInService
9. getAppointments → UnifiedAppointmentQueryService
10. getAppointmentById → UnifiedAppointmentQueryService
11. syncAppointmentStatusFromOrder → UnifiedAppointmentSyncService
12. processPayment → UnifiedAppointmentPaymentService

#### Structure:

```typescript
import { UnifiedAppointmentCreationService } from "./unified-appointment-creation.service";
import { UnifiedAppointmentSchedulingService } from "./unified-appointment-scheduling.service";
import { UnifiedAppointmentLifecycleService } from "./unified-appointment-lifecycle.service";
import { UnifiedAppointmentQueryService } from "./unified-appointment-query.service";
import { UnifiedAppointmentCheckInService } from "./unified-appointment-checkin.service";
import { UnifiedAppointmentSyncService } from "./unified-appointment-sync.service";
import { UnifiedAppointmentPaymentService } from "./unified-appointment-payment.service";

/**
 * Orchestrator service for unified appointment operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class UnifiedAppointmentOrchestratorService {
  // All 13 methods as simple facades
  static async createAppointment(...args) {
    return UnifiedAppointmentCreationService.createAppointment(...args);
  }

  // ... etc for all methods
}
```

#### Dependencies:

- All 7 specialized services

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/unified-appointment
```

### Step 2: Create Utility File

- Create `unified-appointment-utils.ts`
- Extract and implement utility functions
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **UnifiedAppointmentQueryService** (no dependencies on other unified appointment services)
2. **UnifiedAppointmentSyncService** (no dependencies on other unified appointment services)
3. **UnifiedAppointmentSchedulingService** (depends on external services only)
4. **UnifiedAppointmentLifecycleService** (depends on CapacityService only)
5. **UnifiedAppointmentCheckInService** (depends on external services only)
6. **UnifiedAppointmentPaymentService** (depends on PaymentService only)
7. **UnifiedAppointmentCreationService** (depends on utils and external services)

### Step 4: Create Orchestrator

- Create `UnifiedAppointmentOrchestratorService`
- Import all specialized services
- Implement all 13 methods as facades

### Step 5: Update Barrel Export

Update `packages/services/src/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { UnifiedAppointmentOrchestratorService as UnifiedAppointmentService } from "./diagnostic/unified-appointment/unified-appointment-orchestrator.service";

// Also export specialized services for direct access
export { UnifiedAppointmentCreationService } from "./diagnostic/unified-appointment/unified-appointment-creation.service";
export { UnifiedAppointmentSchedulingService } from "./diagnostic/unified-appointment/unified-appointment-scheduling.service";
export { UnifiedAppointmentLifecycleService } from "./diagnostic/unified-appointment/unified-appointment-lifecycle.service";
export { UnifiedAppointmentQueryService } from "./diagnostic/unified-appointment/unified-appointment-query.service";
export { UnifiedAppointmentCheckInService } from "./diagnostic/unified-appointment/unified-appointment-checkin.service";
export { UnifiedAppointmentSyncService } from "./diagnostic/unified-appointment/unified-appointment-sync.service";
export { UnifiedAppointmentPaymentService } from "./diagnostic/unified-appointment/unified-appointment-payment.service";
```

### Step 6: Update Internal Import

Update `packages/services/src/diagnostic/imaging-order/imaging-order-verification.service.ts`:

```typescript
// Change from:
const { UnifiedAppointmentService } =
  await import("../unified-appointment-service");

// To:
const { UnifiedAppointmentOrchestratorService: UnifiedAppointmentService } =
  await import("../unified-appointment/unified-appointment-orchestrator.service");
```

### Step 7: Delete Original File

```bash
rm packages/services/src/diagnostic/unified-appointment-service.ts
```

### Step 8: Verify

- Run TypeScript compilation: `npx tsc --noEmit`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                                        | Estimated Lines | Status               |
| ------------------------------------------- | --------------- | -------------------- |
| unified-appointment-creation.service.ts     | 400             | ✅ Under 500         |
| unified-appointment-scheduling.service.ts   | 100             | ✅ Under 400         |
| unified-appointment-lifecycle.service.ts    | 150             | ✅ Under 400         |
| unified-appointment-query.service.ts        | 120             | ✅ Under 400         |
| unified-appointment-checkin.service.ts      | 180             | ✅ Under 400         |
| unified-appointment-sync.service.ts         | 80              | ✅ Under 400         |
| unified-appointment-payment.service.ts      | 100             | ✅ Under 400         |
| unified-appointment-orchestrator.service.ts | 200             | ✅ Under 400         |
| unified-appointment-utils.ts                | 100             | ✅ Under 400         |
| **Total**                                   | **1,430**       | ✅ vs 1,201 original |
| **Average per file**                        | **159**         | ✅ Well under 400    |
| **Max file size**                           | **400**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 500 lines ✅

---

## Risk Mitigation

### CRITICAL - Transaction Fixes:

**MUST FIX - Missing Transactions:**

1. **rescheduleAppointment** - CRITICAL FIX REQUIRED
   - **Current State**: No transaction - operations are separate
   - **Risk**: HIGH - Capacity released but reservation fails, or appointment updated but capacity not reserved
   - **Fix**: Wrap entire method in `db.$transaction()`
   - **Requirements**:
     - Pass `tx` parameter to CapacityService.releaseCapacity()
     - Pass `tx` parameter to CapacityService.reserveCapacity()
     - All database operations must use `tx` instead of `db`
   - **Validation**: Test rollback scenarios to ensure atomicity

2. **cancelAppointment** - CRITICAL FIX REQUIRED
   - **Current State**: No transaction - operations are separate
   - **Risk**: HIGH - Capacity released but appointment not updated
   - **Fix**: Wrap entire method in `db.$transaction()`
   - **Requirements**:
     - Pass `tx` parameter to CapacityService.releaseCapacity()
     - All database operations must use `tx` instead of `db`
   - **Validation**: Test rollback scenarios to ensure atomicity

3. **createAppointment** - COMPLEX FIX (Optional but Recommended)
   - **Current State**: Partial transaction - appointment creation is atomic, but capacity and order creation are separate
   - **Risk**: MEDIUM - Appointment created but capacity reservation fails, or orders fail to create
   - **Challenge**: Calls multiple external services (CapacityService, HomeCollectionService, LabOrderService, ImagingOrderService)
   - **Fix Options**:
     - Option A: Wrap entire operation in transaction (requires all services to accept `tx` parameter)
     - Option B: Keep current behavior but add compensating actions (delete appointment on failure)
     - Option C: Use saga pattern for distributed transaction
   - **Recommendation**: Option B (current behavior with better error handling)

**CapacityService Modification Required:**

To support transactions in rescheduleAppointment and cancelAppointment, CapacityService must be updated:

```typescript
// CapacityService methods must accept optional tx parameter
static async reserveCapacity(
  tenantId: string,
  capacityBlockId: string,
  weight: number,
  tx?: any, // Optional transaction parameter
) {
  const db = tx || (await getDiagnosticTenantContext(tenantId)).db;
  // Use db for all operations
}

static async releaseCapacity(
  tenantId: string,
  capacityBlockId: string,
  weight: number,
  wasScheduled: boolean,
  tx?: any, // Optional transaction parameter
) {
  const db = tx || (await getDiagnosticTenantContext(tenantId)).db;
  // Use db for all operations
}
```

### High-Risk Areas:

1. **createAppointment Complexity** (400 lines)
   - **Risk**: Most complex method, handles multiple workflows
   - **Mitigation**: Preserve exact logic, add comprehensive tests

2. **Transaction Boundaries** (3 methods need transactions)
   - **Risk**: Breaking atomicity
   - **Mitigation**: Add transactions to rescheduleAppointment and cancelAppointment

3. **Order Creation Orchestration** (createAppointment, checkInAppointment)
   - **Risk**: Breaking order creation logic
   - **Mitigation**: Preserve exact order creation flow

4. **Test Storage and Parsing** (createAppointment, checkInAppointment)
   - **Risk**: Breaking test storage/retrieval
   - **Mitigation**: Extract to utility, preserve exact format

### Medium-Risk Areas:

1. **Capacity Management** (createAppointment, rescheduleAppointment, cancelAppointment)
   - **Risk**: Breaking capacity reservation/release
   - **Mitigation**: Preserve exact CapacityService calls

2. **Payment Calculation** (createAppointment)
   - **Risk**: Breaking payment logic
   - **Mitigation**: Extract to utility, preserve exact calculation

3. **Status Synchronization** (syncAppointmentStatusFromOrder)
   - **Risk**: Breaking cross-service status updates
   - **Mitigation**: Preserve exact status mapping

### Low-Risk Areas:

1. **Simple Queries** (getAppointmentById, findActiveAppointmentByPhone)
   - **Risk**: Minimal
   - **Mitigation**: Standard CRUD operations

---

## Testing Strategy

1. **Unit Tests**: Test utility functions and simple methods
2. **Integration Tests**: Test each service method with database
3. **Transaction Tests**: Verify atomicity with rollback scenarios
4. **Workflow Tests**: Test complete workflows (create → check-in → payment)
5. **Capacity Tests**: Verify capacity reservation and release
6. **Order Creation Tests**: Verify lab and imaging order creation
7. **Status Sync Tests**: Verify appointment status synchronization

---

## Success Criteria

- [ ] All 9 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] All API routes work unchanged
- [ ] **CRITICAL: rescheduleAppointment wrapped in transaction**
- [ ] **CRITICAL: cancelAppointment wrapped in transaction**
- [ ] **CRITICAL: CapacityService methods accept optional tx parameter**
- [ ] **CRITICAL: Transaction rollback tests pass for reschedule and cancel**
- [ ] Capacity management works correctly
- [ ] Order creation works for all booking types
- [ ] Check-in workflow works
- [ ] Payment processing works
- [ ] Status synchronization works
- [ ] All 2 existing transactions preserved (checkIn, processPayment)
- [ ] 2 new transactions added (reschedule, cancel)
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated
- [ ] Internal service imports updated

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (7 Specialized Services): 6-8 hours
- **Step 4** (Orchestrator): 1 hour
- **Step 5-8** (Cleanup + Verify): 30 minutes

**Total**: ~8-10 hours for complete refactoring

---

## Next Steps

1. ✅ Analysis complete
2. ✅ Dependencies documented
3. ✅ Refactoring plan complete
4. ⏭️ Present for approval (Task 12.1)
5. ⏭️ Begin implementation (Task 13)
