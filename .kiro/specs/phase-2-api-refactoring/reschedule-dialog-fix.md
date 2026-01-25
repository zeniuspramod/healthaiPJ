# Reschedule Dialog API Fix

## Issue

When clicking "Reschedule" on an appointment, the dialog was not fetching available capacity slots, resulting in a 404 error:

```
GET /api/schedules/available?date=2026-01-25T13:30:49.227Z&serviceType=lab 404
```

## Root Cause

The reschedule dialog was calling the wrong API endpoint:

- **Incorrect**: `/api/schedules/available` (doesn't exist)
- **Correct**: `/api/capacity/available` (used by Book Appointment)

Additionally, the request body parameters didn't match what the reschedule API expected:

- **Sent**: `newSlotId`
- **Expected**: `newCapacityBlockId`

## Investigation

Compared the two dialogs:

### Book Appointment (SlotSelection component)

```typescript
// Correct endpoint
const res = await fetch(
  `/api/capacity/available?date=${dateStr}&serviceType=${serviceType}`,
);
```

### Reschedule Appointment (RescheduleAppointmentDialog)

```typescript
// Wrong endpoint - 404 error
const res = await fetch(
  `/api/schedules/available?date=${date.toISOString()}&serviceType=${appointment.serviceType}`,
);
```

## Solution

### 1. Fixed API Endpoint

Updated `reschedule-appointment-dialog.tsx` to use the correct endpoint:

```typescript
const fetchAvailableSlots = async () => {
  setLoadingSlots(true);
  try {
    // Format date as YYYY-MM-DD to avoid timezone issues (same as SlotSelection)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const dateStr = `${year}-${month}-${day}`;

    const res = await fetch(
      `/api/capacity/available?date=${dateStr}&serviceType=${appointment.serviceType}`,
    );
    if (res.ok) {
      const data = await res.json();

      // Filter out past slots if the selected date is today
      const isToday = new Date().toDateString() === date.toDateString();
      if (isToday) {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const currentTimeInMinutes = currentHour * 60 + currentMinute;

        const filteredSlots = data.filter((slot: any) => {
          // Parse slot start time (e.g., "09:00" or "14:30")
          const [slotHour, slotMinute] = slot.startTime.split(":").map(Number);
          const slotTimeInMinutes = slotHour * 60 + slotMinute;

          // Only show slots that are at least 30 minutes in the future
          return slotTimeInMinutes > currentTimeInMinutes + 30;
        });

        setAvailableSlots(filteredSlots);
      } else {
        setAvailableSlots(data);
      }
    } else {
      const errorText = await res.text();
      console.error("Failed to fetch slots:", errorText);
      toast.error("Failed to load available slots");
    }
  } catch (error) {
    console.error("Error fetching slots:", error);
    toast.error("Failed to load available slots");
  } finally {
    setLoadingSlots(false);
  }
};
```

### 2. Fixed Request Parameters

Updated the reschedule API call to send correct parameters:

```typescript
const handleReschedule = async () => {
  if (!selectedSlot) {
    toast.error("Please select a time slot");
    return;
  }

  setLoading(true);
  try {
    const res = await fetch(`/api/appointments/${appointment.id}/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newCapacityBlockId: selectedSlot.capacityBlockId || selectedSlot.id,
        newDate: date.toISOString(),
        newTime: selectedSlot.startTime,
      }),
    });

    if (res.ok) {
      toast.success("Appointment rescheduled");
      onSuccess();
      onOpenChange(false);
      setSelectedSlot(null);
    } else {
      const errorData = await res
        .json()
        .catch(() => ({ error: "Unknown error" }));
      toast.error(errorData.error || "Failed to reschedule appointment");
    }
  } catch (error) {
    console.error("Reschedule error:", error);
    toast.error("Failed to reschedule appointment");
  } finally {
    setLoading(false);
  }
};
```

### 3. Improved Error Handling

- Added proper error messages with toast notifications
- Added error logging for debugging
- Improved JSON error parsing with fallback

## Changes Made

### File: `apps/diagnostic-center/components/appointments/reschedule-appointment-dialog.tsx`

1. **Changed API endpoint** from `/api/schedules/available` to `/api/capacity/available`
2. **Fixed date formatting** to use YYYY-MM-DD format (consistent with SlotSelection)
3. **Added past slot filtering** - Only shows slots at least 30 minutes in the future for today
4. **Fixed request parameters** to send `newCapacityBlockId` instead of `newSlotId`
5. **Added error handling** with proper toast notifications
6. **Added error logging** for debugging

## Testing

To test the fix:

1. Navigate to Appointments page
2. Click "Reschedule" on any appointment
3. Select a new date
4. Verify that available time slots are displayed
5. Select a time slot
6. Click "Reschedule"
7. Verify the appointment is rescheduled successfully

## Expected Behavior

- ✅ Capacity slots load when date is selected
- ✅ Past slots are filtered out (only shows slots 30+ minutes in the future for today)
- ✅ Slots are displayed in a grid format
- ✅ User can select a slot
- ✅ Reschedule button is enabled when slot is selected
- ✅ Appointment is rescheduled successfully
- ✅ Success toast is displayed
- ✅ Dialog closes after successful reschedule
- ✅ Appointments list is refreshed

## Related Files

- `apps/diagnostic-center/components/appointments/reschedule-appointment-dialog.tsx` - Fixed
- `apps/diagnostic-center/components/front-desk/slot-selection.tsx` - Reference (correct implementation)
- `apps/diagnostic-center/app/api/appointments/[id]/reschedule/route.ts` - API endpoint
- `apps/diagnostic-center/app/api/capacity/available/route.ts` - Capacity API (not shown but exists)

## Notes

- The fix aligns the reschedule dialog with the book appointment flow
- Both now use the same `/api/capacity/available` endpoint
- Date formatting is consistent (YYYY-MM-DD) to avoid timezone issues
- Error handling is improved with user-friendly messages
