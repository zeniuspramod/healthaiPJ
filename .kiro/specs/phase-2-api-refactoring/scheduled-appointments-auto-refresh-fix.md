# Scheduled Appointments Widget Auto-Refresh Fix

## Issue

The scheduled appointments widget didn't auto-refresh in two scenarios:

1. **After booking a new appointment** - Widget didn't show the newly booked appointment
2. **After checking in** - Widget still showed the checked-in appointment (should be removed)

## Root Cause

### 1. No Real-Time Updates

The widget only fetched appointments on mount and when the date changed. It had no mechanism to listen for appointment-related events.

### 2. Check-In Status Filter

The widget filtered by `status=scheduled,confirmed`, which correctly excludes checked-in appointments (status changes to "in_progress"). However, without auto-refresh, the UI didn't update to reflect this change.

## Solution

### 1. Added Appointment Refresh to Dashboard Context

Extended `DashboardContext` to:

- Expose `refreshAppointments()` function
- Listen for Socket.IO appointment events:
  - `appointment:created` - New appointment booked
  - `appointment:checked-in` - Appointment checked in
  - `appointment:rescheduled` - Appointment rescheduled
  - `appointment:cancelled` - Appointment cancelled
- Trigger refresh via custom browser event

### 2. Updated ScheduledAppointmentsWidget

Added event listener for `refreshAppointments` custom event:

- Listens for refresh events from dashboard context
- Re-fetches appointments when event is triggered
- Automatically removes checked-in appointments (status filter)

## Implementation Details

### Dashboard Context Changes

```typescript
// Added to DashboardContextType interface
refreshAppointments: () => void;

// Refresh function using custom event
const refreshAppointments = useCallback(() => {
  console.log("[Dashboard] Triggering appointment refresh via custom event");
  window.dispatchEvent(new CustomEvent('refreshAppointments'));
}, []);

// Socket.IO event handlers
socket.on("appointment:created", handleAppointmentCreated);
socket.on("appointment:checked-in", handleAppointmentCheckedIn);
socket.on("appointment:rescheduled", handleAppointmentRescheduled);
socket.on("appointment:cancelled", handleAppointmentCancelled);
```

### Widget Changes

```typescript
// Listen for refresh events
useEffect(() => {
  const handleRefresh = () => {
    console.log("[ScheduledAppointmentsWidget] Received refresh event");
    fetchScheduledAppointments();
  };

  window.addEventListener("refreshAppointments", handleRefresh);
  return () => window.removeEventListener("refreshAppointments", handleRefresh);
}, [selectedDate]);
```

## Files Modified

1. `apps/diagnostic-center/components/dashboard/dashboard-context.tsx`
   - Added `refreshAppointments` to context interface
   - Added Socket.IO listeners for appointment events
   - Implemented refresh via custom browser event

2. `apps/diagnostic-center/components/dashboard/scheduled-appointments-widget.tsx`
   - Added import for `useDashboard` hook
   - Added event listener for `refreshAppointments` custom event

## How It Works

### Flow for New Appointment:

1. User books appointment via AppointmentModal
2. API creates appointment and emits `appointment:created` Socket.IO event
3. DashboardContext receives event and calls `refreshAppointments()`
4. Custom event `refreshAppointments` is dispatched
5. ScheduledAppointmentsWidget receives event and re-fetches appointments
6. New appointment appears in the widget

### Flow for Check-In:

1. User clicks "Check In" button
2. RegistrationModal completes check-in
3. API updates appointment status to "in_progress" and emits `appointment:checked-in` event
4. DashboardContext receives event and calls `refreshAppointments()`
5. Custom event `refreshAppointments` is dispatched
6. ScheduledAppointmentsWidget receives event and re-fetches appointments
7. API query filters out "in_progress" appointments (only returns "scheduled,confirmed")
8. Checked-in appointment is removed from the widget

## Testing

1. **Test New Appointment**:
   - Book a new scheduled appointment
   - Verify it appears in the widget immediately without page refresh

2. **Test Check-In**:
   - Check in a scheduled appointment
   - Verify it disappears from the widget immediately
   - Verify it appears in the active queue

3. **Test Reschedule**:
   - Reschedule an appointment to a different time
   - Verify the widget updates with new time

4. **Test Cancel**:
   - Cancel a scheduled appointment
   - Verify it disappears from the widget

## Benefits

- **Real-time updates** - No manual refresh needed
- **Better UX** - Immediate feedback on actions
- **Consistent state** - Widget always shows current data
- **Scalable** - Uses existing Socket.IO infrastructure
