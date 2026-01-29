# Slot Services Usage Analysis

## Executive Summary

The diagnostic portal has **4 slot-related services** in `packages/services/src/diagnostic/`:

1. `appointment-service.ts` (Old/Legacy)
2. `slot-template-service.ts`
3. `slot-management-service.ts`
4. `slot-generation-service.ts`

**Finding:** None of these services are directly used by any API routes in the diagnostic portal. The portal uses `UnifiedAppointmentService` and `HomeCollectionService` instead.

---

## Service Analysis

### 1. AppointmentService (Legacy)

**File:** `packages/services/src/diagnostic/appointment-service.ts`
**Export:** `DiagnosticAppointmentService` (from `packages/services/src/index.ts`)

**Status:** ❌ **NOT USED**

- No API routes import this service
- Replaced by `UnifiedAppointmentService`

**Current Usage:**

- All appointment APIs use `UnifiedAppointmentService` instead
- Found in 9 API routes:
  - `/api/appointments/route.ts`
  - `/api/appointments/[id]/route.ts`
  - `/api/appointments/[id]/confirm/route.ts`
  - `/api/appointments/[id]/reschedule/route.ts`
  - `/api/appointments/[id]/payment/route.ts`
  - `/api/appointments/[id]/check-in/route.ts`
  - `/api/appointments/[id]/cancel/route.ts`
  - `/api/appointments/available-slots/route.ts`
  - `/api/queue/register/route.ts`

---

### 2. SlotTemplateService

**File:** `packages/services/src/diagnostic/slot-template-service.ts`
**Export:** `SlotTemplateService` (from `packages/services/src/index.ts`)

**Purpose:**

- Create and manage slot templates
- Define time ranges, days of week, duration, buffer time
- Auto-generate slots based on templates

**Status:** ❌ **NOT USED**

- No API routes import this service
- No components use this service
- Exported but unused

**Dependencies:**

- Used by `SlotGenerationService` internally

**Potential Use Case:**

- Could be used for creating reusable appointment slot templates
- Useful for standardizing clinic hours across different service types

---

### 3. SlotManagementService

**File:** `packages/services/src/diagnostic/slot-management-service.ts`
**Export:** `SlotManagementService` (from `packages/services/src/index.ts`)

**Purpose:**

- Dynamic slot generation based on test requirements
- Machine availability management
- Test duration and fasting requirements

**Status:** ❌ **NOT USED**

- No API routes import this service
- No components use this service
- Exported but unused

**Potential Use Case:**

- Could be used for intelligent slot allocation based on test complexity
- Useful for equipment/machine scheduling

---

### 4. SlotGenerationService

**File:** `packages/services/src/diagnostic/slot-generation-service.ts`
**Export:** `SlotGenerationService` (from `packages/services/src/index.ts`)

**Purpose:**

- Generate slots from user schedules
- Respect holidays and user availability
- Bulk slot creation for date ranges

**Status:** ❌ **NOT USED**

- No API routes import this service
- No components use this service
- Exported but unused

**Dependencies:**

- Uses `HolidayService`
- Uses `UserScheduleService`
- Uses `SlotTemplateService`

**Potential Use Case:**

- Could be used for automated slot generation based on staff schedules
- Useful for bulk slot creation

---

## Current Slot Management Approach

The diagnostic portal currently uses **two different approaches** for slot management:

### 1. Clinic Appointments (Capacity-Based)

**Service:** `CapacityService`
**Used By:** `UnifiedAppointmentService`

**Approach:**

- Uses `CapacityBlock` model
- Manual capacity block creation
- No automated slot generation
- Direct capacity allocation

**API Routes:**

- `/api/capacity/*` - Capacity block management
- `/api/appointments/*` - Uses capacity blocks for scheduling

### 2. Home Collection Appointments (Slot-Based)

**Service:** `HomeCollectionService`

**Approach:**

- Uses `HomeCollectionSlot` model
- Manual slot creation via bulk API
- Time window-based scheduling
- Area/pincode-based filtering

**API Routes:**

- `/api/home-collection/slots` - List slots
- `/api/home-collection/slots/[id]` - Update slot
- `/api/home-collection/slots/bulk` - Bulk create slots

---

## Recommendations

### Option 1: Remove Unused Services (Recommended)

**Pros:**

- Reduces codebase complexity
- Eliminates maintenance burden
- Clearer architecture

**Cons:**

- Loses potential functionality
- Would need to rebuild if needed later

**Action Items:**

1. Archive services to a separate branch
2. Remove from `packages/services/src/index.ts`
3. Delete service files
4. Update documentation

### Option 2: Integrate Slot Services

**Pros:**

- Automated slot generation
- Template-based scheduling
- More sophisticated slot management

**Cons:**

- Requires significant refactoring
- May not align with current capacity-based approach
- Additional complexity

**Action Items:**

1. Create API routes for slot templates
2. Integrate `SlotGenerationService` with `CapacityService`
3. Build UI for template management
4. Migrate from manual capacity blocks to automated slots

### Option 3: Keep as-is (Not Recommended)

**Pros:**

- No immediate work required

**Cons:**

- Dead code in codebase
- Confusing for developers
- Maintenance burden

---

## Migration Path (If Integrating)

If you decide to integrate the slot services, here's a suggested path:

### Phase 1: Slot Templates

1. Create API routes for `SlotTemplateService`
2. Build UI for template management
3. Allow staff to define reusable templates

### Phase 2: Automated Generation

1. Integrate `SlotGenerationService`
2. Create scheduled job for slot generation
3. Generate slots based on templates and staff schedules

### Phase 3: Capacity Migration

1. Migrate from `CapacityBlock` to generated slots
2. Update `UnifiedAppointmentService` to use slots
3. Deprecate manual capacity block creation

### Phase 4: Cleanup

1. Remove old `CapacityService` (if fully replaced)
2. Update documentation
3. Train staff on new system

---

## Conclusion

**Current State:**

- 4 slot-related services exist but are **NOT USED**
- Portal uses `UnifiedAppointmentService` + `CapacityService` for clinic appointments
- Portal uses `HomeCollectionService` for home collection appointments

**Recommendation:**

- **Remove unused services** unless there's a plan to integrate them
- If keeping, create a clear roadmap for integration
- Document the decision in ADR (Architecture Decision Record)

**Next Steps:**

1. Decide: Remove or Integrate?
2. If Remove: Archive and delete
3. If Integrate: Create detailed implementation plan
4. Update architecture documentation
