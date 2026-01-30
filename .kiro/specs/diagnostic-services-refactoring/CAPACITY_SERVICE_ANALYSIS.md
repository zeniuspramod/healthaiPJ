# Capacity Service - Pre-Refactoring Analysis

## Executive Summary

**File**: `packages/services/src/diagnostic/capacity-service.ts`  
**Current Size**: 1,012 lines  
**Over Limit By**: 512 lines (102% over 500-line limit)  
**Complexity**: High - manages capacity blocks, reservations, smart generation, and breaks  
**Recommendation**: **REFACTOR** - Clear domain boundaries, high complexity, multiple responsibilities

## Current Structure

### Method Count: 17 Methods

#### CREATE Operations (3 methods):

1. **create** (~50 lines) - Create single capacity block with duplicate validation
2. **createCapacityBlocks** (~80 lines) - Bulk create with duplicate checking
3. **createCapacityBlocksWithSmartGeneration** (~150 lines) - Smart generation with holidays and staff adjustment

#### READ Operations (5 methods):

4. **findById** (~15 lines) - Get capacity block by ID
5. **getCapacityBlocks** (~80 lines) - Paginated query with filters
6. **listCapacityBlocks** (~40 lines) - List blocks for date range
7. **getAvailableCapacity** (~40 lines) - Get availability for date/service type
8. **findAvailableCapacityBlock** (~40 lines) - Find specific available block

#### UPDATE Operations (1 method):

9. **update** (~30 lines) - Update capacity block

#### DELETE Operations (1 method):

10. **delete** (~20 lines) - Soft delete capacity block

#### BUSINESS LOGIC Operations (7 methods):

11. **reserveCapacity** (~30 lines) - Reserve capacity for scheduled appointment
12. **recordWalkin** (~50 lines) - Record walk-in patient
13. **releaseCapacity** (~30 lines) - Release capacity when cancelled
14. **createBreaks** (~50 lines) - Create breaks on capacity blocks
15. **fetchHolidays** (~15 lines) - Private helper to fetch holidays
16. **checkIfHoliday** (~10 lines) - Private helper to check if date is holiday
17. **calculateStaffBasedCapacity** (~20 lines) - Private helper for staff adjustment

### Type Definitions (10 types):

- CreateCapacityBlockInput
- UpdateCapacityBlockInput
- CapacityBlockFilters
- PaginatedCapacityBlocks
- SmartBulkCapacityInput
- SmartBulkCapacityResult
- CreateBreaksInput
- CreateBreaksResult
- CapacityAvailability

## Complexity Analysis

### High Complexity Areas:

1. **Smart Generation Logic** (~150 lines)
   - Date range iteration
   - Holiday checking
   - Staff availability adjustment
   - Multiple service type handling
   - Complex business rules

2. **Capacity Reservation System** (~110 lines)
   - Reserve capacity
   - Record walk-ins
   - Release capacity
   - Atomic operations with increments/decrements

3. **Break Management** (~50 lines)
   - Date range processing
   - Time range matching
   - Bulk updates

### Medium Complexity Areas:

1. **Query Operations** (~160 lines)
   - Pagination
   - Date range filtering
   - Service type filtering
   - Availability calculations

2. **Create Operations** (~130 lines)
   - Duplicate validation
   - Bulk creation
   - Initial capacity setup

### Low Complexity Areas:

1. **Basic CRUD** (~65 lines)
   - findById
   - update
   - delete

## Domain Responsibilities

### 1. Capacity Block Management

- Create single/bulk capacity blocks
- Update capacity blocks
- Delete capacity blocks
- Query capacity blocks

### 2. Capacity Reservation

- Reserve capacity for appointments
- Record walk-in patients
- Release capacity on cancellation
- Track scheduled vs walk-in counts

### 3. Smart Generation

- Generate blocks for date ranges
- Skip holidays
- Adjust for staff availability
- Handle multiple service types

### 4. Break Management

- Create breaks on capacity blocks
- Mark blocks as unavailable
- Handle time range matching

### 5. Availability Queries

- Get available capacity
- Find available blocks
- Calculate availability

## Dependencies

### Internal Service Dependencies:

1. **HolidayService** - Used in smart generation to skip holidays
2. **UserScheduleService** - Used in smart generation to adjust for staff availability

### External Dependencies:

- **@healthai/database** - getDiagnosticTenantContext

### Dependent Services (3 services):

1. **UnifiedAppointmentCreationService** - Uses reserveCapacity, findAvailableCapacityBlock
2. **UnifiedAppointmentSchedulingService** - Uses getAvailableCapacity, reserveCapacity
3. **UnifiedAppointmentLifecycleService** - Uses releaseCapacity

### API Routes (3 routes):

1. **apps/diagnostic-center/app/api/capacity/route.ts** - GET (list), POST (create)
2. **apps/diagnostic-center/app/api/capacity/available/route.ts** - GET (availability)
3. **apps/diagnostic-center/app/api/capacity/utilization/route.ts** - GET (utilization)

## Transactions

**No explicit transactions found** - All operations are single database calls or use Prisma's atomic operations (increment/decrement).

## Proposed Refactoring Structure

### 6 Files (Target: 150-250 lines each)

#### 1. capacity-utils.ts (~150 lines)

**Responsibility**: Type definitions and helper functions

- All 10 type definitions
- Date range helpers
- Hour block formatting helpers
- Capacity calculation helpers

#### 2. capacity-validation.service.ts (~100 lines)

**Responsibility**: Validation logic

- Duplicate block validation
- Capacity availability validation
- Date range validation
- Service type validation

#### 3. capacity-block.service.ts (~200 lines)

**Responsibility**: Basic CRUD operations for capacity blocks

- create() - Create single block
- createCapacityBlocks() - Bulk create
- findById() - Get by ID
- getCapacityBlocks() - Paginated query
- listCapacityBlocks() - List for date range
- update() - Update block
- delete() - Soft delete

#### 4. capacity-reservation.service.ts (~150 lines)

**Responsibility**: Capacity reservation and tracking

- reserveCapacity() - Reserve for appointment
- recordWalkin() - Record walk-in
- releaseCapacity() - Release on cancellation
- getAvailableCapacity() - Get availability
- findAvailableCapacityBlock() - Find available block

#### 5. capacity-generation.service.ts (~250 lines)

**Responsibility**: Smart capacity generation

- createCapacityBlocksWithSmartGeneration() - Main generation logic
- Holiday checking logic
- Staff availability adjustment
- Date range iteration
- Service type handling

#### 6. capacity-break.service.ts (~100 lines)

**Responsibility**: Break management

- createBreaks() - Create breaks on blocks
- Time range matching
- Bulk block updates

#### 7. capacity-orchestrator.service.ts (~150 lines)

**Responsibility**: Facade maintaining original API

- Delegates to all 5 specialized services
- Maintains exact same method signatures
- Zero breaking changes

## File Size Estimates

| File                             | Estimated Lines | Target            | Status           |
| -------------------------------- | --------------- | ----------------- | ---------------- |
| capacity-utils.ts                | 150             | 150-200           | ✅ Within target |
| capacity-validation.service.ts   | 100             | 100-150           | ✅ Within target |
| capacity-block.service.ts        | 200             | 200-250           | ✅ Within target |
| capacity-reservation.service.ts  | 150             | 150-200           | ✅ Within target |
| capacity-generation.service.ts   | 250             | 200-250           | ✅ Within target |
| capacity-break.service.ts        | 100             | 100-150           | ✅ Within target |
| capacity-orchestrator.service.ts | 150             | 100-150           | ✅ Within target |
| **Total**                        | **1,100**       | vs 1,012 original | ✅ Reasonable    |
| **Average per file**             | **157**         | Well under 400    | ✅ Excellent     |
| **Max file size**                | **250**         | Under 500 limit   | ✅ Compliant     |

**Compliance**: 100% of files under 500 lines ✅  
**Efficiency**: 100% of files under 300 lines ✅

## Risk Assessment

### High-Risk Areas:

1. **Smart Generation Logic** (capacity-generation.service.ts)
   - **Risk**: Complex business rules with holiday and staff integration
   - **Mitigation**: Preserve exact logic, comprehensive testing, isolate in dedicated service

2. **Capacity Reservation Atomicity** (capacity-reservation.service.ts)
   - **Risk**: Concurrent reservations could cause race conditions
   - **Mitigation**: Preserve Prisma's atomic increment/decrement operations

3. **Dependent Services** (3 services in unified-appointment)
   - **Risk**: Breaking changes could affect appointment booking
   - **Mitigation**: Orchestrator maintains exact API, update imports carefully

### Medium-Risk Areas:

1. **Date Range Filtering** (capacity-block.service.ts)
   - **Risk**: Timezone handling in queries
   - **Mitigation**: Preserve exact date range logic (startOfDay/endOfDay)

2. **Break Management** (capacity-break.service.ts)
   - **Risk**: Time range matching logic
   - **Mitigation**: Preserve exact matching logic

### Low-Risk Areas:

1. **Basic CRUD** (capacity-block.service.ts)
   - **Risk**: Minimal
   - **Mitigation**: Standard operations

2. **Type Definitions** (capacity-utils.ts)
   - **Risk**: Minimal
   - **Mitigation**: Direct copy

## Benefits of Refactoring

1. **Maintainability**: Each service has single, clear responsibility
2. **Testability**: Smaller services easier to test in isolation
3. **Readability**: 100-250 lines per service vs 1,012 lines monolith
4. **Compliance**: All files under 500 lines (requirement met)
5. **Separation of Concerns**: Clear boundaries between CRUD, reservation, generation, and breaks
6. **Reusability**: Specialized services can be used independently

## Deprecated Methods

**None found** - All methods appear to be actively used.

## Next Steps

1. ✅ Analysis complete
2. ✅ Dependencies documented
3. ⏭️ Create detailed refactoring plan
4. ⏭️ Present for approval (Task 18.1)
5. ⏭️ Begin implementation (Task 19)

## Recommendation

**PROCEED WITH REFACTORING**

Reasons:

- 102% over size limit (1,012 lines vs 500 limit)
- Clear domain boundaries (CRUD, reservation, generation, breaks)
- High complexity in smart generation logic
- Multiple responsibilities that can be cleanly separated
- Low risk with orchestrator pattern maintaining API compatibility
- Follows proven pattern from 5 previous successful refactorings
