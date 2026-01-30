# User Schedule Service - Analysis

## Executive Summary

**File**: `packages/services/src/diagnostic/user-schedule-service.ts`
**Current Size**: 1,078 lines
**Complexity**: Medium-High
**Methods**: 18 total (12 main + 6 deprecated)
**Refactoring Recommendation**: **YES** - Exceeds 500-line limit significantly

## Method Breakdown

**File**: `packages/services/src/diagnostic/user-schedule-service.ts`
**Current Size**: 1,078 lines
**Methods**: 12 total (6 deprecated methods will be deleted - unused)
**Refactoring Recommendation**: **YES** - Exceeds 500-line limit significantly

### Validation Methods (2 methods, ~150 lines)

1. **validateTimeBlocks** (~80 lines)
   - Validates time blocks don't overlap with each other
   - Validates time blocks don't overlap with existing schedules
   - Supports exclusion of specific schedule ID (for updates)
   - **Complexity**: High (nested loops, database queries)

2. **validateBreaks** (~40 lines)
   - Validates breaks fall within time block boundaries
   - Validates breaks don't overlap with each other
   - **Complexity**: Medium (nested loops)

3. **doTimeBlocksOverlap** (~10 lines) - Private helper
   - Checks if two time blocks overlap
   - **Complexity**: Low (simple logic)

### Create Operations (3 methods, ~250 lines)

4. **create** (~90 lines)
   - Creates single schedule with validation
   - Validates time block overlaps
   - Validates breaks
   - **Transaction**: No (single create operation)
   - **Complexity**: Medium

5. **createSplitSchedule** (~80 lines)
   - Creates multiple schedules for same user-day (split shifts)
   - Validates all time blocks
   - **Transaction**: YES (uses `db.$transaction`)
   - **Complexity**: High

6. **createRecurring** (~50 lines)
   - Creates schedules for multiple days with same time block
   - Validates breaks once
   - **Transaction**: No (uses Promise.all)
   - **Complexity**: Medium

### Read Operations (5 methods, ~250 lines)

7. **findById** (~20 lines)
   - Finds schedule by ID with user relation
   - **Complexity**: Low

8. **findMany** (~80 lines)
   - Finds schedules with filters and pagination
   - Supports userId, date range, isActive filters
   - **Complexity**: Medium (complex where clause building)

9. **getActiveSchedulesForDate** (~40 lines)
   - Gets all active schedules for a specific date
   - Filters by day of week and effective date range
   - **Complexity**: Medium

10. **getUserAvailability** (~40 lines)
    - Gets highest priority schedule for user on date
    - Priority: override > temporary > regular
    - **Complexity**: Medium

### Update Operations (2 methods, ~120 lines)

11. **update** (~90 lines)
    - Updates schedule with validation
    - Validates time block changes
    - Validates break changes
    - **Transaction**: No (single update operation)
    - **Complexity**: High (validation logic)

12. **bulkUpdate** (~20 lines)
    - Updates multiple schedules (limited fields)
    - Only updates isActive and effectiveTo
    - **Transaction**: No (uses updateMany)
    - **Complexity**: Low

### Delete Operations (2 methods, ~60 lines)

13. **delete** (~30 lines)
    - Soft delete (sets isActive = false)
    - **Complexity**: Low

14. **hardDelete** (~30 lines)
    - Permanent deletion
    - **Complexity**: Low

### Deprecated Methods (6 methods, ~100 lines) - **TO BE DELETED**

15. **createUserSchedule** - Wrapper for create() - **NOT USED**
16. **createRecurringSchedule** - Wrapper for createRecurring() - **NOT USED**
17. **updateUserSchedule** - Wrapper for update() - **NOT USED**
18. **deleteUserSchedule** - Wrapper for hardDelete() - **NOT USED**
19. **getUserSchedules** - Wrapper for findMany() - **NOT USED**
20. **bulkUpdateSchedules** - Wrapper for bulkUpdate() - **NOT USED**

**Analysis**: Searched entire codebase - ZERO usages found for any deprecated method.
**Decision**: DELETE all 6 deprecated methods during refactoring.
**Impact**: None - no breaking changes since they're unused.

## Complexity Analysis

### High Complexity Methods:

- **validateTimeBlocks** (80 lines) - Nested loops, database queries, complex logic
- **createSplitSchedule** (80 lines) - Transaction, validation, multiple creates
- **update** (90 lines) - Validation, conditional logic, multiple checks

### Medium Complexity Methods:

- **create** (90 lines) - Validation, single create
- **createRecurring** (50 lines) - Loop, multiple creates
- **findMany** (80 lines) - Complex where clause building, pagination
- **getActiveSchedulesForDate** (40 lines) - Date filtering logic
- **getUserAvailability** (40 lines) - Priority resolution
- **validateBreaks** (40 lines) - Nested loops

### Low Complexity Methods:

- **findById** (20 lines) - Simple query
- **bulkUpdate** (20 lines) - Simple updateMany
- **delete** (30 lines) - Simple update
- **hardDelete** (30 lines) - Simple delete
- **doTimeBlocksOverlap** (10 lines) - Simple logic
- All deprecated methods (5-10 lines each)

## Type Definitions

The service includes extensive type definitions (~150 lines):

- Break
- TimeBlock
- CreateUserScheduleInput
- UpdateUserScheduleInput
- UserScheduleFilters
- PaginatedUserSchedules
- ValidationResult
- CommonScheduleData
- DateRange
- RecurringScheduleData (legacy)
- UserScheduleData (legacy)

## Transaction Usage

**Current Transactions**: 1

- **createSplitSchedule**: Uses `db.$transaction()` to ensure atomicity when creating multiple schedules

**Missing Transactions**: None identified

- Other methods perform single operations or use Promise.all for independent operations

## Database Operations

**Models Used**:

- `userSchedule` (primary model)
- `user` (relation for display)

**Query Patterns**:

- findUnique (findById)
- findMany (findMany, getActiveSchedulesForDate, getUserAvailability, validateTimeBlocks)
- create (create, createRecurring)
- update (update, delete)
- updateMany (bulkUpdate)
- delete (hardDelete)
- count (findMany pagination)

## Business Logic Highlights

1. **Schedule Priority System**:
   - Override schedules take precedence over temporary and regular
   - Temporary schedules take precedence over regular
   - Implemented via orderBy scheduleType descending

2. **Overlap Detection**:
   - Validates time blocks don't overlap within same user-day
   - Checks against existing active schedules
   - Supports exclusion for update scenarios

3. **Break Validation**:
   - Breaks must fall within time block boundaries
   - Breaks cannot overlap with each other
   - Validated before schedule creation/update

4. **Date Range Filtering**:
   - Filters by effectiveFrom <= date
   - Filters by effectiveTo >= date OR effectiveTo is null
   - Supports both single date and date range queries

5. **Pagination**:
   - Supports page and pageSize parameters
   - Max 100 records per page
   - Returns pagination metadata

## Refactoring Considerations

### Strengths:

- Well-documented with comprehensive JSDoc
- Clear separation of concerns (validation, CRUD operations)
- Follows service template structure
- Good type safety with TypeScript
- Proper tenant isolation

### Weaknesses:

- **File size**: 1,078 lines exceeds 500-line limit
- **Validation complexity**: validateTimeBlocks is complex with nested logic
- **Deprecated methods**: 6 deprecated methods (100 lines) - **UNUSED, will be deleted**
- **Type definitions**: 150 lines of types could be extracted

### Refactoring Opportunities:

1. Extract validation logic to separate service
2. Extract type definitions to separate file
3. **Delete deprecated methods** (6 methods, ~100 lines) - **UNUSED**
4. Split CRUD operations into focused services
5. Extract utility functions (overlap detection, date filtering)

## Recommendations

**Refactor**: YES

**Rationale**:

- Exceeds 500-line limit by 578 lines (108% over)
- Clear domain boundaries for splitting
- Validation logic is complex and self-contained
- Type definitions can be extracted
- Deprecated methods can be removed or moved

**Proposed Structure**: 5-6 files

1. **user-schedule-utils.ts** - Type definitions, helper functions
2. **user-schedule-validation.service.ts** - Validation methods
3. **user-schedule-creation.service.ts** - Create operations
4. **user-schedule-query.service.ts** - Read operations
5. **user-schedule-modification.service.ts** - Update and delete operations
6. **user-schedule-orchestrator.service.ts** - Facade maintaining original API

**Estimated File Sizes**:

- utils: ~200 lines (types + helpers)
- validation: ~150 lines
- creation: ~250 lines
- query: ~250 lines
- modification: ~150 lines
- orchestrator: ~80 lines (no deprecated methods)
- **Total**: ~1,080 lines (vs 1,078 original, but better organized)
- **Savings**: ~100 lines from deleting unused deprecated methods

**Benefits**:

- All files under 500-line limit
- Clear separation of concerns
- Easier to test and maintain
- Validation logic isolated
- Zero breaking changes via facade pattern
