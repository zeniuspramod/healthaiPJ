# Task 20.1 Analysis: POST /api/appointments

## Current Implementation Analysis

### Location

`apps/diagnostic-center/app/api/appointments/route.ts`

### Current State

The POST /api/appointments endpoint is **PARTIALLY** using the service layer:

#### ✅ What's Already Using Services:

1. **Patient Creation**: Uses `PatientService.createPatient()` for new patients
2. **Appointment Creation**: Uses `UnifiedAppointmentService.createAppointment()` for the main appointment
3. **Tenant Config**: Uses `TenantConfigService.getConfig()` for tenant name retrieval

#### ❌ Raw Database Queries Found:

**NONE** - The endpoint does not contain any direct Prisma client calls.

### Service Method Analysis

The `UnifiedAppointmentService.createAppointment()` method:

- ✅ Accepts tenant context (tenantId)
- ✅ Uses `getDiagnosticTenantContext()` for database access
- ✅ Uses transactions for capacity management
- ✅ Creates lab orders via `LabOrderService.createOrder()`
- ✅ Handles capacity reservation via `CapacityService.reserveCapacity()`
- ✅ Handles home collection slots via `HomeCollectionService.bookSlot()`
- ✅ Uses ONLY fields from Prisma schema
- ✅ Includes proper error handling

### API Route Structure Analysis

Comparing against `api-template.ts`:

#### ✅ Compliant Sections:

1. **Authentication**: Present and correct
2. **Service Layer Usage**: All database operations through services
3. **Error Handling**: Present with try-catch
4. **Rate Limiting**: Exported with `withRateLimit`

#### ❌ Non-Compliant Sections:

1. **Missing Validation Schemas**: No Zod schema for request body validation
2. **Missing Type Definitions**: No explicit type definitions for request/response
3. **Missing JSDoc Comments**: Handler function lacks comprehensive JSDoc
4. **Structure**: Does not follow the 5-section template structure:
   - Section 1: Validation Schemas (MISSING)
   - Section 2: Type Definitions (MISSING)
   - Section 3: Handler Function (PRESENT but incomplete)
   - Section 4: Exports (PRESENT)
   - Section 5: Missing proper documentation

5. **Handler Steps**: Does not follow the 5-step handler pattern:
   - Step 1: Authentication ✅
   - Step 2: Extract and Validate Input ❌ (no validation)
   - Step 3: Call Service Layer ✅
   - Step 4: Return Response ✅
   - Step 5: Error Handling ✅ (but not structured)

### Request Schema

Current request body structure:

```typescript
{
  patient: {
    id?: string,
    firstName: string,
    lastName: string,
    phone: string,
    gender: string,
    dateOfBirth: string,
    email?: string,
    addressLine1?: string,
    address?: string,
    city?: string,
    state?: string,
    pincode?: string
  },
  tests: Array<{
    id: string,
    price: number
  }>,
  slot: {
    date: string,
    startTime?: string,
    timeWindow?: string,
    capacityBlockId?: string
  },
  payment?: {
    amount: number,
    method: string
  },
  bookingType?: "scheduled" | "walk_in" | "home_collection",
  collectionAddress?: string,
  collectionPincode?: string,
  collectionLandmark?: string,
  homeCollectionSlotId?: string,
  appointmentType?: string
}
```

### Response Schema

Current response structure:

```typescript
{
  success: boolean,
  appointmentId: string,
  appointmentNumber: string,
  patientId: string
}
```

### Impacted Pages

1. **Appointment Creation Flow** (`apps/diagnostic-center/app/dashboard/appointments/page.tsx`)
   - Staff creating appointments for patients
   - Walk-in patient registration
   - Scheduled appointment booking
   - Home collection appointment booking

2. **Patient Registration** (if patient doesn't exist)
   - New patient creation during appointment booking

### Socket.IO Events

The endpoint emits two events:

1. `SocketEvents.emitAppointmentCreated(tenantId, appointment)`
2. `SocketEvents.emitPatientCreated(tenantId, {...})`

These must be preserved in the refactored version.

## Requirements Validation

### Requirement 4.1 (Appointments API Refactoring)

- ✅ Already using `UnifiedAppointmentService.createAppointment()`
- ❌ Not following template structure

### Requirement 6.1 (Template Compliance)

- ❌ Does not follow `api-template.ts` structure
- ❌ Missing validation schemas
- ❌ Missing type definitions
- ❌ Missing comprehensive JSDoc

## Changes Needed

### 1. API Route Refactoring

- Add Zod validation schemas for request body
- Add type definitions for request/response
- Restructure to follow 5-section template
- Add comprehensive JSDoc comments
- Follow 5-step handler pattern
- Preserve Socket.IO event emissions

### 2. Service Method Enhancement

- ✅ Service method is already complete and compliant
- ✅ No changes needed to `UnifiedAppointmentService.createAppointment()`

### 3. Behavior Preservation

- Maintain exact request/response schemas
- Preserve all validation logic
- Preserve Socket.IO event emissions
- Preserve error handling behavior
- Support both lab order and imaging order appointments (already supported)

## Conclusion

The POST /api/appointments endpoint is **MOSTLY COMPLIANT** but needs **TEMPLATE STRUCTURE IMPROVEMENTS**:

1. **No raw database queries** - All operations use service layer ✅
2. **Service method is complete** - No changes needed ✅
3. **API route needs restructuring** - Must follow template ❌
4. **Missing validation** - Need Zod schemas ❌
5. **Missing documentation** - Need JSDoc comments ❌

**Recommendation**: Refactor the API route to follow the template structure while preserving all existing functionality and Socket.IO events.
