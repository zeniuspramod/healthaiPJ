# User Schedule Service - Dependency Analysis

## Executive Summary

**Total Dependencies**: 3 files
**Impact Level**: LOW
**Breaking Change Risk**: LOW (with facade pattern)
**API Routes Affected**: 2 routes

## Dependency Map

### 1. Internal Service Dependencies

#### CapacityService (2 usages)

**File**: `packages/services/src/diagnostic/capacity-service.ts`
**Import Pattern**: Dynamic import
**Usage**:

```typescript
const { UserScheduleService } = await import("./user-schedule-service");
const schedules = await UserScheduleService.getActiveSchedulesForDate(
  tenantId,
  date,
);
```

**Methods Called**:

- `getActiveSchedulesForDate(tenantId, date)` - Line 847, 1083

**Purpose**:

- CapacityService uses UserScheduleService to adjust capacity based on staff availability
- Gets active schedules for a date to calculate available staff

**Impact**:

- Dynamic import allows circular dependency
- Only uses one method (getActiveSchedulesForDate)
- Will need to update import path after refactoring

**Refactoring Action**:

```typescript
// Change from:
const { UserScheduleService } = await import("./user-schedule-service");

// To:
const { UserScheduleOrchestratorService: UserScheduleService } =
  await import("./user-schedule/user-schedule-orchestrator.service");
```

### 2. Barrel Export

#### packages/services/src/index.ts

**Current Export**:

```typescript
export { UserScheduleService } from "./diagnostic/user-schedule-service";
```

**Refactoring Action**:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { UserScheduleOrchestratorService as UserScheduleService } from "./diagnostic/user-schedule/user-schedule-orchestrator.service";

// Also export specialized services for direct access
export { UserScheduleValidationService } from "./diagnostic/user-schedule/user-schedule-validation.service";
export { UserScheduleCreationService } from "./diagnostic/user-schedule/user-schedule-creation.service";
export { UserScheduleQueryService } from "./diagnostic/user-schedule/user-schedule-query.service";
export { UserScheduleModificationService } from "./diagnostic/user-schedule/user-schedule-modification.service";
```

### 3. API Routes

#### Route 1: GET/POST /api/schedules/users

**File**: `apps/diagnostic-center/app/api/schedules/users/route.ts`
**Import**:

```typescript
import { UserScheduleService } from "@healthai/services";
```

**Methods Used**:

- `getActiveSchedulesForDate(tenantId, date)` - Line 127
- `findMany(tenantId, filters)` - Line 167
- `createRecurring(tenantId, userId, daysOfWeek, timeBlock, commonData)` - Line 372
- `create(tenantId, data)` - Line 392

**Impact**: NONE (barrel export maintains compatibility)

#### Route 2: PATCH/DELETE /api/schedules/users/[id]

**File**: `apps/diagnostic-center/app/api/schedules/users/[id]/route.ts`
**Import**:

```typescript
import { UserScheduleService } from "@healthai/services";
```

**Methods Used**:

- `update(tenantId, id, data)` - Line 143
- `hardDelete(tenantId, id)` - Line 249

**Impact**: NONE (barrel export maintains compatibility)

## External Dependencies (Imported by UserScheduleService)

### Database

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes` from `@healthai/database`

### No Other External Dependencies

- Service is self-contained
- No dependencies on other diagnostic services
- No third-party libraries

## Impact Assessment

### Low Impact Areas:

1. **API Routes** (2 routes)
   - No changes needed
   - Barrel export maintains compatibility
   - All methods remain accessible

2. **CapacityService** (1 service)
   - Only needs import path update
   - Uses single method (getActiveSchedulesForDate)
   - Dynamic import pattern already in place

### Zero Impact Areas:

1. **External Consumers**
   - All imports go through barrel export
   - Facade pattern maintains exact API
   - No breaking changes

## Refactoring Checklist

### Phase 1: Create New Structure

- [ ] Create `packages/services/src/diagnostic/user-schedule/` directory
- [ ] Create `user-schedule-utils.ts` (types + helpers)
- [ ] Create `user-schedule-validation.service.ts`
- [ ] Create `user-schedule-creation.service.ts`
- [ ] Create `user-schedule-query.service.ts`
- [ ] Create `user-schedule-modification.service.ts`
- [ ] Create `user-schedule-orchestrator.service.ts`

### Phase 2: Update Dependencies

- [ ] Update `packages/services/src/index.ts` barrel export
- [ ] Update `packages/services/src/diagnostic/capacity-service.ts` (2 locations)
  - Line 846: Update dynamic import
  - Line 1082: Update dynamic import

### Phase 3: Cleanup

- [ ] Delete `packages/services/src/diagnostic/user-schedule-service.ts`
- [ ] Verify TypeScript compilation
- [ ] Run tests

### Phase 4: Validation

- [ ] Test API route: GET /api/schedules/users
- [ ] Test API route: POST /api/schedules/users
- [ ] Test API route: PATCH /api/schedules/users/[id]
- [ ] Test API route: DELETE /api/schedules/users/[id]
- [ ] Test CapacityService integration

## Risk Assessment

### Low Risk:

- Only 3 files need updates
- Facade pattern prevents breaking changes
- Dynamic imports already in place
- Well-defined API surface

### Medium Risk:

- None identified

### High Risk:

- None identified

## Migration Strategy

### Option 1: Facade Pattern (Recommended)

**Approach**: Create orchestrator that maintains exact API
**Breaking Changes**: NONE
**Migration Effort**: LOW
**Timeline**: 1-2 hours

**Pros**:

- Zero breaking changes
- Gradual migration possible
- Backward compatible

**Cons**:

- Slight overhead from delegation
- Orchestrator adds ~100 lines

### Option 2: Direct Migration

**Approach**: Update all imports to use specialized services
**Breaking Changes**: ALL consumers
**Migration Effort**: MEDIUM
**Timeline**: 3-4 hours

**Pros**:

- No orchestrator overhead
- Direct access to specialized services

**Cons**:

- Breaking changes for all consumers
- Requires updating all imports
- Higher risk

**Recommendation**: Use Option 1 (Facade Pattern)

## Testing Strategy

### Unit Tests:

- Test each specialized service independently
- Test validation logic in isolation
- Test CRUD operations

### Integration Tests:

- Test orchestrator delegation
- Test API routes end-to-end
- Test CapacityService integration

### Regression Tests:

- Verify all existing functionality works
- Test deprecated methods still work
- Test edge cases (overlaps, breaks, priorities)

## Success Criteria

- [ ] All files under 500 lines
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] All API routes work unchanged
- [ ] CapacityService integration works
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated
- [ ] Internal service imports updated

## Timeline Estimate

- **Analysis**: 30 minutes (COMPLETE)
- **Create utils file**: 30 minutes
- **Create validation service**: 45 minutes
- **Create creation service**: 1 hour
- **Create query service**: 1 hour
- **Create modification service**: 45 minutes
- **Create orchestrator**: 30 minutes
- **Update dependencies**: 15 minutes
- **Testing**: 1 hour
- **Total**: ~6-7 hours

## Notes

- Service is well-structured and documented
- Clear domain boundaries make refactoring straightforward
- Validation logic is complex but self-contained
- Deprecated methods can be kept in orchestrator for backward compatibility
- Type definitions should be extracted to reduce file sizes
- No transaction issues identified (only 1 transaction, properly implemented)
