# Home Collection Service - Dependency Analysis

## Import Analysis

### Total Imports Found: 15 files

### API Routes (13 files)

All API routes are in `apps/diagnostic-center/app/api/home-collection/`

| File                           | Methods Used                                                              | Impact |
| ------------------------------ | ------------------------------------------------------------------------- | ------ |
| `appointments/route.ts`        | getAppointments                                                           | Medium |
| `assign-phlebotomist/route.ts` | assignPhlebotomist, getUserForNotification, getAppointmentForNotification | High   |
| `check-availability/route.ts`  | checkAvailability, getAvailableSlots                                      | Medium |
| `metrics/route.ts`             | getMetrics                                                                | Low    |
| `metrics/export/route.ts`      | getMetrics                                                                | Low    |
| `routes/route.ts`              | createRoute                                                               | Medium |
| `samples/pending/route.ts`     | getPendingSamples                                                         | Low    |
| `samples/receive/route.ts`     | receiveSample                                                             | Medium |
| `samples/submit/route.ts`      | submitSamples                                                             | Medium |
| `samples/submitted/route.ts`   | getSubmittedSamples                                                       | Low    |
| `slots/route.ts`               | findSlots                                                                 | Medium |
| `slots/[id]/route.ts`          | findSlotById, updateSlot                                                  | Medium |
| `slots/bulk/route.ts`          | createSlots                                                               | Medium |
| `status/route.ts`              | updateCollectionStatus                                                    | High   |

### Test Files (2 files)

| File                                                                   | Purpose                    | Impact             |
| ---------------------------------------------------------------------- | -------------------------- | ------------------ |
| `packages/services/__tests__/home-collection-service.test.ts`          | Unit tests for all methods | High - Must update |
| `packages/services/__tests__/home-collection-service-enhanced.test.ts` | Enhanced filtering tests   | High - Must update |

## API Route Details

### High Impact Routes (Complex Logic)

#### 1. `/api/home-collection/assign-phlebotomist` (POST)

**Methods Used**:

- `assignPhlebotomist(tenantId, appointmentIds, phlebotomistId)`
- `getUserForNotification(tenantId, phlebotomistId)`
- `getAppointmentForNotification(tenantId, appointmentIds)`

**Complexity**: High - Coordinates assignment + notifications
**Transaction**: Yes - Updates slots + lab orders atomically
**Impact**: Must preserve exact behavior for notification flow

#### 2. `/api/home-collection/status` (PUT)

**Methods Used**:

- `updateCollectionStatus(tenantId, appointmentId, status, metadata)`

**Complexity**: High - Complex state transitions
**Transaction**: Yes - Updates appointments + lab orders + slots
**Impact**: Critical - State machine must work identically

### Medium Impact Routes (Standard CRUD)

#### 3. `/api/home-collection/appointments` (GET)

**Methods Used**:

- `getAppointments(tenantId, filters)`

**Complexity**: Medium - Complex filtering logic
**Impact**: Must preserve exact query behavior

#### 4. `/api/home-collection/routes` (POST)

**Methods Used**:

- `createRoute(tenantId, appointmentIds, phlebotomistId)`

**Complexity**: Medium - Route validation + creation
**Transaction**: Yes - Updates slots + lab orders
**Impact**: Must preserve validation logic

#### 5. `/api/home-collection/samples/submit` (POST)

**Methods Used**:

- `submitSamples(tenantId, labOrderIds)`

**Complexity**: Medium - Sample submission workflow
**Transaction**: Yes - Updates lab orders + audit
**Impact**: Must preserve submission logic

#### 6. `/api/home-collection/samples/receive` (POST)

**Methods Used**:

- `receiveSample(tenantId, barcodeNumber)`

**Complexity**: Medium - Sample receipt workflow
**Transaction**: Yes - Updates lab order + audit
**Impact**: Must preserve receipt logic

#### 7. `/api/home-collection/check-availability` (GET)

**Methods Used**:

- `checkAvailability(tenantId, pincode, date)`
- `getAvailableSlots(tenantId, pincode, date)`

**Complexity**: Medium - Availability check + slot retrieval
**Impact**: Must preserve availability logic

#### 8. `/api/home-collection/slots` (GET)

**Methods Used**:

- `findSlots(tenantId, filters)`

**Complexity**: Medium - Advanced filtering
**Impact**: Must preserve filter logic

#### 9. `/api/home-collection/slots/[id]` (PUT)

**Methods Used**:

- `findSlotById(tenantId, id)`
- `updateSlot(tenantId, id, data)`

**Complexity**: Medium - Slot update with validation
**Impact**: Must preserve update logic

#### 10. `/api/home-collection/slots/bulk` (POST)

**Methods Used**:

- `createSlots(tenantId, input)`

**Complexity**: Medium - Bulk slot creation
**Impact**: Must preserve bulk creation logic

### Low Impact Routes (Simple Queries)

#### 11. `/api/home-collection/metrics` (GET)

**Methods Used**:

- `getMetrics(tenantId, filters)`

**Complexity**: Low - Metrics calculation
**Impact**: Low - Standalone query

#### 12. `/api/home-collection/metrics/export` (GET)

**Methods Used**:

- `getMetrics(tenantId, filters)`

**Complexity**: Low - Metrics export
**Impact**: Low - Standalone query

#### 13. `/api/home-collection/samples/pending` (GET)

**Methods Used**:

- `getPendingSamples(tenantId, phlebotomistId)`

**Complexity**: Low - Simple query
**Impact**: Low - Standalone query

#### 14. `/api/home-collection/samples/submitted` (GET)

**Methods Used**:

- `getSubmittedSamples(tenantId)`

**Complexity**: Low - Simple query
**Impact**: Low - Standalone query

## Import Update Strategy

### Option 1: Zero Breaking Changes (Recommended)

Update barrel export in `packages/services/src/diagnostic/index.ts`:

```typescript
// Export orchestrator with original name
export { HomeCollectionOrchestratorService as HomeCollectionService } from "./home-collection/home-collection-orchestrator.service";

// Also export specialized services for direct access
export { HomeCollectionSlotService } from "./home-collection/home-collection-slot.service";
export { HomeCollectionAppointmentService } from "./home-collection/home-collection-appointment.service";
export { HomeCollectionRouteService } from "./home-collection/home-collection-route.service";
export { HomeCollectionSampleService } from "./home-collection/home-collection-sample.service";
export { HomeCollectionMetricsService } from "./home-collection/home-collection-metrics.service";
```

**Result**: No changes needed in any API route or test file! ✅

### Option 2: Update All Imports (Alternative)

Update all 15 files to import from new location:

```typescript
// Before
import { HomeCollectionService } from "@healthai/services";

// After
import { HomeCollectionOrchestratorService as HomeCollectionService } from "@healthai/services";
```

**Result**: 15 files need updates ❌

**Recommendation**: Use Option 1 for zero breaking changes

## Database Transaction Analysis

### Critical Transactions (Must Preserve)

#### Transaction 1: assignPhlebotomist

**Location**: `HomeCollectionAppointmentService.assignPhlebotomist`
**Operations**:

1. Update `homeCollectionSlot.phlebotomistId` for multiple slots
2. Update `labOrder.phlebotomistId` for multiple orders

**Atomicity**: CRITICAL - Both must succeed or both must fail

#### Transaction 2: createRoute

**Location**: `HomeCollectionRouteService.createRoute`
**Operations**:

1. Update `homeCollectionSlot` with routeId, status, estimated times
2. Update `labOrder` with routeId

**Atomicity**: CRITICAL - Both must succeed or both must fail

#### Transaction 3: updateCollectionStatus

**Location**: `HomeCollectionAppointmentService.updateCollectionStatus`
**Operations**:

1. Update `appointment.status`
2. Update `labOrder` status and metadata
3. Conditionally update `homeCollectionSlot.routeStatus`

**Atomicity**: CRITICAL - All must succeed or all must fail

#### Transaction 4: submitSamples

**Location**: `HomeCollectionSampleService.submitSamples`
**Operations**:

1. Update `labOrder` status and submission metadata
2. Create audit records

**Atomicity**: CRITICAL - Both must succeed or both must fail

#### Transaction 5: receiveSample

**Location**: `HomeCollectionSampleService.receiveSample`
**Operations**:

1. Update `labOrder` status and receipt metadata
2. Create audit record

**Atomicity**: CRITICAL - Both must succeed or both must fail

## Test File Impact

### Test File 1: home-collection-service.test.ts

**Lines**: ~700
**Tests**: ~30 test cases
**Coverage**: All major methods

**Update Strategy**:

- Keep all existing tests
- Update imports to use orchestrator
- Tests should pass without modification (facade pattern)

### Test File 2: home-collection-service-enhanced.test.ts

**Lines**: ~700
**Tests**: ~40 test cases (filtering, bulk operations)
**Coverage**: Advanced filtering, bulk updates

**Update Strategy**:

- Keep all existing tests
- Update imports to use orchestrator
- Tests should pass without modification (facade pattern)

## Risk Assessment

### Low Risk (Simple Delegation)

- Simple query methods (getAvailableSlots, checkAvailability, etc.)
- No transaction boundaries
- Straightforward delegation to specialized services

### Medium Risk (Complex Queries)

- getAppointments (complex filtering)
- findSlots (advanced filtering)
- Metrics calculation (complex aggregations)

### High Risk (Transactions + State Machines)

- assignPhlebotomist (transaction + notifications)
- createRoute (transaction + validation)
- updateCollectionStatus (transaction + state machine)
- submitSamples (transaction)
- receiveSample (transaction)

## Affected Files Summary

### Files Requiring Updates: 0 (with Option 1)

- ✅ All API routes continue to work unchanged
- ✅ All test files continue to work unchanged
- ✅ Only barrel export needs update

### Files Requiring Updates: 15 (with Option 2)

- ❌ 13 API route files
- ❌ 2 test files

## Validation Checklist

After refactoring, verify:

- [ ] All 13 API routes compile without errors
- [ ] All 2 test files pass without modification
- [ ] TypeScript compilation succeeds
- [ ] No broken imports detected
- [ ] Transaction boundaries preserved
- [ ] Error messages identical
- [ ] State transitions work identically

## Next Steps

1. ✅ Dependency analysis complete
2. ⏭️ Create detailed refactoring plan (Task 2.3)
3. ⏭️ Present for approval (Task 2.4)
4. ⏭️ Begin refactoring (Task 3)

## Notes

- **Zero Breaking Changes**: Using Option 1 (barrel export alias) ensures no API routes or tests need updates
- **Transaction Preservation**: 5 critical transactions must be preserved exactly
- **Test Coverage**: ~70 existing test cases will validate refactoring correctness
- **Import Strategy**: Barrel export alias is the safest approach
