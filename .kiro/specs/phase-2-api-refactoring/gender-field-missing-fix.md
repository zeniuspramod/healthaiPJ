# Gender Field Missing in Check-In Flow

## Issue

When checking in a scheduled appointment, the registration modal was failing with validation error:

```
"gender": Required - expected 'male' | 'female' | 'other', received 'undefined'
```

Even though the gender was present when booking the appointment, it was missing during check-in.

## Root Cause Analysis

### Flow Breakdown:

1. **Appointment Booking** ✅
   - PatientLookup component includes gender
   - AppointmentModal passes gender to API
   - API receives and validates gender successfully

2. **Appointment Retrieval** ❌
   - `UnifiedAppointmentService.getAppointments()` only selected:
     - id, firstName, lastName, phone, email, mrn
   - **Missing: gender**

3. **Check-In Flow** ❌
   - ScheduledAppointmentsWidget fetches appointments
   - Passes `appointment.patient` to RegistrationModal
   - RegistrationModal sends patient data to `/api/queue/register`
   - API validation fails because gender is undefined

## Solution

### 1. Updated UnifiedAppointmentService.getAppointments()

Added `gender` to the patient select fields:

```typescript
patient: {
  select: {
    id: true,
    firstName: true,
    lastName: true,
    phone: true,
    email: true,
    gender: true,  // ✅ ADDED
    mrn: true,
  },
}
```

### 2. Updated TypeScript Interface

Updated `ScheduledAppointment` interface in scheduled-appointments-widget.tsx:

```typescript
patient: {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  gender?: string | null;  // ✅ ADDED
  mrn: string;
};
```

## Files Modified

1. `packages/services/src/diagnostic/unified-appointment-service.ts`
   - Line ~905: Added `gender: true` to patient select in `getAppointments()`

2. `apps/diagnostic-center/components/dashboard/scheduled-appointments-widget.tsx`
   - Lines 31-46: Added `gender` and `email` to `ScheduledAppointment` interface

## Testing

1. Book a scheduled appointment with a patient (ensure patient has gender in database)
2. Navigate to dashboard and view scheduled appointments
3. Click "Check In" button on the appointment
4. Verify registration modal opens with tests pre-loaded
5. Complete payment and submit
6. Verify check-in succeeds without gender validation error
7. Verify lab/imaging orders are created with correct tests

## Related Issues

- This fix complements the scheduled appointment tests storage fix
- Both fixes ensure complete data flow from booking → check-in → order creation
