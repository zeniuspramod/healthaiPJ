# Capacity Service - Dependency Analysis

## Import Analysis

### Services Using CapacityService (6 locations)

#### 1. UnifiedAppointmentCreationService

**File**: `packages/services/src/diagnostic/unified-appointment/unified-appointment-creation.service.ts`  
**Import**: `import { CapacityService } from "../capacity-service";`  
**Methods Used**:

- `reserveCapacity()` - Reserve capacity when creating appointment
- `findAvailableCapacityBlock()` - Find available capacity block for appointment

**Impact**: MEDIUM - Core appointment creation logic  
**Update Required**: Change import to `"../capacity/capacity-orchestrator.service"`

#### 2. UnifiedAppointmentSchedulingService

**File**: `packages/services/src/diagnostic/unified-appointment/unified-appointment-scheduling.service.ts`  
**Import**: `import { CapacityService } from "../capacity-service";`  
**Methods Used**:

- `getAvailableCapacity()` - Get available capacity for scheduling
- `reserveCapacity()` - Reserve capacity for scheduled appointment

**Impact**: MEDIUM - Core scheduling logic  
**Update Required**: Change import to `"../capacity/capacity-orchestrator.service"`

#### 3. UnifiedAppointmentLifecycleService

**File**: `packages/services/src/diagnostic/unified-appointment/unified-appointment-lifecycle.service.ts`  
**Import**: `import { CapacityService } from "../capacity-service";`  
**Methods Used**:

- `releaseCapacity()` - Release capacity when appointment cancelled/no-show

**Impact**: MEDIUM - Appointment lifecycle management  
**Update Required**: Change import to `"../capacity/capacity-orchestrator.service"`

#### 4. Capacity Management API (GET/POST)

**File**: `apps/diagnostic-center/app/api/capacity/route.ts`  
**Import**: `import { CapacityService } from "@healthai/services";`  
**Methods Used**:

- `getCapacityBlocks()` - List capacity blocks with pagination
- `createCapacityBlocksWithSmartGeneration()` - Create blocks with smart generation

**Impact**: HIGH - Primary capacity management interface  
**Update Required**: None (barrel export handles this)

#### 5. Capacity Available API

**File**: `apps/diagnostic-center/app/api/capacity/available/route.ts`  
**Import**: `import { CapacityService } from "@healthai/services";`  
**Methods Used**:

- `getAvailableCapacity()` - Get available capacity for date/service type

**Impact**: HIGH - Availability checking for UI  
**Update Required**: None (barrel export handles this)

#### 6. Capacity Utilization API

**File**: `apps/diagnostic-center/app/api/capacity/utilization/route.ts`  
**Import**: `import { CapacityService, withRateLimit, RateLimitPresets } from '@healthai/services';`  
**Methods Used**:

- Custom utilization calculation (not a direct service method)

**Impact**: LOW - Analytics/reporting  
**Update Required**: None (barrel export handles this)

## Database Operations

### Tables Accessed:

1. **CapacityBlock** (primary table)
   - All CRUD operations
   - Atomic updates (increment/decrement)
   - Unique constraint: `tenantId_serviceType_date_hourBlock`

### Transaction Usage:

- **None** - All operations use single database calls or Prisma atomic operations
- No explicit `db.$transaction()` usage
- Relies on Prisma's atomic increment/decrement for concurrency safety

## External Service Dependencies

### 1. HolidayService

**Used In**: `createCapacityBlocksWithSmartGeneration()`  
**Method**: `HolidayService.getHolidays()`  
**Purpose**: Skip holidays when generating capacity blocks  
**Import Type**: Dynamic import (`await import("./holiday-service")`)  
**Impact**: LOW - Optional feature (skipHolidays flag)

### 2. UserScheduleService

**Used In**: `createCapacityBlocksWithSmartGeneration()`  
**Method**: `UserScheduleService.getActiveSchedulesForDate()`  
**Purpose**: Adjust capacity based on staff availability  
**Import Type**: Dynamic import (`await import("./user-schedule/user-schedule-orchestrator.service")`)  
**Impact**: MEDIUM - Optional feature (adjustForStaff flag)  
**Note**: Already updated to use orchestrator in previous refactoring ✅

## API Route Analysis

### Routes Using CapacityService:

#### 1. GET /api/capacity

**File**: `apps/diagnostic-center/app/api/capacity/route.ts`  
**Method**: `getCapacityBlocks()`  
**Purpose**: List capacity blocks with pagination and filters  
**Request**: Query params (page, pageSize, date, serviceType, status, isActive)  
**Response**: PaginatedCapacityBlocks  
**Impact**: HIGH - Primary list view

#### 2. POST /api/capacity

**File**: `apps/diagnostic-center/app/api/capacity/route.ts`  
**Method**: `createCapacityBlocksWithSmartGeneration()`  
**Purpose**: Create capacity blocks with smart generation  
**Request**: SmartBulkCapacityInput  
**Response**: SmartBulkCapacityResult  
**Impact**: HIGH - Primary creation interface

#### 3. GET /api/capacity/available

**File**: `apps/diagnostic-center/app/api/capacity/available/route.ts`  
**Method**: `getAvailableCapacity()`  
**Purpose**: Get available capacity for scheduling  
**Request**: Query params (serviceType, date)  
**Response**: CapacityAvailability[]  
**Impact**: HIGH - Used by appointment booking UI

#### 4. GET /api/capacity/utilization

**File**: `apps/diagnostic-center/app/api/capacity/utilization/route.ts`  
**Method**: Custom calculation (not direct service method)  
**Purpose**: Calculate capacity utilization metrics  
**Request**: Query params (startDate, endDate, serviceType)  
**Response**: Utilization metrics  
**Impact**: LOW - Analytics only

## Impact Summary

### Files Requiring Updates: 3 internal services

| File                                      | Type    | Impact | Update Type        |
| ----------------------------------------- | ------- | ------ | ------------------ |
| unified-appointment-creation.service.ts   | Service | MEDIUM | Import path change |
| unified-appointment-scheduling.service.ts | Service | MEDIUM | Import path change |
| unified-appointment-lifecycle.service.ts  | Service | MEDIUM | Import path change |

### Files NOT Requiring Updates: 3 API routes

| File                          | Type | Impact | Reason                |
| ----------------------------- | ---- | ------ | --------------------- |
| capacity/route.ts             | API  | HIGH   | Barrel export handles |
| capacity/available/route.ts   | API  | HIGH   | Barrel export handles |
| capacity/utilization/route.ts | API  | LOW    | Barrel export handles |

## Breaking Change Risk: VERY LOW

### Mitigation Strategy:

1. **Orchestrator Pattern**: Maintains exact same API
   - All 17 methods preserved with same signatures
   - Zero breaking changes for external consumers

2. **Barrel Export**: Update `packages/services/src/index.ts`

   ```typescript
   // Export orchestrator with original name (zero breaking changes)
   export { CapacityOrchestratorService as CapacityService } from "./diagnostic/capacity/capacity-orchestrator.service";

   // Also export specialized services for direct access
   export { CapacityBlockService } from "./diagnostic/capacity/capacity-block.service";
   export { CapacityReservationService } from "./diagnostic/capacity/capacity-reservation.service";
   export { CapacityGenerationService } from "./diagnostic/capacity/capacity-generation.service";
   export { CapacityBreakService } from "./diagnostic/capacity/capacity-break.service";
   export { CapacityValidationService } from "./diagnostic/capacity/capacity-validation.service";
   ```

3. **Internal Service Updates**: Only 3 files need import path changes
   - All in `unified-appointment` directory
   - Simple path change: `"../capacity-service"` → `"../capacity/capacity-orchestrator.service"`

4. **API Routes**: No changes needed
   - Import from `@healthai/services` (barrel export)
   - Barrel export alias handles the mapping

## Validation Plan

### Pre-Refactoring:

1. ✅ Document all method signatures
2. ✅ Identify all dependent services
3. ✅ Map all API routes
4. ✅ Verify no transactions to preserve

### During Refactoring:

1. Create specialized services with exact method signatures
2. Create orchestrator that delegates to specialized services
3. Update barrel export with alias
4. Update 3 internal service imports

### Post-Refactoring:

1. Verify TypeScript compilation
2. Test all API routes
3. Test appointment creation/scheduling/cancellation flows
4. Verify capacity reservation/release logic
5. Test smart generation with holidays and staff adjustment

## Concurrent Access Considerations

### Atomic Operations:

- `reserveCapacity()` uses Prisma's `{ increment: 1 }` and `{ decrement: capacityWeight }`
- `recordWalkin()` uses Prisma's `{ increment: 1 }` and `{ decrement: capacityWeight }`
- `releaseCapacity()` uses Prisma's `{ decrement: 1 }` and `{ increment: capacityWeight }`

**Critical**: These atomic operations MUST be preserved in refactored services to maintain concurrency safety.

## Testing Requirements

### Unit Tests:

1. Capacity block CRUD operations
2. Capacity reservation logic
3. Smart generation with holidays
4. Smart generation with staff adjustment
5. Break creation logic
6. Validation logic

### Integration Tests:

1. Appointment creation with capacity reservation
2. Appointment cancellation with capacity release
3. Walk-in recording
4. Smart generation end-to-end
5. Break creation end-to-end

### API Tests:

1. GET /api/capacity (list)
2. POST /api/capacity (create with smart generation)
3. GET /api/capacity/available (availability)
4. GET /api/capacity/utilization (metrics)

## Rollback Plan

If issues arise:

1. Revert barrel export change
2. Revert 3 internal service import changes
3. Restore original `capacity-service.ts` from git
4. All API routes continue working (no changes made)

## Success Criteria

- [ ] All 7 files created
- [ ] All files under 500 lines (target: under 300)
- [ ] TypeScript compiles without errors
- [ ] All 3 internal services updated
- [ ] Barrel export updated with alias
- [ ] Original file deleted
- [ ] All API routes work unchanged
- [ ] Appointment booking/cancellation works
- [ ] Smart generation works with holidays and staff
- [ ] Atomic operations preserved
- [ ] No broken imports

## Timeline Estimate

- **Analysis**: 1 hour ✅ (complete)
- **Refactoring Plan**: 30 minutes (next)
- **Implementation**: 4-5 hours
  - Utils + Validation: 1 hour
  - Block Service: 1 hour
  - Reservation Service: 1 hour
  - Generation Service: 1.5 hours
  - Break Service: 30 minutes
  - Orchestrator: 30 minutes
- **Testing**: 1 hour
- **Cleanup**: 30 minutes

**Total**: ~7-8 hours for complete refactoring
