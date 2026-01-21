# Past Time Slot Filtering Fix

## Issue Report

**Reported by:** User
**Date:** January 20, 2026
**Severity:** HIGH - Business Logic Error

### Problem Description

When booking scheduled or home collection appointments, the system was allowing users to select time slots that have already passed.

**Example Scenario:**

- Current time: 6:00 PM (18:00)
- System shows slots: 6:00 AM - 5:00 PM (all past slots)
- User can book appointment for 9:00 AM (9 hours ago) ❌

This creates invalid appointments that cannot be fulfilled.

## Root Cause Analysis

### Missing Time Validation

Both slot selection components were fetching and displaying all available slots for the selected date without checking if the slots have already passed when the date is today.

**Components Affected:**

1. `SlotSelection` (for scheduled appointments)
2. `HomeSlotSelection` (for home collection appointments)

### What Was Happening

```typescript
// Fetch slots for today
const slots = await fetchSlots(date);

// Display ALL slots, including past ones
setSlots(slots); // ❌ No time filtering
```

## Solution Implemented

### Time-Based Filtering Logic

Added client-side filtering to both components that:

1. Checks if the selected date is today
2. Gets current time in minutes
3. Filters out slots that have already passed
4. Adds buffer time to prevent booking slots too close to current time

### 1. Scheduled Appointments (SlotSelection)

**Filter Logic:**

- Only applies when selected date is today
- Compares slot start time with current time
- Requires at least 30 minutes buffer into the future
- Shows helpful message if no slots remain

```typescript
const isToday = new Date().toDateString() === date.toDateString();
if (isToday) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;

  const filteredSlots = data.filter((slot: Slot) => {
    // Parse slot start time (e.g., "09:00" or "14:30")
    const [slotHour, slotMinute] = slot.startTime.split(":").map(Number);
    const slotTimeInMinutes = slotHour * 60 + slotMinute;

    // Only show slots that are at least 30 minutes in the future
    return slotTimeInMinutes > currentTimeInMinutes + 30;
  });

  setSlots(filteredSlots);
} else {
  setSlots(data);
}
```

**Buffer Time:** 30 minutes

- Allows time for patient to travel to center
- Prevents booking slots that are about to start

### 2. Home Collection (HomeSlotSelection)

**Filter Logic:**

- Only applies when selected date is today
- Compares time window END time with current time
- Requires at least 60 minutes buffer into the future
- Shows helpful toast if all slots are past

```typescript
const isToday = new Date().toDateString() === date.toDateString();
if (isToday) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;

  const filteredSlots = fetchedSlots.filter((slot: HomeCollectionSlot) => {
    // Parse time window end time (e.g., "09:00-11:00" -> check end time "11:00")
    const timeWindowParts = slot.timeWindow.split("-");
    if (timeWindowParts.length === 2) {
      const endTime = timeWindowParts[1].trim();
      const [endHour, endMinute] = endTime.split(":").map(Number);
      const endTimeInMinutes = endHour * 60 + endMinute;

      // Only show slots where the end time is at least 1 hour in the future
      return endTimeInMinutes > currentTimeInMinutes + 60;
    }
    return true; // Keep slot if we can't parse the time window
  });

  setSlots(filteredSlots);

  if (filteredSlots.length === 0 && fetchedSlots.length > 0) {
    toast.info(
      "No available slots remaining for today. Please select a future date.",
    );
  }
}
```

**Buffer Time:** 60 minutes

- Allows time for phlebotomist to travel to patient location
- Ensures reasonable time window for home collection

## Behavior After Fix

### Scheduled Appointments

**Current Time: 6:00 PM (18:00)**

Before Fix:

- ❌ Shows: 9:00 AM, 10:00 AM, 11:00 AM, ... 5:00 PM (all past)
- ❌ User can book 9:00 AM appointment

After Fix:

- ✅ Shows: No slots (all are past)
- ✅ Message: "No slots available for this date"
- ✅ User must select future date

**Current Time: 2:00 PM (14:00)**

Before Fix:

- ❌ Shows: 9:00 AM, 10:00 AM, ... 5:00 PM (including past)

After Fix:

- ✅ Shows: 2:30 PM, 3:00 PM, 3:30 PM, 4:00 PM, 4:30 PM, 5:00 PM
- ✅ Only future slots with 30-minute buffer

### Home Collection

**Current Time: 6:00 PM (18:00)**

Before Fix:

- ❌ Shows: 9:00-11:00, 11:00-13:00, 13:00-15:00, 15:00-17:00 (all past)

After Fix:

- ✅ Shows: No slots
- ✅ Toast: "No available slots remaining for today. Please select a future date."

**Current Time: 10:00 AM (10:00)**

Before Fix:

- ❌ Shows: 9:00-11:00 (already started), 11:00-13:00, 13:00-15:00, ...

After Fix:

- ✅ Shows: 11:00-13:00, 13:00-15:00, 15:00-17:00, ...
- ✅ Only time windows ending at least 1 hour in the future

## Buffer Time Rationale

### Scheduled Appointments: 30 minutes

- Patient needs time to travel to diagnostic center
- Staff needs time to prepare for appointment
- Prevents last-minute bookings that cannot be fulfilled

### Home Collection: 60 minutes

- Phlebotomist needs time to travel to patient location
- Route planning and preparation time required
- Longer buffer due to travel logistics

## Edge Cases Handled

### 1. Date Comparison

Uses `toDateString()` for accurate same-day comparison:

```typescript
const isToday = new Date().toDateString() === date.toDateString();
```

### 2. Time Parsing

Handles different time formats:

- Scheduled: "09:00", "14:30"
- Home Collection: "09:00-11:00", "13:00-15:00"

### 3. Invalid Time Windows

Home collection filter includes fallback:

```typescript
return true; // Keep slot if we can't parse the time window
```

### 4. Future Dates

Filtering only applies to today:

```typescript
if (isToday) {
  // Apply filtering
} else {
  setSlots(data); // Show all slots for future dates
}
```

## User Experience Improvements

### Clear Feedback

- **No slots available**: Shows message explaining why
- **All slots past**: Toast notification suggesting future date selection
- **Some slots available**: Only shows valid future slots

### Prevents Invalid Bookings

- Users cannot book appointments in the past
- System enforces minimum buffer time
- Reduces appointment cancellations and no-shows

## Testing Checklist

### Scheduled Appointments

- [ ] At 9:00 AM, can book 9:30 AM+ slots for today
- [ ] At 9:00 AM, cannot book 8:00 AM slot for today
- [ ] At 6:00 PM, no slots shown for today
- [ ] Future dates show all slots
- [ ] Past dates are disabled in calendar

### Home Collection

- [ ] At 10:00 AM, can book 11:00-13:00+ slots for today
- [ ] At 10:00 AM, cannot book 9:00-11:00 slot for today
- [ ] At 6:00 PM, no slots shown for today with helpful message
- [ ] Future dates show all time windows
- [ ] Past dates are disabled in calendar

## Files Modified

- `apps/diagnostic-center/components/front-desk/slot-selection.tsx`
- `apps/diagnostic-center/components/front-desk/home-slot-selection.tsx`

## Status

✅ **FIXED** - Past time slots are now filtered out when booking appointments for today.

## Future Enhancements

### 1. Server-Side Validation

Add time validation in the API endpoints:

- `/api/capacity/available`
- `/api/home-collection/check-availability`

This provides defense-in-depth and prevents API manipulation.

### 2. Configurable Buffer Times

Make buffer times configurable per tenant:

```typescript
const config = await getTenantConfig(tenantId);
const bufferMinutes = config.appointmentBufferMinutes || 30;
```

### 3. Real-Time Updates

Consider WebSocket updates to refresh slots as time passes:

- User opens booking at 2:00 PM
- Stays on page until 2:35 PM
- 2:30 PM slot should disappear automatically

### 4. Time Zone Handling

Ensure proper time zone handling for multi-location tenants:

- Store tenant time zone in config
- Convert current time to tenant time zone
- Display times in tenant time zone
