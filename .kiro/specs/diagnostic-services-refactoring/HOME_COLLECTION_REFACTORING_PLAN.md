# Home Collection Service - Detailed Refactoring Plan

## Executive Summary

**Objective**: Refactor `home-collection-service.ts` (1,852 lines) into 7 focused files
**Strategy**: Facade pattern with specialized services
**Impact**: Zero breaking changes (barrel export alias)
**Timeline**: 7 implementation steps + validation

## File Structure

```
packages/services/src/diagnostic/
├── home-collection/
│   ├── home-collection-orchestrator.service.ts    (~250 lines)
│   ├── home-collection-slot.service.ts            (~300 lines)
│   ├── home-collection-appointment.service.ts     (~350 lines)
│   ├── home-collection-route.service.ts           (~200 lines)
│   ├── home-collection-sample.service.ts          (~280 lines)
│   ├── home-collection-metrics.service.ts         (~300 lines)
│   └── home-collection-utils.ts                   (~100 lines)
└── home-collection-service.ts (DELETE after refactoring)
```

## Detailed Method Distribution

### Service 1: HomeCollectionSlotService (~300 lines)

**File**: `home-collection-slot.service.ts`
**Responsibility**: Slot CRUD and availability management

#### Methods (9 total):

1. **getAvailableSlots** (~50 lines)
   - Query slots for area/date
   - Filter by availability
   - Return formatted availability info

2. **checkAvailability** (~15 lines)
   - Simple availability check
   - Delegates to getAvailableSlots

3. **bookSlot** (~30 lines)
   - Validate slot exists
   - Check capacity
   - Increment bookedCount

4. **releaseSlot** (~20 lines)
   - Decrement bookedCount
   - Simple update operation

5. **createSlots** (~60 lines)
   - Validate no duplicates
   - Bulk create slots
   - Return created slots

6. **bulkGenerateSlots** (~110 lines)
   - Generate slots for date range
   - Handle multiple areas/time windows
   - Skip duplicates gracefully

7. **findSlotById** (~20 lines)
   - Find single slot by ID
   - Consolidates findById + findSlotById

8. **updateSlot** (~30 lines)
   - Update slot properties
   - Validation logic

9. **findSlots** (~120 lines)
   - Advanced filtering
   - Status calculation
   - Capacity threshold filtering

#### Interfaces to Include:

```typescript
export interface HomeCollectionAvailability {
  id: string;
  areaCode: string;
  areaName: string;
  timeWindow: string;
  maxCollections: number;
  bookedCount: number;
  availableSlots: number;
  isAvailable: boolean;
}

export interface HomeCollectionSlotCreateInput {
  areaCode: string;
  areaName: string;
  date: Date;
  timeWindow: string;
  maxCollections: number;
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes.HomeCollectionSlot`
- Utility functions from `home-collection-utils.ts`

---

### Service 2: HomeCollectionAppointmentService (~350 lines)

**File**: `home-collection-appointment.service.ts`
**Responsibility**: Appointment queries and management

#### Methods (4 total):

1. **getAppointments** (~200 lines)
   - Complex filtering (date, area, status, phlebotomist, route, patient search)
   - Pagination support
   - Join with patient, slot, lab order
   - Return formatted appointments

2. **getAppointmentForNotification** (~40 lines)
   - Get appointment with patient + slot details
   - Used for notification context
   - Simple query with includes

3. **assignPhlebotomist** (~100 lines)
   - **TRANSACTION**: Update slots + lab orders atomically
   - Validate user exists and is active
   - Validate appointments exist
   - Update homeCollectionSlot.phlebotomistId
   - Update labOrder.phlebotomistId

4. **updateCollectionStatus** (~200 lines)
   - **TRANSACTION**: Update appointment + lab order + slot
   - Validate state transitions
   - Handle status-specific logic (collected, cancelled)
   - Auto-complete routes when all appointments terminal
   - Complex business rules

#### Interfaces to Include:

```typescript
export interface AppointmentWithDetails {
  id: string;
  appointmentNumber: string;
  appointmentDate: Date;
  appointmentTime: string;
  bookingType: string;
  status: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  collectionAddress: string | null;
  collectionPincode: string | null;
  collectionLandmark: string | null;
  homeCollectionSlot: {
    id: string;
    areaCode: string;
    areaName: string;
    timeWindow: string;
    routeId: string | null;
    phlebotomistId: string | null;
    routeStatus: string;
  } | null;
  labOrder?: {
    id: string;
    orderNumber: string;
    barcodeNumber: string | null;
    status: string;
    phlebotomistId: string | null;
    routeId: string | null;
    items: Array<{ name: string }>;
  };
}

export interface AppointmentFilters {
  date?: Date;
  dateRange?: { start: Date; end: Date };
  areaCode?: string;
  status?: string;
  phlebotomistId?: string;
  routeId?: string;
  patientSearch?: string;
  page?: number;
  pageSize?: number;
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes.Appointment`
- Utility functions from `home-collection-utils.ts`

#### Critical Notes:

- **assignPhlebotomist**: MUST use transaction for atomicity
- **updateCollectionStatus**: MUST preserve state machine logic exactly

---

### Service 3: HomeCollectionRouteService (~200 lines)

**File**: `home-collection-route.service.ts`
**Responsibility**: Route creation and optimization

#### Methods (1 total):

1. **createRoute** (~180 lines)
   - **TRANSACTION**: Update slots + lab orders atomically
   - Validate user exists and is active
   - Validate appointments exist and have slots
   - Validate all appointments share area code + time window
   - Generate unique routeId
   - Calculate estimated start/end times
   - Update homeCollectionSlot with routeId, status, times
   - Update labOrder with routeId
   - Return route details with appointments

#### Return Type:

```typescript
{
  routeId: string;
  appointments: AppointmentWithDetails[];
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `HomeCollectionAppointmentService.getAppointments` (for fetching updated appointments)
- Utility functions from `home-collection-utils.ts`

#### Critical Notes:

- **MUST use transaction** for atomicity
- **MUST validate** area code + time window consistency
- **MUST calculate** estimated times correctly

---

### Service 4: HomeCollectionSampleService (~280 lines)

**File**: `home-collection-sample.service.ts`
**Responsibility**: Sample submission and tracking

#### Methods (4 total):

1. **submitSamples** (~110 lines)
   - **TRANSACTION**: Update lab orders atomically
   - Validate lab orders exist
   - Validate all have barcodes
   - Update labOrder status to "sample_submitted"
   - Set sampleSubmittedAt timestamp
   - Return submission result

2. **receiveSample** (~140 lines)
   - **TRANSACTION**: Update lab order atomically
   - Validate barcode exists
   - Validate sample is submitted (not already received)
   - Update labOrder status to "sample_received"
   - Set sampleReceivedAt timestamp
   - Return receipt result

3. **getPendingSamples** (~60 lines)
   - Query lab orders with status "collected"
   - Filter by phlebotomistId
   - Where sampleSubmittedAt IS NULL
   - Return pending samples

4. **getSubmittedSamples** (~70 lines)
   - Query lab orders with status "sample_submitted"
   - Where sampleReceivedAt IS NULL
   - Return submitted samples

#### Return Types:

```typescript
// submitSamples
{
  submittedCount: number;
  submittedAt: Date;
}

// receiveSample
{
  labOrderId: string;
  barcodeNumber: string;
  receivedAt: Date;
  receivedBy: string;
}

// getPendingSamples / getSubmittedSamples
Array<{
  id: string;
  orderNumber: string;
  barcodeNumber: string;
  patientName: string;
  // ... other fields
}>;
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes.LabOrder`

#### Critical Notes:

- **submitSamples**: MUST use transaction
- **receiveSample**: MUST use transaction
- **MUST validate** barcode requirements

---

### Service 5: HomeCollectionMetricsService (~300 lines)

**File**: `home-collection-metrics.service.ts`
**Responsibility**: Analytics and reporting

#### Methods (1 total):

1. **getMetrics** (~280 lines)
   - Validate date range provided
   - Query appointments with filters
   - Calculate total/completed/cancelled counts
   - Calculate cancellation rate
   - Calculate average collections per route
   - Calculate average time per collection
   - Calculate phlebotomist performance
   - Calculate status breakdown
   - Calculate area breakdown
   - Return comprehensive metrics

#### Interfaces to Include:

```typescript
export interface MetricsFilters {
  dateRange: { start: Date; end: Date };
  areaCode?: string;
  phlebotomistId?: string;
}

export interface CollectionMetrics {
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    completed: number;
    cancelled: number;
  };
  areaBreakdown: Array<{
    areaCode: string;
    areaName: string;
    totalCollections: number;
    completedCollections: number;
  }>;
}
```

#### Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- Complex aggregation queries

#### Critical Notes:

- **Complex aggregations**: Multiple queries and calculations
- **Performance**: Consider query optimization

---

### Service 6: HomeCollectionOrchestratorService (~250 lines)

**File**: `home-collection-orchestrator.service.ts`
**Responsibility**: Facade maintaining original API

#### Methods (22 total - all original methods):

**Simple Delegation** (delegates directly to specialized service):

1. getAvailableSlots → HomeCollectionSlotService
2. checkAvailability → HomeCollectionSlotService
3. bookSlot → HomeCollectionSlotService
4. releaseSlot → HomeCollectionSlotService
5. createSlots → HomeCollectionSlotService
6. findById → HomeCollectionSlotService.findSlotById
7. findSlots → HomeCollectionSlotService
8. bulkGenerateSlots → HomeCollectionSlotService
9. findSlotById → HomeCollectionSlotService
10. updateSlot → HomeCollectionSlotService
11. getAppointments → HomeCollectionAppointmentService
12. getAppointmentForNotification → HomeCollectionAppointmentService
13. assignPhlebotomist → HomeCollectionAppointmentService
14. updateCollectionStatus → HomeCollectionAppointmentService
15. createRoute → HomeCollectionRouteService
16. submitSamples → HomeCollectionSampleService
17. receiveSample → HomeCollectionSampleService
18. getPendingSamples → HomeCollectionSampleService
19. getSubmittedSamples → HomeCollectionSampleService
20. getMetrics → HomeCollectionMetricsService

**Helper Methods** (may need coordination): 21. getUserForNotification → Query user directly (simple) 22. getUserForNotification → Query user directly (simple)

#### Structure:

```typescript
import { HomeCollectionSlotService } from "./home-collection-slot.service";
import { HomeCollectionAppointmentService } from "./home-collection-appointment.service";
import { HomeCollectionRouteService } from "./home-collection-route.service";
import { HomeCollectionSampleService } from "./home-collection-sample.service";
import { HomeCollectionMetricsService } from "./home-collection-metrics.service";
import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * Orchestrator service for home collection operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionOrchestratorService {
  // All 22 methods as simple facades
  static async getAvailableSlots(...args) {
    return HomeCollectionSlotService.getAvailableSlots(...args);
  }

  // ... etc for all methods
}
```

#### Dependencies:

- All 5 specialized services
- `getDiagnosticTenantContext` (for getUserForNotification)

#### Critical Notes:

- **Preserve signatures**: All method signatures must match original exactly
- **Simple delegation**: Most methods are one-line delegates
- **No business logic**: Orchestrator should not contain business logic

---

### Utility File: home-collection-utils.ts (~100 lines)

**File**: `home-collection-utils.ts`
**Responsibility**: Shared helper functions

#### Functions:

1. **calculateBookingPercentage** (~10 lines)

   ```typescript
   export function calculateBookingPercentage(
     bookedCount: number,
     maxCollections: number,
   ): number {
     return maxCollections > 0 ? (bookedCount / maxCollections) * 100 : 0;
   }
   ```

2. **parseTimeWindow** (~15 lines)

   ```typescript
   export function parseTimeWindow(timeWindow: string): {
     startHours: number;
     startMinutes: number;
     endHours: number;
     endMinutes: number;
   } {
     const [startStr, endStr] = timeWindow.split("-");
     const [startHours, startMinutes] = startStr.trim().split(":").map(Number);
     const [endHours, endMinutes] = endStr.trim().split(":").map(Number);
     return { startHours, startMinutes, endHours, endMinutes };
   }
   ```

3. **normalizeToStartOfDay** (~10 lines)

   ```typescript
   export function normalizeToStartOfDay(date: Date): Date {
     const normalized = new Date(date);
     normalized.setHours(0, 0, 0, 0);
     return normalized;
   }
   ```

4. **normalizeToEndOfDay** (~10 lines)

   ```typescript
   export function normalizeToEndOfDay(date: Date): Date {
     const normalized = new Date(date);
     normalized.setHours(23, 59, 59, 999);
     return normalized;
   }
   ```

5. **validateStateTransition** (~30 lines)

   ```typescript
   export function validateStateTransition(
     currentStatus: string,
     newStatus: string,
   ): { valid: boolean; allowedStatuses: string[] } {
     const validTransitions: Record<string, string[]> = {
       scheduled: ["en_route", "cancelled"],
       en_route: ["collected", "cancelled"],
       collected: ["completed", "cancelled"],
       completed: [],
       cancelled: [],
     };

     const allowedStatuses = validTransitions[currentStatus] || [];
     return {
       valid: allowedStatuses.includes(newStatus),
       allowedStatuses,
     };
   }
   ```

6. **calculateRouteTime** (~25 lines)
   ```typescript
   export function calculateRouteTime(
     appointmentCount: number,
     minutesPerCollection: number = 30,
     travelTimeMinutes: number = 15,
   ): number {
     return (
       appointmentCount * minutesPerCollection +
       (appointmentCount - 1) * travelTimeMinutes
     );
   }
   ```

#### Dependencies:

- None (pure functions)

---

## Implementation Order

### Step 1: Create Directory Structure

```bash
mkdir -p packages/services/src/diagnostic/home-collection
```

### Step 2: Create Utility File

- Create `home-collection-utils.ts`
- Extract and implement utility functions
- No dependencies on other services

### Step 3: Create Specialized Services (in order)

1. **HomeCollectionSlotService** (no dependencies on other home collection services)
2. **HomeCollectionSampleService** (no dependencies on other home collection services)
3. **HomeCollectionMetricsService** (no dependencies on other home collection services)
4. **HomeCollectionAppointmentService** (no dependencies on other home collection services)
5. **HomeCollectionRouteService** (depends on HomeCollectionAppointmentService)

### Step 4: Create Orchestrator

- Create `HomeCollectionOrchestratorService`
- Import all specialized services
- Implement all 22 methods as facades

### Step 5: Update Barrel Export

Update `packages/services/src/diagnostic/index.ts`:

```typescript
// Export orchestrator with original name (zero breaking changes)
export { HomeCollectionOrchestratorService as HomeCollectionService } from "./home-collection/home-collection-orchestrator.service";

// Also export specialized services for direct access
export { HomeCollectionSlotService } from "./home-collection/home-collection-slot.service";
export { HomeCollectionAppointmentService } from "./home-collection/home-collection-appointment.service";
export { HomeCollectionRouteService } from "./home-collection/home-collection-route.service";
export { HomeCollectionSampleService } from "./home-collection/home-collection-sample.service";
export { HomeCollectionMetricsService } from "./home-collection/home-collection-metrics.service";

// Export types
export type {
  HomeCollectionAvailability,
  HomeCollectionSlotCreateInput,
  AppointmentWithDetails,
  AppointmentFilters,
  MetricsFilters,
  CollectionMetrics,
} from "./home-collection/home-collection-orchestrator.service";
```

### Step 6: Delete Original File

```bash
rm packages/services/src/diagnostic/home-collection-service.ts
```

### Step 7: Verify

- Run TypeScript compilation: `npm run build`
- Verify no broken imports
- Run tests: `npm test`

---

## Estimated File Sizes

| File                                    | Estimated Lines | Status               |
| --------------------------------------- | --------------- | -------------------- |
| home-collection-slot.service.ts         | 300             | ✅ Target            |
| home-collection-appointment.service.ts  | 350             | ✅ Target            |
| home-collection-route.service.ts        | 200             | ✅ Target            |
| home-collection-sample.service.ts       | 280             | ✅ Target            |
| home-collection-metrics.service.ts      | 300             | ✅ Target            |
| home-collection-orchestrator.service.ts | 250             | ✅ Target            |
| home-collection-utils.ts                | 100             | ✅ Target            |
| **Total**                               | **1,780**       | ✅ vs 1,852 original |
| **Average per file**                    | **254**         | ✅ Well under 400    |
| **Max file size**                       | **350**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 400 lines ✅

---

## Risk Mitigation

### High-Risk Areas

1. **Transaction Boundaries**
   - **Risk**: Breaking atomicity
   - **Mitigation**: Copy exact transaction code, test thoroughly

2. **State Machine Logic**
   - **Risk**: Breaking state transitions
   - **Mitigation**: Extract validation to utility, preserve exact logic

3. **Complex Queries**
   - **Risk**: Breaking filtering logic
   - **Mitigation**: Copy exact WHERE clauses, test with existing tests

### Testing Strategy

1. **Existing Tests**: All 70 existing test cases must pass unchanged
2. **Manual Testing**: Test each API route after refactoring
3. **Transaction Testing**: Verify atomicity with rollback scenarios

---

## Success Criteria

- [ ] All 7 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] TypeScript compiles without errors
- [ ] All 70 existing tests pass
- [ ] All 13 API routes work unchanged
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated

---

## Timeline Estimate

- **Step 1-2** (Setup + Utils): 30 minutes
- **Step 3** (5 Specialized Services): 3-4 hours
- **Step 4** (Orchestrator): 1 hour
- **Step 5-7** (Cleanup + Verify): 30 minutes

**Total**: ~5-6 hours for complete refactoring

---

## Next Steps

1. ✅ Refactoring plan complete
2. ⏭️ Present for approval (Task 2.4)
3. ⏭️ Begin implementation (Task 3)
