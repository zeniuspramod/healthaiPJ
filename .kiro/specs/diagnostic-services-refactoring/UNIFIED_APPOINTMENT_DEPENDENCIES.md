# Unified Appointment Service - Dependency Analysis

## Files Affected by Refactoring

### 1. Source File

- **Path**: `packages/services/src/diagnostic/unified-appointment-service.ts`
- **Lines**: 1,201
- **Status**: Will be deleted after refactoring

### 2. Barrel Export

- **Path**: `packages/services/src/index.ts`
- **Current Export**: `export { UnifiedAppointmentService } from "./diagnostic/unified-appointment-service";`
- **Action**: Update to export orchestrator with alias

### 3. API Routes Using This Service

#### apps/diagnostic-center/app/api/queue/register/route.ts

- **Import**: `const { UnifiedAppointmentService } = await import("@healthai/services");`
- **Usage**: `UnifiedAppointmentService.getAppointmentById(tenantId, appointmentId)`
- **Impact**: Zero (facade pattern maintains API)

### 4. Internal Service Dependencies

#### Services This Service Imports:

1. **CapacityService** - `./capacity-service`
   - Used in: createAppointment, getAvailableSlotsGeneric, getAvailableSlotsForTest, rescheduleAppointment, cancelAppointment
   - Methods: reserveCapacity, releaseCapacity, getAvailableCapacity

2. **HomeCollectionService** - `./home-collection/home-collection-orchestrator.service`
   - Used in: createAppointment
   - Methods: bookSlot

3. **LabOrderService** - `./lab-order/lab-order-orchestrator.service`
   - Used in: createAppointment, checkInAppointment
   - Methods: createOrder, createEmptyOrder

4. **ImagingOrderService** - `./imaging-order/imaging-order-orchestrator.service`
   - Used in: createAppointment, checkInAppointment
   - Methods: createOrder

5. **PaymentService** - `./payment-service`
   - Used in: processPayment
   - Methods: createPayment

6. **LabTestService** - `./lab-test-service`
   - Used in: getAvailableSlotsForTest
   - Methods: getSchedulingConstraints

7. **ImagingServiceService** - `./imaging-service-service`
   - Used in: getAvailableSlotsForTest
   - Methods: getSchedulingConstraints

#### Services That Import This Service:

1. **ImagingOrderVerificationService** - `./imaging-order/imaging-order-verification.service`
   - Dynamic import in releaseReport method
   - Method: syncAppointmentStatusFromOrder

2. **LabOrderStatusService** - `./lab-order/lab-order-status.service` (potential)
   - May use syncAppointmentStatusFromOrder in future

## Database Operations

### Tables Accessed:

1. **appointment** (Primary)
   - create (createAppointment)
   - findUnique (rescheduleAppointment, cancelAppointment, confirmAppointment, getAppointmentById, checkInAppointment, processPayment, syncAppointmentStatusFromOrder)
   - findFirst (findActiveAppointmentByPhone)
   - findMany (getAppointments)
   - update (rescheduleAppointment, cancelAppointment, confirmAppointment, checkInAppointment, processPayment, syncAppointmentStatusFromOrder)
   - delete (createAppointment - rollback on error)

2. **capacityBlock** (via CapacityService)
   - findUnique (rescheduleAppointment)
   - update (via CapacityService methods)

3. **labTest** (Read-only)
   - findMany (createAppointment, checkInAppointment)

4. **testPackage** (Read-only)
   - findMany (createAppointment, checkInAppointment)

5. **imagingService** (Read-only)
   - findMany (createAppointment, checkInAppointment)

6. **labOrder** (via LabOrderService)
   - create (via LabOrderService)
   - findUnique (processPayment)
   - update (processPayment)

7. **imagingOrder** (via ImagingOrderService)
   - create (via ImagingOrderService)
   - findUnique (checkInAppointment)

8. **patient** (Read-only, via includes)
   - Included in most queries

## Transaction Analysis

### Existing Transactions:

1. **checkInAppointment** - Full transaction

   ```typescript
   return await db.$transaction(async (tx) => {
     // All operations within transaction
   });
   ```

   - **Operations**:
     - appointment.findUnique
     - labTest.findMany (conditional)
     - testPackage.findMany (conditional)
     - imagingService.findMany (conditional)
     - LabOrderService.createOrder (conditional)
     - LabOrderService.createEmptyOrder (conditional)
     - ImagingOrderService.createOrder (conditional)
     - appointment.update
     - labOrder.findUnique (conditional)
     - imagingOrder.findUnique (conditional)

2. **processPayment** - Full transaction

   ```typescript
   return await db.$transaction(async (tx) => {
     // All operations within transaction
   });
   ```

   - **Operations**:
     - appointment.findUnique
     - labOrder.findUnique
     - PaymentService.createPayment
     - labOrder.update
     - appointment.update

### Missing Transactions (CRITICAL):

1. **rescheduleAppointment** - Should be transactional
   - **Current**: Separate operations
   - **Risk**: Capacity released but reservation fails, or appointment updated but capacity not reserved
   - **Should Wrap**:
     - appointment.findUnique
     - capacityBlock.findUnique
     - CapacityService.releaseCapacity
     - CapacityService.reserveCapacity
     - appointment.update

2. **createAppointment** - Partially transactional
   - **Current**: Appointment creation is atomic, but capacity and order creation are separate
   - **Risk**: Appointment created but capacity reservation fails, or orders fail to create
   - **Challenge**: Calls external services (CapacityService, HomeCollectionService, LabOrderService, ImagingOrderService)
   - **Recommendation**: Wrap entire operation in transaction, pass tx to service calls

3. **cancelAppointment** - Should be transactional
   - **Current**: Separate operations
   - **Risk**: Capacity released but appointment not updated
   - **Should Wrap**:
     - appointment.findUnique
     - CapacityService.releaseCapacity
     - appointment.update

## Import Patterns

### Current Imports:

```typescript
import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityService } from "./capacity-service";
import { HomeCollectionOrchestratorService as HomeCollectionService } from "./home-collection/home-collection-orchestrator.service";
```

### Dynamic Imports:

```typescript
const { LabOrderOrchestratorService: LabOrderService } =
  await import("./lab-order/lab-order-orchestrator.service");
const { ImagingOrderOrchestratorService: ImagingOrderService } =
  await import("./imaging-order/imaging-order-orchestrator.service");
const { PaymentService } = await import("./payment-service");
const { LabTestService } = await import("./lab-test-service");
const { ImagingServiceService } = await import("./imaging-service-service");
```

### After Refactoring:

- Orchestrator will import all specialized services
- Specialized services will import only what they need
- Dynamic imports preserved to avoid circular dependencies

## API Surface

### Public Methods (13 total):

1. createAppointment(tenantId, data)
2. getAvailableSlotsGeneric(tenantId, serviceType, date, doctorId?)
3. getAvailableSlotsForTest(tenantId, testId, testType, date)
4. rescheduleAppointment(tenantId, appointmentId, newCapacityBlockId, newDate, newTime)
5. cancelAppointment(tenantId, appointmentId, reason)
6. confirmAppointment(tenantId, appointmentId)
7. findActiveAppointmentByPhone(tenantId, phone)
8. checkInAppointment(tenantId, appointmentId)
9. getAppointments(tenantId, filters?)
10. getAppointmentById(tenantId, appointmentId)
11. syncAppointmentStatusFromOrder(tenantId, appointmentId, orderStatus, orderType)
12. processPayment(tenantId, appointmentId, paymentData, collectedBy)
13. generateAppointmentNumber(db, tenantId) - PRIVATE

### Private Methods (1 total):

- generateAppointmentNumber - Can be extracted to utils

## Breaking Change Risk Assessment

### Zero Breaking Changes Expected:

- Facade pattern maintains all method signatures
- All public methods preserved in orchestrator
- Barrel export uses alias (UnifiedAppointmentService)
- API routes continue to work unchanged

### Internal Changes Only:

- Method implementations moved to specialized services
- Orchestrator delegates to specialized services
- No changes to method signatures or return types
- No changes to error handling behavior

## Refactoring Impact Summary

### Files to Create: 9

1. unified-appointment-utils.ts
2. unified-appointment-creation.service.ts
3. unified-appointment-scheduling.service.ts
4. unified-appointment-lifecycle.service.ts
5. unified-appointment-query.service.ts
6. unified-appointment-checkin.service.ts
7. unified-appointment-sync.service.ts
8. unified-appointment-payment.service.ts
9. unified-appointment-orchestrator.service.ts

### Files to Modify: 2

1. packages/services/src/index.ts (barrel export)
2. packages/services/src/diagnostic/imaging-order/imaging-order-verification.service.ts (import path)

### Files to Delete: 1

1. packages/services/src/diagnostic/unified-appointment-service.ts

### API Routes Affected: 1

1. apps/diagnostic-center/app/api/queue/register/route.ts (zero breaking changes)

### Services Affected: 2

1. ImagingOrderVerificationService (import path update)
2. LabOrderStatusService (potential future usage)

## Testing Requirements

### Unit Tests Needed:

- Each specialized service method
- Utility functions
- Orchestrator delegation

### Integration Tests Needed:

- createAppointment workflow (with capacity and order creation)
- checkInAppointment workflow (with order creation)
- rescheduleAppointment workflow (with capacity management)
- processPayment workflow (with payment service)
- syncAppointmentStatusFromOrder workflow

### Transaction Tests Needed:

- checkInAppointment rollback scenarios
- processPayment rollback scenarios
- rescheduleAppointment atomicity (after adding transaction)
- createAppointment atomicity (after adding transaction)

## Recommendations

1. **Add Transactions**:
   - Wrap rescheduleAppointment in transaction
   - Wrap cancelAppointment in transaction
   - Consider wrapping createAppointment in transaction (complex due to external service calls)

2. **Extract Utilities**:
   - generateAppointmentNumber
   - buildAppointmentWhereClause
   - calculatePaymentAmounts
   - parseStoredTests

3. **Improve Error Handling**:
   - Use specific error types
   - Add error codes for API responses

4. **Add Logging**:
   - Replace console.log with proper logging service
   - Add structured logging for audit trail

5. **Refactor createAppointment**:
   - Extract payment calculation to utility
   - Extract test storage logic to utility
   - Extract order creation orchestration to separate method
   - Consider breaking into smaller methods

## Next Steps

1. Create detailed refactoring plan with method distribution
2. Define transaction boundaries for each service
3. Extract shared utilities
4. Implement specialized services in order
5. Create orchestrator facade
6. Update imports and barrel exports
7. Update internal service imports
8. Delete original file
9. Verify TypeScript compilation
10. Run integration tests
