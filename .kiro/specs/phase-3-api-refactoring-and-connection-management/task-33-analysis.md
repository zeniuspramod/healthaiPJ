# Task 33 Analysis: Refactor POST /api/queue/register

## Current Implementation Analysis

### File Location

`apps/diagnostic-center/app/api/queue/register/route.ts`

### Current Behavior

**Purpose**: Register a walk-in patient with tests and payment, or check-in a scheduled appointment.

**Request Schema**:

```typescript
{
  patient: {
    id?: string,
    firstName: string,
    lastName: string,
    phone: string,
    gender: "male" | "female" | "other",
    dateOfBirth?: string | null,
    age?: string | number,
    email?: string | null,
    address?: string | null,
    addressLine1?: string,
    city?: string,
    state?: string,
    pincode?: string,
    aadharNumber?: string,
    abhaId?: string,
    whatsappConsent?: boolean,
    uhid?: string
  },
  tests: Array<{
    id: string,
    type: "TEST" | "PACKAGE" | "IMAGING",
    name: string,
    price: number,
    category?: string
  }>,
  payment?: {
    method: "CASH" | "UPI" | "CARD",
    amount: number,
    cashReceived?: number,
    changeGiven?: number,
    transactionId?: string,
    notes?: string
  },
  referringProviderId?: string,
  appointmentId?: string
}
```

**Response Schema**:

```typescript
{
  success: boolean,
  patientId: string,
  queueToken: string | null,
  labOrderId?: string,
  imagingOrderId?: string,
  labAppointmentNumber?: string,
  imagingAppointmentNumber?: string,
  receiptNumber?: string,
  appointmentId?: string
}
```

**Status Codes**:

- 200: Registration successful
- 400: Validation error or no capacity available
- 401: Unauthorized
- 404: Appointment not found (when appointmentId provided)
- 500: Server error

### Current Flow

The API handles two distinct scenarios:

#### Scenario 1: Scheduled Appointment Check-in (appointmentId provided)

1. Retrieve appointment by ID
2. Parse stored tests from appointment
3. Separate lab and imaging tests
4. Create lab order if lab tests exist
5. Create imaging order if imaging tests exist
6. Update appointment status to "in_progress"
7. Emit Socket.IO events
8. Create payment if provided
9. Return response with order IDs

#### Scenario 2: Walk-in Registration (no appointmentId)

1. Create patient if new (no patient.id)
2. Separate lab and imaging items
3. Find available capacity blocks for lab/imaging
4. Create lab appointment and order if lab items exist
5. Create imaging appointment and order if imaging items exist
6. Create payment record if payment provided
7. Emit Socket.IO events
8. Return response with order IDs and queue tokens

### Database Operations to Extract

**Direct Prisma Calls**:

1. `db.appointment.update()` - Update appointment status (line ~180)

**Service Layer Calls** (already using services):

- `UnifiedAppointmentService.getAppointmentById()`
- `UnifiedAppointmentService.createAppointment()`
- `LabOrderService.createOrder()`
- `LabOrderService.getMostRecentOrderForPatient()`
- `ImagingOrderService.createOrder()`
- `ImagingOrderService.getOrderById()`
- `PatientService.createPatient()`
- `PaymentService.createPayment()`
- `CapacityService.findAvailableCapacityBlock()`

### Key Business Logic

1. **Patient Creation**: Creates new patient if patient.id is empty or missing
2. **Test Separation**: Separates tests into lab (TEST/PACKAGE) and imaging (IMAGING) categories
3. **Capacity Management**: Finds available capacity blocks for appointments
4. **Order Creation**: Creates separate orders for lab and imaging tests
5. **Payment Processing**: Creates payment records linked to orders
6. **Appointment Status**: Updates appointment status for check-ins
7. **Socket Events**: Emits real-time events for queue updates
8. **Queue Token**: Returns queue token for patient tracking

### Validation Rules

- At least one test is required
- Patient first name, last name, phone, and gender are required
- Payment amount must be positive if provided
- Phone number must be at least 10 characters
- Email must be valid format if provided

### Error Conditions

1. **Unauthorized**: No user or tenantId
2. **Validation Error**: Invalid request body
3. **Appointment Not Found**: appointmentId provided but not found
4. **No Capacity Available**: No capacity blocks available for booking
5. **Server Error**: Any unexpected error

### Socket.IO Events Emitted

1. `appointmentCheckedIn` - When scheduled appointment is checked in
2. `labOrderCreated` - When lab order is created
3. `queueItemAdded` - When patient joins lab queue
4. `imagingOrderCreated` - When imaging order is created
5. `patientCreated` - When new patient is created

## Refactoring Strategy

### Service Method to Create

**Method**: `QueueService.registerPatient()`

**Location**: `packages/services/src/diagnostic/queue-service.ts`

**Parameters**:

```typescript
{
  tenantContext: TenantContext,
  data: {
    patient: PatientData,
    tests: TestItem[],
    payment?: PaymentData,
    referringProviderId?: string,
    appointmentId?: string,
    userId: string // For payment collectedBy
  }
}
```

**Return Type**:

```typescript
{
  success: boolean,
  patientId: string,
  queueToken: string | null,
  labOrderId?: string,
  imagingOrderId?: string,
  labAppointmentNumber?: string,
  imagingAppointmentNumber?: string,
  receiptNumber?: string,
  appointmentId?: string
}
```

### Implementation Approach

The service method will:

1. **Handle Appointment Check-in Path**:
   - Retrieve appointment
   - Parse stored tests
   - Create lab/imaging orders
   - Update appointment status using transaction
   - Create payment if provided

2. **Handle Walk-in Registration Path**:
   - Create patient if new
   - Separate lab and imaging items
   - Find capacity blocks
   - Create appointments and orders
   - Create payment record

3. **Use Existing Services**: Leverage existing service methods for patient, appointment, order, and payment operations

4. **Transaction Management**: Use transaction for appointment status update

5. **Return Structured Data**: Return all necessary IDs and tokens for API response

### API Route Changes

The API route will:

1. Keep authentication and validation
2. Replace all business logic with single `QueueService.registerPatient()` call
3. Keep Socket.IO event emissions (these are presentation layer concerns)
4. Maintain exact request/response schemas
5. Follow api-template.ts structure

### Notes

- This is a complex registration flow with multiple paths
- Socket.IO events should remain in API route (presentation layer)
- The service method will orchestrate multiple existing services
- Need to handle both appointment check-in and walk-in registration
- Must maintain exact behavior for capacity management
- Payment creation is optional based on payment data
- Queue token generation is handled by order services

## Requirements Mapping

- **Requirement 5.2**: Move patient registration logic to QueueService
- **Requirement 5.6**: Use transactions for multi-step operations
- **Requirement 5.8**: Maintain tenant isolation
- **Requirement 5.9**: Ensure data consistency
- **Requirement 6.1**: Preserve exact request schema
- **Requirement 6.2**: Preserve exact response schema
- **Requirement 8.1**: Eliminate raw DB queries from API route
- **Requirement 13.3**: Use transactions for registration with queue entry
- **Requirement 14.1**: Use only Prisma schema fields
- **Requirement 15.9**: Use transactions for queue operations
