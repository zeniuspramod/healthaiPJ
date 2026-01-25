# Task 22 Analysis: Refactor PUT /api/appointments/[id]

## Current Implementation Status

**FINDING: No general PUT /api/appointments/[id] endpoint exists**

### Investigation Summary

After thorough investigation of the appointments API routes, I found that:

1. **No PUT or PATCH handler exists** in `/api/appointments/[id]/route.ts`
2. **Only GET handler exists** in the main [id] route
3. **Specialized update endpoints exist** instead:
   - `/api/appointments/[id]/reschedule` - POST endpoint for rescheduling
   - `/api/appointments/[id]/cancel` - POST endpoint for cancellation
   - `/api/appointments/[id]/check-in` - POST endpoint for check-in
   - `/api/appointments/[id]/confirm` - POST endpoint for confirmation
   - `/api/appointments/[id]/payment` - POST endpoint for payment updates

### Current Route Structure

```
/api/appointments/
├── route.ts (GET list, POST create)
├── [id]/
│   ├── route.ts (GET single - already refactored)
│   ├── reschedule/route.ts (POST)
│   ├── cancel/route.ts (POST)
│   ├── check-in/route.ts (POST)
│   ├── confirm/route.ts (POST)
│   └── payment/route.ts (POST)
└── available-slots/route.ts (GET)
```

### Appointment Model Fields (from Prisma Schema)

The Appointment model includes these updatable fields:

- `appointmentDate`, `appointmentTime` - scheduling
- `capacityBlockId`, `capacityWeight` - capacity management
- `homeCollectionSlotId`, `collectionAddress`, `collectionLandmark`, `collectionPincode` - home collection
- `bookingType` - "scheduled", "walk_in", "home_collection"
- `serviceType`, `serviceId` - service classification
- `testsConfirmed`, `paymentRequired` - booking metadata
- `patientNotes` - patient notes
- `totalAmount`, `advanceAmount`, `paidAmount`, `balanceAmount` - payment tracking
- `paymentStatus`, `paymentTiming` - payment status
- `doctorId`, `technicianId` - provider assignment
- `status` - appointment status
- `chiefComplaint`, `clinicalNotes` - clinical notes
- `reminderSent`, `reminderSentAt` - reminder tracking

### Architecture Decision

The current architecture uses **specialized endpoints** for specific update operations rather than a general PUT endpoint. This is a valid REST API design pattern that:

1. **Provides better semantics** - Each endpoint has a clear, specific purpose
2. **Enables better validation** - Each endpoint validates only relevant fields
3. **Improves security** - Limits what can be updated through each endpoint
4. **Supports business workflows** - Each endpoint represents a business action

## Recommendation

**Option 1: Create a general PUT endpoint for administrative updates**

Create a new PUT /api/appointments/[id] endpoint that allows updating general appointment fields that don't have specialized endpoints:

- Patient notes
- Doctor/technician assignment
- Clinical notes
- Chief complaint
- Booking metadata (testsConfirmed, paymentRequired)

This would complement the existing specialized endpoints and provide flexibility for administrative updates.

**Option 2: Skip this task as the architecture is already optimal**

The current specialized endpoint architecture may already be sufficient. If there's no business need for a general update endpoint, we could skip this task.

**Option 3: Refactor existing specialized endpoints**

Review and refactor the existing specialized endpoints (reschedule, cancel, check-in, etc.) to ensure they all use UnifiedAppointmentService methods consistently.

## Request Schema (if implementing Option 1)

```typescript
interface UpdateAppointmentRequest {
  // Provider assignment
  doctorId?: string;
  technicianId?: string;

  // Clinical information
  chiefComplaint?: string;
  clinicalNotes?: string;

  // Patient notes
  patientNotes?: string;

  // Booking metadata
  testsConfirmed?: boolean;
  paymentRequired?: boolean;

  // Status (limited transitions)
  status?: "scheduled" | "confirmed";
}
```

## Response Schema (if implementing Option 1)

```typescript
interface UpdateAppointmentResponse {
  id: string;
  tenantId: string;
  appointmentNumber: string;
  patientId: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  // ... all appointment fields
  updatedAt: string;
}
```

## Database Queries to Extract (if implementing Option 1)

```typescript
// 1. Fetch appointment with tenant verification
const appointment = await prisma.appointment.findUnique({
  where: { id },
  include: {
    patient: true,
    doctor: true,
    technician: true,
  },
});

// 2. Verify tenant ownership
if (appointment.tenantId !== tenantId) {
  throw new Error("Unauthorized");
}

// 3. Update appointment
const updated = await prisma.appointment.update({
  where: { id },
  data: updateData,
  include: {
    patient: true,
    doctor: true,
    technician: true,
  },
});
```

## Service Method Signature (if implementing Option 1)

```typescript
class UnifiedAppointmentService {
  static async updateAppointment(
    tenantId: string,
    appointmentId: string,
    updateData: UpdateAppointmentData,
  ): Promise<Appointment> {
    // Implementation
  }
}
```

## Next Steps

**AWAITING USER DECISION**: Before proceeding with implementation, we need the user to decide:

1. Should we create a general PUT endpoint (Option 1)?
2. Should we skip this task as the architecture is already optimal (Option 2)?
3. Should we refactor existing specialized endpoints instead (Option 3)?

This decision will determine how we proceed with task 22.
