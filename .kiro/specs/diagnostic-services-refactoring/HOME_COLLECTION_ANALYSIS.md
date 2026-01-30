# Home Collection Service Analysis

## Current State

**File**: `packages/services/src/diagnostic/home-collection-service.ts`
**Total Lines**: 1,852 lines
**Status**: ❌ CRITICAL - Exceeds recommended size by 4.6x

## Method Inventory

Total Methods: **22 static async methods**

### 1. Slot Management Methods (9 methods)

**Primary Responsibility**: CRUD operations on home collection slots

| Method              | Lines | Responsibility                          |
| ------------------- | ----- | --------------------------------------- |
| `getAvailableSlots` | ~50   | Query available slots for area/date     |
| `checkAvailability` | ~15   | Check if slots available for pincode    |
| `bookSlot`          | ~30   | Book a slot (increment counter)         |
| `releaseSlot`       | ~20   | Release a slot (decrement counter)      |
| `createSlots`       | ~60   | Create multiple slots with validation   |
| `findById`          | ~15   | Find slot by ID                         |
| `findSlots`         | ~120  | Advanced slot search with filters       |
| `bulkGenerateSlots` | ~110  | Generate slots for date range           |
| `findSlotById`      | ~20   | Find slot by ID (duplicate of findById) |
| `updateSlot`        | ~30   | Update slot properties                  |

**Estimated Total**: ~470 lines

### 2. Appointment Management Methods (4 methods)

**Primary Responsibility**: Query and manage home collection appointments

| Method                          | Lines | Responsibility                            |
| ------------------------------- | ----- | ----------------------------------------- |
| `getAppointments`               | ~200  | Query appointments with complex filtering |
| `getAppointmentForNotification` | ~40   | Get appointment details for notifications |
| `assignPhlebotomist`            | ~100  | Assign phlebotomist to appointments       |
| `updateCollectionStatus`        | ~200  | Update appointment status with validation |

**Estimated Total**: ~540 lines

### 3. Route Management Methods (1 method)

**Primary Responsibility**: Create and optimize collection routes

| Method        | Lines | Responsibility                                 |
| ------------- | ----- | ---------------------------------------------- |
| `createRoute` | ~180  | Create route from appointments with validation |

**Estimated Total**: ~180 lines

### 4. Sample Management Methods (4 methods)

**Primary Responsibility**: Track sample submission and receipt

| Method                | Lines | Responsibility                  |
| --------------------- | ----- | ------------------------------- |
| `submitSamples`       | ~110  | Submit collected samples to lab |
| `receiveSample`       | ~140  | Mark sample as received at lab  |
| `getPendingSamples`   | ~60   | Query pending samples           |
| `getSubmittedSamples` | ~70   | Query submitted samples         |

**Estimated Total**: ~380 lines

### 5. Metrics & Analytics Methods (1 method)

**Primary Responsibility**: Generate performance metrics and reports

| Method       | Lines | Responsibility                             |
| ------------ | ----- | ------------------------------------------ |
| `getMetrics` | ~280  | Calculate comprehensive collection metrics |

**Estimated Total**: ~280 lines

### 6. User/Notification Helper Methods (1 method)

**Primary Responsibility**: Support methods for notifications

| Method                   | Lines | Responsibility                     |
| ------------------------ | ----- | ---------------------------------- |
| `getUserForNotification` | ~30   | Get user details for notifications |

**Estimated Total**: ~30 lines

## Shared Utilities & Helper Functions

### Date/Time Utilities

- Date normalization (start of day, end of day)
- Time window parsing (e.g., "09:00-11:00")
- Estimated time calculations

### Validation Utilities

- Slot availability validation
- State transition validation
- Barcode validation

### Calculation Utilities

- Booking percentage calculation
- Route efficiency calculation
- Metrics aggregation

**Estimated Utility Code**: ~100 lines

## Proposed Service Decomposition

### Service 1: HomeCollectionSlotService (~300 lines)

**Responsibility**: Slot CRUD and availability management

**Methods**:

- getAvailableSlots
- checkAvailability
- bookSlot
- releaseSlot
- createSlots
- bulkGenerateSlots
- findSlotById (consolidate findById and findSlotById)
- updateSlot
- findSlots

**Complexity**: Medium - Mostly straightforward CRUD with some filtering logic

### Service 2: HomeCollectionAppointmentService (~350 lines)

**Responsibility**: Appointment queries and management

**Methods**:

- getAppointments
- getAppointmentForNotification
- assignPhlebotomist
- updateCollectionStatus

**Complexity**: High - Complex filtering, state transitions, transaction handling

### Service 3: HomeCollectionRouteService (~200 lines)

**Responsibility**: Route creation and optimization

**Methods**:

- createRoute
- (Future: optimizeRoute, calculateRouteEfficiency)

**Complexity**: High - Complex validation, transaction handling, route optimization

### Service 4: HomeCollectionSampleService (~280 lines)

**Responsibility**: Sample submission and tracking

**Methods**:

- submitSamples
- receiveSample
- getPendingSamples
- getSubmittedSamples

**Complexity**: Medium - Transaction handling, status tracking

### Service 5: HomeCollectionMetricsService (~300 lines)

**Responsibility**: Analytics and reporting

**Methods**:

- getMetrics
- (Future: getPhlebotomistPerformance, getAreaPerformance)

**Complexity**: High - Complex aggregations, multiple data sources

### Service 6: HomeCollectionOrchestratorService (~250 lines)

**Responsibility**: Facade maintaining original API

**Methods**: All 22 methods as facades delegating to specialized services

**Complexity**: Low - Simple delegation, some coordination

### Utility File: home-collection-utils.ts (~100 lines)

**Responsibility**: Shared helper functions

**Functions**:

- calculateBookingPercentage
- parseTimeWindow
- normalizeDate
- validateStateTransition
- calculateRouteTime

## Database Operations Analysis

### Transaction Boundaries

**Critical Transactions** (must preserve atomicity):

1. **assignPhlebotomist**: Updates slots + lab orders atomically
2. **createRoute**: Updates slots + lab orders atomically
3. **updateCollectionStatus**: Updates appointments + lab orders + slots atomically
4. **submitSamples**: Updates lab orders + creates audit records atomically
5. **receiveSample**: Updates lab order + creates audit record atomically

### Database Tables Accessed

- `homeCollectionSlot` - Primary table for slot management
- `appointment` - Appointments with home collection type
- `labOrder` - Lab orders linked to appointments
- `patient` - Patient details for appointments
- `user` - Phlebotomist/staff details

## Complexity Metrics

### Current Complexity

- **Cyclomatic Complexity**: Very High (22 methods, multiple nested conditions)
- **Cognitive Load**: Extremely High (1852 lines to understand)
- **Maintainability Index**: Low

### Post-Refactoring Complexity

- **Cyclomatic Complexity**: Low-Medium per service (2-5 methods each)
- **Cognitive Load**: Low (200-350 lines per service)
- **Maintainability Index**: High

## Risk Assessment

### Low Risk

- Slot CRUD operations (straightforward)
- Simple query methods
- Utility extraction

### Medium Risk

- Appointment filtering logic (complex WHERE clauses)
- Sample tracking (multiple status transitions)

### High Risk

- Transaction boundaries (must preserve atomicity)
- State transition validation (complex business rules)
- Route creation (complex validation + transaction)

## Estimated File Sizes After Refactoring

| File                                    | Estimated Lines | Status           |
| --------------------------------------- | --------------- | ---------------- |
| home-collection-slot.service.ts         | 300             | ✅ Within target |
| home-collection-appointment.service.ts  | 350             | ✅ Within target |
| home-collection-route.service.ts        | 200             | ✅ Within target |
| home-collection-sample.service.ts       | 280             | ✅ Within target |
| home-collection-metrics.service.ts      | 300             | ✅ Within target |
| home-collection-orchestrator.service.ts | 250             | ✅ Within target |
| home-collection-utils.ts                | 100             | ✅ Within target |

**Total**: ~1,780 lines (vs 1,852 original)
**Average per file**: ~254 lines
**Compliance**: 100% of files under 400 lines ✅

## Interfaces & Types to Extract

The following interfaces/types are defined in the original file and should be moved to appropriate locations:

### Keep in Orchestrator (exported from there)

- `HomeCollectionAvailability`
- `HomeCollectionSlotCreateInput`
- `AppointmentWithDetails`
- `AppointmentFilters`
- `MetricsFilters`
- `CollectionMetrics`

### Move to Specialized Services

- Slot-related types → HomeCollectionSlotService
- Appointment-related types → HomeCollectionAppointmentService
- Sample-related types → HomeCollectionSampleService

## Next Steps

1. ✅ Analysis complete
2. ⏭️ Perform dependency analysis (Task 2.2)
3. ⏭️ Create detailed refactoring plan (Task 2.3)
4. ⏭️ Present for approval (Task 2.4)
5. ⏭️ Begin refactoring (Task 3)

## Notes

- **Duplicate Methods**: `findById` and `findSlotById` appear to be duplicates - consolidate into one
- **getUserForNotification**: Consider moving to a shared notification utility service
- **Transaction Handling**: Critical to preserve exact transaction boundaries
- **Error Messages**: Must preserve exact error message text for backward compatibility
