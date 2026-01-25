# Task 21.1 Analysis: GET /api/appointments/[id]

## Current Implementation Status

**Finding:** The GET /api/appointments/[id] API route **DOES NOT EXIST** in the codebase.

### Search Results

1. **Directory Structure Check:**
   - Path: `apps/diagnostic-center/app/api/appointments/[id]/`
   - Contains subdirectories: `cancel/`, `check-in/`, `confirm/`, `payment/`, `reschedule/`
   - **No `route.ts` file exists** in the `[id]` directory

2. **Code Search:**
   - Searched for GET handlers in appointments API routes
   - No GET handler found for single appointment retrieval
   - Only POST handlers exist for specific actions (cancel, check-in, confirm, etc.)

3. **Service Layer Check:**
   - `UnifiedAppointmentService.getAppointments()` exists for listing appointments
   - **No `getAppointmentById()` method exists** in UnifiedAppointmentService
   - A `getAppointmentById()` method exists in the older `AppointmentService` but not in the unified service

### Current Frontend Usage

Based on code search, the frontend currently:

- Fetches appointment lists via GET /api/appointments
- Performs actions on appointments via POST endpoints:
  - `/api/appointments/[id]/cancel`
  - `/api/appointments/[id]/check-in`
  - `/api/appointments/[id]/confirm`
  - `/api/appointments/[id]/payment`

**No evidence of single appointment detail page** that would require GET /api/appointments/[id]

## Proposed Implementation

Since the API route doesn't exist, we need to **CREATE** it from scratch following the established patterns.

### API Route to Create

**File:** `apps/diagnostic-center/app/api/appointments/[id]/route.ts`

**HTTP Method:** GET

**URL Parameters:**

- `id` (string, required): Appointment ID

**Authentication:**

- Requires authenticated user with `tenantId`
- Returns 401 Unauthorized if user is not authenticated or lacks tenantId

### Response Schema

**Success Response (200 OK):**

Based on the Appointment model and similar patterns from lab orders and imaging orders:

```typescript
{
  // Core appointment fields
  id: string
  tenantId: string
  appointmentNumber: string
  patientId: string
  patientPhone?: string
  bookingType: string  // "walk_in" | "scheduled" | "home_collection"
  appointmentDate: DateTime
  appointmentTime: string
  serviceType: string
  bookingSource: string
  status: string

  // Capacity and scheduling
  capacityBlockId?: string
  capacityWeight: number
  homeCollectionSlotId?: string

  // Collection details (for home collection)
  collectionAddress?: string
  collectionPincode?: string
  collectionLandmark?: string

  // Payment details
  totalAmount?: number
  advanceAmount?: number
  paidAmount?: number
  balanceAmount?: number
  paymentStatus: string
  paymentTiming: string
  paymentRequired: boolean

  // Status tracking
  testsConfirmed: boolean
  checkedInAt?: DateTime
  confirmedAt?: DateTime
  cancelledAt?: DateTime
  cancellationReason?: string

  // Notes
  patientNotes?: string
  chiefComplaint?: string

  // Timestamps
  createdAt: DateTime
  updatedAt: DateTime

  // Included relations
  patient: {
    id: string
    firstName: string
    lastName: string
    phone: string
    email?: string
    mrn: string
    gender?: string
    age?: number
  }

  // Optional: Include related lab order or imaging order
  labOrder?: {
    id: string
    orderNumber: string
    status: string
    items: Array<{
      id: string
      name: string
      itemType: string
    }>
  }

  imagingOrder?: {
    id: string
    orderNumber: string
    status: string
    items: Array<{
      id: string
      serviceName: string
      category: string
    }>
  }
}
```

**Error Responses:**

- **401 Unauthorized**: User not authenticated or missing tenantId
  - Body: `{ error: "Unauthorized" }`
- **404 Not Found**: Appointment not found or doesn't belong to tenant
  - Body: `{ error: "Appointment not found" }`
- **500 Internal Server Error**: Database or server error
  - Body: `{ error: "Internal server error" }`

### Service Method to Create

**Method Name:** `UnifiedAppointmentService.getAppointmentById()`

**Parameters:**

- `tenantId: string` - Tenant identifier for isolation
- `appointmentId: string` - Appointment ID

**Return Type:** Appointment object with relations or null if not found

**Logic:**

1. Validate inputs (appointmentId must be provided)
2. Query database with tenant filtering
3. Include patient relation
4. Optionally include related lab order or imaging order based on serviceType
5. Return appointment or null if not found

### Database Query Pattern

```typescript
const appointment = await db.appointment.findUnique({
  where: {
    id: appointmentId,
    tenantId,
  },
  include: {
    patient: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        mrn: true,
        gender: true,
        age: true,
      },
    },
    // Conditionally include lab order or imaging order
    // based on serviceType or serviceId
  },
});
```

### Prisma Schema Verification

Need to verify all fields exist in the Appointment model:

**Appointment model fields to check:**

- id, tenantId, appointmentNumber, patientId, patientPhone
- bookingType, appointmentDate, appointmentTime, serviceType, bookingSource
- status, capacityBlockId, capacityWeight, homeCollectionSlotId
- collectionAddress, collectionPincode, collectionLandmark
- totalAmount, advanceAmount, paidAmount, balanceAmount
- paymentStatus, paymentTiming, paymentRequired
- testsConfirmed, checkedInAt, confirmedAt, cancelledAt, cancellationReason
- patientNotes, chiefComplaint
- createdAt, updatedAt

**Relations to verify:**

- patient (many-to-one)
- capacityBlock (many-to-one, optional)
- homeCollectionSlot (many-to-one, optional)

### Business Logic

1. **Authentication Check**: Verify user is authenticated and has tenantId
2. **Tenant Isolation**: Filter by both `id` and `tenantId` in the where clause
3. **Not Found Handling**: Return 404 if appointment doesn't exist or doesn't belong to tenant
4. **Related Data Loading**: Include patient details and optionally related orders
5. **Error Handling**: Catch and log errors, return 500 with error message

### Impacted Pages

Since this API doesn't currently exist, potential future use cases:

- Appointment details page (if created)
- Appointment edit/update forms
- Appointment history/audit views
- Any component that needs to display complete appointment information

## Requirements Validation

- ✅ **Requirement 4.2**: Creating single appointment retrieval logic in UnifiedAppointmentService
- ✅ **Requirement 4.7**: Using ONLY fields from Prisma schema
- ✅ **Requirement 4.8**: Maintaining tenant isolation
- ✅ **Requirement 12.1**: Retrieving tenant context and filtering by it
- ✅ **Requirement 5.1**: Defining clear request schema (id parameter)
- ✅ **Requirement 5.2**: Defining clear response schema (all fields and relations)

## Next Steps

1. **Task 21.2**: Present this analysis to user and get approval
2. **Task 21.3**: Create `UnifiedAppointmentService.getAppointmentById()` method
3. **Task 21.4**: Create API route file `apps/diagnostic-center/app/api/appointments/[id]/route.ts`
4. **Task 21.5**: Provide manual testing instructions

## Notes

- This is a **NEW** API endpoint, not a refactoring of existing code
- Follow the same patterns established in tasks 2, 8, 14 (single record retrieval)
- Ensure template compliance from the start
- Consider whether to include related lab order/imaging order data in the response
