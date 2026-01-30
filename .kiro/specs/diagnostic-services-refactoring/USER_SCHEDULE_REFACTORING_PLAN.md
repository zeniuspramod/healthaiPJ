# User Schedule Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `user-schedule-service.ts` (1,078 lines) into 6 focused files
**Strategy**: Facade pattern with specialized services
**Impact**: Zero breaking changes (barrel export alias)
**Timeline**: 6 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── user-schedule/
│   ├── user-schedule-orchestrator.service.ts        (~100 lines)
│   ├── user-schedule-validation.service.ts          (~150 lines)
│   ├── user-schedule-creation.service.ts            (~250 lines)
│   ├── user-schedule-query.service.ts               (~250 lines)
│   ├── user-schedule-modification.service.ts        (~150 lines)
│   └── user-schedule-utils.ts                       (~200 lines)
└── user-schedule-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Utility File: user-schedule-utils.ts (~200 lines)

**File**: `user-schedule-utils.ts`
**Responsibility**: Type definitions and helper functions

#### Type Definitions (~150 lines):

Export all type definitions from original service:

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

#### Helper Functions (~50 lines):

1. **doTimeBlocksOverlap** (~10 lines)

   ```typescript
   export function doTimeBlocksOverlap(
     block1: { startTime: string; endTime: string },
     block2: { startTime: string; endTime: string },
   ): boolean {
     return (
       block1.startTime < block2.endTime && block1.endTime > block2.startTime
     );
   }
   ```

2. **buildScheduleWhereClause** (~40 lines)

   ```typescript
   export function buildScheduleWhereClause(
     tenantId: string,
     filters: UserScheduleFilters,
   ): any {
     const where: any = { tenantId };

     if (filters.userId) {
       where.userId = filters.userId;
     }

     if (filters.isActive !== undefined) {
       where.isActive = filters.isActive;
     }

     // Date range filter
     if (filters.startDate || filters.endDate) {
       where.AND = [];

       if (filters.startDate) {
         where.AND.push({
           OR: [
             { effectiveTo: null },
             { effectiveTo: { gte: filters.startDate } },
           ],
         });
       }

       if (filters.endDate) {
         where.AND.push({
           effectiveFrom: { lte: filters.endDate },
         });
       }
     }

     return where;
   }
   ```

#### Dependencies:

- None (pure functions and type definitions)

---

### Service 1: UserScheduleValidationService (~150 lines)

**File**: `user-schedule-validation.service.ts`
**Responsibility**: Schedule and break validation

#### Methods (2 total):

1. **validateTimeBlocks** (~80 lines)
   - Validates time blocks don't overlap with each other
   - Validates time blocks don't overlap with existing schedules
   - Supports exclusion of specific schedule ID (for updates)
   - **Complexity**: High
   - **Database**: YES (queries existing schedules)

2. **validateBreaks** (~40 lines)
   - Validates breaks fall within time block boundaries
   - Validates breaks don't overlap with each other
   - **Complexity**: Medium
   - **Database**: NO (pure validation logic)

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `doTimeBlocksOverlap` from `user-schedule-utils.ts`
- Types from `user-schedule-utils.ts`

---

### Service 2: UserScheduleCreationService (~250 lines)

**File**: `user-schedule-creation.service.ts`
**Responsibility**: Schedule creation operations

#### Methods (3 total):

1. **create** (~90 lines)
   - Creates single schedule with validation
   - Validates time block overlaps
   - Validates breaks
   - **Transaction**: No (single create operation)
   - **Complexity**: Medium

2. **createSplitSchedule** (~80 lines)
   - Creates multiple schedules for same user-day (split shifts)
   - Validates all time blocks
   - **Transaction**: YES (uses `db.$transaction`)
   - **Complexity**: High

3. **createRecurring** (~50 lines)
   - Creates schedules for multiple days with same time block
   - Validates breaks once
   - **Transaction**: No (uses Promise.all)
   - **Complexity**: Medium

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `UserScheduleValidationService` from `user-schedule-validation.service.ts`
- Types from `user-schedule-utils.ts`

---

### Service 3: UserScheduleQueryService (~250 lines)

**File**: `user-schedule-query.service.ts`
**Responsibility**: Schedule retrieval and filtering

#### Methods (4 total):

1. **findById** (~20 lines)
   - Finds schedule by ID with user relation
   - **Complexity**: Low

2. **findMany** (~80 lines)
   - Finds schedules with filters and pagination
   - Supports userId, date range, isActive filters
   - **Complexity**: Medium

3. **getActiveSchedulesForDate** (~40 lines)
   - Gets all active schedules for a specific date
   - Filters by day of week and effective date range
   - **Complexity**: Medium

4. **getUserAvailability** (~40 lines)
   - Gets highest priority schedule for user on date
   - Priority: override > temporary > regular
   - **Complexity**: Medium

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `buildScheduleWhereClause` from `user-schedule-utils.ts`
- Types from `user-schedule-utils.ts`

---

### Service 4: UserScheduleModificationService (~150 lines)

**File**: `user-schedule-modification.service.ts`
**Responsibility**: Schedule updates and deletions

#### Methods (4 total):

1. **update** (~90 lines)
   - Updates schedule with validation
   - Validates time block changes
   - Validates break changes
   - **Transaction**: No (single update operation)
   - **Complexity**: High

2. **bulkUpdate** (~20 lines)
   - Updates multiple schedules (limited fields)
   - Only updates isActive and effectiveTo
   - **Transaction**: No (uses updateMany)
   - **Complexity**: Low

3. **delete** (~30 lines)
   - Soft delete (sets isActive = false)
   - **Complexity**: Low

4. **hardDelete** (~30 lines)
   - Permanent deletion
   - **Complexity**: Low

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `UserScheduleValidationService` from `user-schedule-validation.service.ts`
- `UserScheduleQueryService` from `user-schedule-query.service.ts` (for findById)
- Types from `user-schedule-utils.ts`

---

### Service 5: UserScheduleOrchestratorService (~80 lines)

**File**: `user-schedule-orchestrator.service.ts`
**Responsibility**: Facade maintaining original API

#### Methods (12 total - main methods only, deprecated methods deleted):

**Main Methods (12)**:

1. validateTimeBlocks → UserScheduleValidationService
2. validateBreaks → UserScheduleValidationService
3. create → UserScheduleCreationService
4. createSplitSchedule → UserScheduleCreationService
5. createRecurring → UserScheduleCreationService
6. findById → UserScheduleQueryService
7. findMany → UserScheduleQueryService
8. getActiveSchedulesForDate → UserScheduleQueryService
9. getUserAvailability → UserScheduleQueryService
10. update → UserScheduleModificationService
11. bulkUpdate → UserScheduleModificationService
12. delete → UserScheduleModificationService
13. hardDelete → UserScheduleModificationService

**Deprecated Methods**: DELETED (6 methods were unused - verified via codebase search)

#### Structure:

```typescript
import { UserScheduleValidationService } from "./user-schedule-validation.service";
import { UserScheduleCreationService } from "./user-schedule-creation.service";
import { UserScheduleQueryService } from "./user-schedule-query.service";
import { UserScheduleModificationService } from "./user-schedule-modification.service";

/**
 * Orchestrator service for user schedule operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class UserScheduleOrchestratorService {
  // Validation methods
  static async validateTimeBlocks(...args) {
    return UserScheduleValidationService.validateTimeBlocks(...args);
  }

  static validateBreaks(...args) {
    return UserScheduleValidationService.validateBreaks(...args);
  }

  // Create methods
  static async create(...args) {
    return UserScheduleCreationService.create(...args);
  }

  // ... etc for all 12 methods (deprecated methods deleted)
}
```

#### Dependencies:

- All 4 specialized services

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/user-schedule
```

### Step 2: Create Utility File

- Create `user-schedule-utils.ts`
- Extract all type definitions
- Extract helper functions (doTimeBlocksOverlap, buildScheduleWhereClause)
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **UserScheduleValidationService** (depends on utils only)
2. **UserScheduleQueryService** (depends on utils only)
3. **UserScheduleCreationService** (depends on validation service)
4. **UserScheduleModificationService** (depends on validation and query services)

### Step 4: Create Orchestrator

- Create `UserScheduleOrchestratorService`
- Import all specialized services
- Implement all 18 methods as facades (13 main + 5 deprecated)

### Step 5: Update Barrel Export

Update `packages/services/src/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { UserScheduleOrchestratorService as UserScheduleService } from "./diagnostic/user-schedule/user-schedule-orchestrator.service";

// Also export specialized services for direct access
export { UserScheduleValidationService } from "./diagnostic/user-schedule/user-schedule-validation.service";
export { UserScheduleCreationService } from "./diagnostic/user-schedule/user-schedule-creation.service";
export { UserScheduleQueryService } from "./diagnostic/user-schedule/user-schedule-query.service";
export { UserScheduleModificationService } from "./diagnostic/user-schedule/user-schedule-modification.service";

// Export types
export type {
  Break,
  TimeBlock,
  CreateUserScheduleInput,
  UpdateUserScheduleInput,
  UserScheduleFilters,
  PaginatedUserSchedules,
  ValidationResult,
  CommonScheduleData,
  DateRange,
} from "./diagnostic/user-schedule/user-schedule-utils";
```

### Step 6: Update Internal Imports

Update `packages/services/src/diagnostic/capacity-service.ts` (2 locations):

```typescript
// Change from:
const { UserScheduleService } = await import("./user-schedule-service");

// To:
const { UserScheduleOrchestratorService: UserScheduleService } =
  await import("./user-schedule/user-schedule-orchestrator.service");
```

### Step 7: Delete Original File

```bash
rm packages/services/src/diagnostic/user-schedule-service.ts
```

### Step 8: Verify

- Run TypeScript compilation: `npx tsc --noEmit`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                                  | Estimated Lines | Status                        |
| ------------------------------------- | --------------- | ----------------------------- |
| user-schedule-utils.ts                | 200             | ✅ Under 500                  |
| user-schedule-validation.service.ts   | 150             | ✅ Under 400                  |
| user-schedule-creation.service.ts     | 250             | ✅ Under 400                  |
| user-schedule-query.service.ts        | 250             | ✅ Under 400                  |
| user-schedule-modification.service.ts | 150             | ✅ Under 400                  |
| user-schedule-orchestrator.service.ts | 80              | ✅ Under 400                  |
| **Total**                             | **1,080**       | ✅ vs 1,078 original          |
| **Average per file**                  | **180**         | ✅ Well under 400             |
| **Max file size**                     | **250**         | ✅ Under 500 limit            |
| **Savings**                           | **-100 lines**  | ✅ Deprecated methods deleted |

**Compliance**: 100% of files under 500 lines ✅
**Cleanup**: 6 unused deprecated methods deleted ✅

---

## Risk Mitigation

### High-Risk Areas:

1. **Validation Logic Complexity** (validateTimeBlocks)
   - **Risk**: Complex nested loops and database queries
   - **Mitigation**: Preserve exact logic, add comprehensive tests

2. **Transaction in createSplitSchedule**
   - **Risk**: Breaking transaction boundary
   - **Mitigation**: Preserve exact transaction wrapper

3. **Priority Resolution** (getUserAvailability)
   - **Risk**: Breaking schedule priority logic
   - **Mitigation**: Preserve exact orderBy logic

### Medium-Risk Areas:

1. **Date Range Filtering** (findMany, getActiveSchedulesForDate)
   - **Risk**: Breaking date filtering logic
   - **Mitigation**: Extract to utility, preserve exact logic

2. **Pagination** (findMany)
   - **Risk**: Breaking pagination calculations
   - **Mitigation**: Preserve exact skip/take logic

3. **Deprecated Methods**
   - **Risk**: None - all 6 deprecated methods are unused
   - **Mitigation**: Delete all deprecated methods (verified unused via codebase search)

### Low-Risk Areas:

1. **Simple CRUD** (findById, delete, hardDelete)
   - **Risk**: Minimal
   - **Mitigation**: Standard operations

2. **Type Definitions**
   - **Risk**: Minimal
   - **Mitigation**: Direct copy to utils file

---

## Testing Strategy

1. **Unit Tests**: Test each service method independently
2. **Validation Tests**: Test overlap detection and break validation
3. **Integration Tests**: Test orchestrator delegation
4. **Transaction Tests**: Verify createSplitSchedule transaction works
5. **Priority Tests**: Verify getUserAvailability priority resolution
6. **Pagination Tests**: Verify findMany pagination works correctly
7. **API Tests**: Test all API routes end-to-end

---

## Success Criteria

- [ ] All 6 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] All API routes work unchanged
- [ ] CapacityService integration works
- [ ] Transaction preserved (createSplitSchedule)
- [ ] Validation logic works correctly
- [ ] Priority resolution works correctly
- [ ] Pagination works correctly
- [ ] **Deprecated methods deleted** (verified unused)
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated
- [ ] Internal service imports updated (2 locations in capacity-service.ts)

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (4 Specialized Services): 4-5 hours
- **Step 4** (Orchestrator): 30 minutes
- **Step 5-8** (Cleanup + Verify): 30 minutes

**Total**: ~6-7 hours for complete refactoring

---

## Next Steps

1. ✅ Analysis complete
2. ✅ Dependencies documented
3. ✅ Refactoring plan complete
4. ⏭️ Present for approval (Task 15.1)
5. ⏭️ Begin implementation (Task 16)
