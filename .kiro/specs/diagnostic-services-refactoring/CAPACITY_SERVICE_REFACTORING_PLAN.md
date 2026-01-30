# Capacity Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `capacity-service.ts` (1,012 lines) into 7 focused files  
**Strategy**: Facade pattern with specialized services  
**Impact**: Zero breaking changes (barrel export alias)  
**Timeline**: 7 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── capacity/
│   ├── capacity-orchestrator.service.ts        (~150 lines)
│   ├── capacity-validation.service.ts          (~100 lines)
│   ├── capacity-block.service.ts               (~200 lines)
│   ├── capacity-reservation.service.ts         (~150 lines)
│   ├── capacity-generation.service.ts          (~250 lines)
│   ├── capacity-break.service.ts               (~100 lines)
│   └── capacity-utils.ts                       (~150 lines)
└── capacity-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Utility File: capacity-utils.ts (~150 lines)

**File**: `capacity-utils.ts`  
**Responsibility**: Type definitions and helper functions

#### Type Definitions (~120 lines):

Export all type definitions from original service:

- CreateCapacityBlockInput
- UpdateCapacityBlockInput
- CapacityBlockFilters
- PaginatedCapacityBlocks
- SmartBulkCapacityInput
- SmartBulkCapacityResult
- CreateBreaksInput
- CreateBreaksResult
- CapacityAvailability

#### Helper Functions (~30 lines):

1. **formatHourBlock** (~10 lines)

   ```typescript
   export function formatHourBlock(hour: number): string {
     return `${hour.toString().padStart(2, "0")}:00-${(hour + 1).toString().padStart(2, "0")}:00`;
   }
   ```

2. **createDateRange** (~10 lines)

   ```typescript
   export function createDateRange(date: Date): {
     startOfDay: Date;
     endOfDay: Date;
   } {
     const startOfDay = new Date(date);
     startOfDay.setHours(0, 0, 0, 0);
     const endOfDay = new Date(date);
     endOfDay.setHours(23, 59, 59, 999);
     return { startOfDay, endOfDay };
   }
   ```

3. **getCurrentHourBlock** (~10 lines)
   ```typescript
   export function getCurrentHourBlock(): string {
     const now = new Date();
     const currentHour = now.getHours();
     return formatHourBlock(currentHour);
   }
   ```

#### Dependencies:

- `@healthai/database` - DiagnosticTypes for CapacityBlock type

---

### Service 1: CapacityValidationService (~100 lines)

**File**: `capacity-validation.service.ts`  
**Responsibility**: Validation logic for capacity operations

#### Methods (2 total):

1. **validateNoDuplicate** (~40 lines)
   - Checks if capacity block already exists for tenant/service/date/hour
   - Used before creating new blocks
   - **Complexity**: Medium
   - **Database**: YES (queries existing blocks)

2. **validateNoDuplicates** (~40 lines)
   - Checks multiple blocks for duplicates
   - Used before bulk creation
   - Returns list of all duplicates found
   - **Complexity**: Medium
   - **Database**: YES (queries existing blocks)

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- Types from `capacity-utils.ts`

---

### Service 2: CapacityBlockService (~200 lines)

**File**: `capacity-block.service.ts`  
**Responsibility**: Basic CRUD operations for capacity blocks

#### Methods (7 total):

1. **create** (~50 lines)
   - Creates single capacity block
   - Validates no duplicate
   - Sets initial values (availableCapacity = totalCapacity, counts = 0)
   - **Complexity**: Medium

2. **createCapacityBlocks** (~60 lines)
   - Bulk creates capacity blocks
   - Validates no duplicates across all blocks
   - Uses createMany for efficiency
   - **Complexity**: Medium

3. **findById** (~15 lines)
   - Gets capacity block by ID
   - **Complexity**: Low

4. **getCapacityBlocks** (~80 lines)
   - Paginated query with filters
   - Supports date, serviceType, status, isActive filters
   - **Complexity**: Medium

5. **listCapacityBlocks** (~40 lines)
   - Lists blocks for date range
   - No pagination
   - **Complexity**: Low

6. **update** (~30 lines)
   - Updates capacity block
   - Verifies exists before updating
   - **Complexity**: Low

7. **delete** (~20 lines)
   - Soft deletes capacity block
   - **Complexity**: Low

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `CapacityValidationService` from `capacity-validation.service.ts`
- Types from `capacity-utils.ts`

---

### Service 3: CapacityReservationService (~150 lines)

**File**: `capacity-reservation.service.ts`  
**Responsibility**: Capacity reservation and tracking

#### Methods (5 total):

1. **reserveCapacity** (~30 lines)
   - Reserves capacity for scheduled appointment
   - Uses atomic increment/decrement
   - Validates sufficient capacity
   - **Complexity**: Medium
   - **Critical**: Atomic operations for concurrency

2. **recordWalkin** (~50 lines)
   - Records walk-in patient
   - Finds current hour block
   - Uses atomic increment/decrement
   - **Complexity**: Medium
   - **Critical**: Atomic operations for concurrency

3. **releaseCapacity** (~30 lines)
   - Releases capacity on cancellation
   - Uses atomic increment/decrement
   - Handles scheduled vs walk-in
   - **Complexity**: Medium
   - **Critical**: Atomic operations for concurrency

4. **getAvailableCapacity** (~40 lines)
   - Gets availability for date/service type
   - Returns array of capacity availability
   - **Complexity**: Low

5. **findAvailableCapacityBlock** (~40 lines)
   - Finds specific available block
   - Filters by status and blockReason
   - **Complexity**: Low

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `createDateRange`, `getCurrentHourBlock`, `formatHourBlock` from `capacity-utils.ts`
- Types from `capacity-utils.ts`

---

### Service 4: CapacityGenerationService (~250 lines)

**File**: `capacity-generation.service.ts`  
**Responsibility**: Smart capacity block generation

#### Methods (1 main + 2 helpers):

1. **createCapacityBlocksWithSmartGeneration** (~200 lines)
   - Main smart generation logic
   - Iterates through date range
   - Checks holidays (optional)
   - Adjusts for staff availability (optional)
   - Generates blocks for configured hours
   - Handles multiple service types
   - **Complexity**: HIGH
   - **Dependencies**: HolidayService, UserScheduleService

2. **checkIfHoliday** (private helper, ~20 lines)
   - Checks if date falls within holiday range
   - **Complexity**: Low

3. **calculateStaffBasedCapacity** (private helper, ~30 lines)
   - Calculates capacity based on staff count
   - Rule: 5 units per staff member
   - **Complexity**: Low

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `CapacityBlockService` from `capacity-block.service.ts` (uses createCapacityBlocks)
- `HolidayService` from `../holiday-service` (dynamic import)
- `UserScheduleService` from `../user-schedule/user-schedule-orchestrator.service` (dynamic import)
- Types from `capacity-utils.ts`

---

### Service 5: CapacityBreakService (~100 lines)

**File**: `capacity-break.service.ts`  
**Responsibility**: Break management on capacity blocks

#### Methods (1 total):

1. **createBreaks** (~80 lines)
   - Creates breaks on capacity blocks for date range
   - Matches blocks by time range
   - Updates blocks to break status
   - Uses Promise.all for bulk updates
   - **Complexity**: Medium

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- Types from `capacity-utils.ts`

---

### Service 6: CapacityOrchestratorService (~150 lines)

**File**: `capacity-orchestrator.service.ts`  
**Responsibility**: Facade maintaining original API

#### Methods (17 total - all original methods):

**Create Operations (3)**:

1. create → CapacityBlockService
2. createCapacityBlocks → CapacityBlockService
3. createCapacityBlocksWithSmartGeneration → CapacityGenerationService

**Read Operations (5)**: 4. findById → CapacityBlockService 5. getCapacityBlocks → CapacityBlockService 6. listCapacityBlocks → CapacityBlockService 7. getAvailableCapacity → CapacityReservationService 8. findAvailableCapacityBlock → CapacityReservationService

**Update Operations (1)**: 9. update → CapacityBlockService

**Delete Operations (1)**: 10. delete → CapacityBlockService

**Business Logic Operations (4)**: 11. reserveCapacity → CapacityReservationService 12. recordWalkin → CapacityReservationService 13. releaseCapacity → CapacityReservationService 14. createBreaks → CapacityBreakService

**Validation Operations (2)**: 15. validateNoDuplicate → CapacityValidationService (if exposed) 16. validateNoDuplicates → CapacityValidationService (if exposed)

#### Structure:

```typescript
import { CapacityValidationService } from "./capacity-validation.service";
import { CapacityBlockService } from "./capacity-block.service";
import { CapacityReservationService } from "./capacity-reservation.service";
import { CapacityGenerationService } from "./capacity-generation.service";
import { CapacityBreakService } from "./capacity-break.service";

/**
 * Orchestrator service for capacity operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class CapacityService {
  // Create operations
  static async create(...args) {
    return CapacityBlockService.create(...args);
  }

  // ... etc for all 17 methods
}
```

#### Dependencies:

- All 5 specialized services

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/capacity
```

### Step 2: Create Utility File

- Create `capacity-utils.ts`
- Extract all type definitions
- Extract helper functions (formatHourBlock, createDateRange, getCurrentHourBlock)
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **CapacityValidationService** (depends on utils only)
2. **CapacityBlockService** (depends on validation service)
3. **CapacityReservationService** (depends on utils only)
4. **CapacityGenerationService** (depends on block service)
5. **CapacityBreakService** (depends on utils only)

### Step 4: Create Orchestrator

- Create `CapacityOrchestratorService`
- Import all specialized services
- Implement all 17 methods as facades

### Step 5: Update Barrel Export

Update `packages/services/src/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { CapacityOrchestratorService as CapacityService } from "./diagnostic/capacity/capacity-orchestrator.service";

// Also export specialized services for direct access
export { CapacityValidationService } from "./diagnostic/capacity/capacity-validation.service";
export { CapacityBlockService } from "./diagnostic/capacity/capacity-block.service";
export { CapacityReservationService } from "./diagnostic/capacity/capacity-reservation.service";
export { CapacityGenerationService } from "./diagnostic/capacity/capacity-generation.service";
export { CapacityBreakService } from "./diagnostic/capacity/capacity-break.service";

// Export types
export type {
  CreateCapacityBlockInput,
  UpdateCapacityBlockInput,
  CapacityBlockFilters,
  PaginatedCapacityBlocks,
  SmartBulkCapacityInput,
  SmartBulkCapacityResult,
  CreateBreaksInput,
  CreateBreaksResult,
  CapacityAvailability,
} from "./diagnostic/capacity/capacity-utils";
```

### Step 6: Update Internal Imports

Update 3 files in `packages/services/src/diagnostic/unified-appointment/`:

1. **unified-appointment-creation.service.ts**:

```typescript
// Change from:
import { CapacityService } from "../capacity-service";

// To:
import { CapacityService } from "../capacity/capacity-orchestrator.service";
```

2. **unified-appointment-scheduling.service.ts**:

```typescript
// Change from:
import { CapacityService } from "../capacity-service";

// To:
import { CapacityService } from "../capacity/capacity-orchestrator.service";
```

3. **unified-appointment-lifecycle.service.ts**:

```typescript
// Change from:
import { CapacityService } from "../capacity-service";

// To:
import { CapacityService } from "../capacity/capacity-orchestrator.service";
```

### Step 7: Delete Original File

```bash
rm packages/services/src/diagnostic/capacity-service.ts
```

### Step 8: Verify

- Run TypeScript compilation: `npx tsc --noEmit`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                             | Estimated Lines | Status               |
| -------------------------------- | --------------- | -------------------- |
| capacity-utils.ts                | 150             | ✅ Under 500         |
| capacity-validation.service.ts   | 100             | ✅ Under 400         |
| capacity-block.service.ts        | 200             | ✅ Under 400         |
| capacity-reservation.service.ts  | 150             | ✅ Under 400         |
| capacity-generation.service.ts   | 250             | ✅ Under 400         |
| capacity-break.service.ts        | 100             | ✅ Under 400         |
| capacity-orchestrator.service.ts | 150             | ✅ Under 400         |
| **Total**                        | **1,100**       | ✅ vs 1,012 original |
| **Average per file**             | **157**         | ✅ Well under 400    |
| **Max file size**                | **250**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 500 lines ✅  
**Efficiency**: 100% of files under 300 lines ✅

---

## Risk Mitigation

### High-Risk Areas:

1. **Smart Generation Logic** (CapacityGenerationService)
   - **Risk**: Complex business rules with external service dependencies
   - **Mitigation**: Preserve exact logic, test with holidays and staff adjustment

2. **Atomic Operations** (CapacityReservationService)
   - **Risk**: Breaking atomic increment/decrement could cause race conditions
   - **Mitigation**: Preserve exact Prisma atomic operations

3. **Dependent Services** (3 unified-appointment services)
   - **Risk**: Breaking changes could affect appointment booking
   - **Mitigation**: Orchestrator maintains exact API, careful import updates

### Medium-Risk Areas:

1. **Date Range Filtering** (CapacityBlockService)
   - **Risk**: Timezone handling
   - **Mitigation**: Preserve exact startOfDay/endOfDay logic

2. **Break Management** (CapacityBreakService)
   - **Risk**: Time range matching
   - **Mitigation**: Preserve exact matching logic

### Low-Risk Areas:

1. **Basic CRUD** (CapacityBlockService)
   - **Risk**: Minimal
   - **Mitigation**: Standard operations

2. **Type Definitions** (capacity-utils.ts)
   - **Risk**: Minimal
   - **Mitigation**: Direct copy

---

## Testing Strategy

1. **Unit Tests**: Test each service method independently
2. **Validation Tests**: Test duplicate detection
3. **Reservation Tests**: Test atomic operations and concurrency
4. **Generation Tests**: Test smart generation with holidays and staff
5. **Break Tests**: Test break creation and time matching
6. **Integration Tests**: Test orchestrator delegation
7. **API Tests**: Test all API routes end-to-end

---

## Success Criteria

- [ ] All 7 files created
- [ ] All files under 500 lines (target: under 300)
- [ ] TypeScript compiles without errors
- [ ] All 3 internal services updated
- [ ] Barrel export updated
- [ ] Original file deleted
- [ ] All API routes work unchanged
- [ ] Appointment booking/cancellation works
- [ ] Smart generation works with holidays and staff
- [ ] Atomic operations preserved
- [ ] No broken imports

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (5 Specialized Services): 5-6 hours
- **Step 4** (Orchestrator): 30 minutes
- **Step 5-8** (Cleanup + Verify): 1 hour

**Total**: ~7-8 hours for complete refactoring

---

## Next Steps

1. ✅ Analysis complete
2. ✅ Dependencies documented
3. ✅ Refactoring plan complete
4. ⏭️ Present for approval (Task 18.1)
5. ⏭️ Begin implementation (Task 19)
