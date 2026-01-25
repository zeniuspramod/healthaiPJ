# Scheduled Appointment Tests Storage Fix

## Issue

When booking a scheduled appointment with tests/packages/imaging scans, the selected items were not being stored. During check-in, the system couldn't load the previously selected tests, requiring staff to re-select them.

## Root Cause

The `UnifiedAppointmentService.createAppointment` method had different behavior for different booking types:

- **Walk-in & Home Collection**: Orders created immediately with tests
- **Scheduled**: Orders deferred to check-in time, but tests were NOT stored anywhere

The `checkInAppointment` method expected tests to be stored in the `chiefComplaint` field as JSON, but this was never populated during appointment creation.

## Solution

Modified `UnifiedAppointmentService.createAppointment` to store tests in the `chiefComplaint` field for scheduled appointments:

1. **Fetch test/package/imaging names** from database when creating scheduled appointment
2. **Store tests as JSON** in `chiefComplaint` field with structure:
   ```json
   {
     "tests": [
       {
         "id": "test-id",
         "name": "Test Name",
         "type": "TEST|PACKAGE|IMAGING",
         "price": 100
       }
     ]
   }
   ```
3. **At check-in**, `checkInAppointment` parses this JSON and creates appropriate orders

## Files Modified

- `packages/services/src/diagnostic/unified-appointment-service.ts`
  - Added logic to fetch test names and store in `chiefComplaint` for scheduled appointments
  - Lines ~95-155

## Testing

1. Book a scheduled appointment with tests/packages/imaging scans
2. Verify appointment is created successfully
3. Check in the appointment
4. Verify that the previously selected tests are loaded and orders are created
5. Verify lab order and/or imaging order are created with correct items

## Impact

- **Scheduled appointments** now preserve test selection through check-in
- **Walk-in and home collection** behavior unchanged (orders still created immediately)
- **Check-in flow** now works correctly for scheduled appointments with pre-selected tests
