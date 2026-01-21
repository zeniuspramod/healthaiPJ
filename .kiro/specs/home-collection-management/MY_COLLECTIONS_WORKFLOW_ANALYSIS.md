# My Collections Page - Workflow Analysis & Issues

## Current Implementation Overview

The "My Collections" page (`/phlebotomist/route` or `/dashboard/my-collections`) shows all home collection appointments assigned to the logged-in user for today.

### What's Working ✅

1. **Fetching Appointments** - Correctly fetches today's appointments for current user
2. **Status Update API** - `/api/home-collection/status` exists and works
3. **Barcode Input Modal** - UI for entering barcode when marking as collected
4. **Navigation** - Google Maps integration for each appointment
5. **Offline Support** - Queue updates when offline, sync when back online
6. **Patient Notifications** - Sends WhatsApp/SMS when status changes

### Critical Workflow Issues ❌

## Issue 1: "Start Route" Button Doesn't Update Route Status

### Current Behavior

```typescript
const handleStartRoute = async () => {
  // Just updates local state - NO API CALL!
  setRouteStatus("in_progress");
  toast.success("Route started!");
  fetchTodaysAppointments();
};
```

### Problem

- Only updates local React state
- No API call to update `HomeCollectionSlot.routeStatus` in database
- When page refreshes, route status reverts to "planned"
- Other users/admins don't see the route has started

### What Should Happen

1. User clicks "Start Route"
2. API call updates ALL slots in the route: `routeStatus = "in_progress"`
3. Database persists the change
4. Admin dashboard shows route is in progress
5. Route status badge updates correctly

### Solution Needed

Create new API endpoint: `PATCH /api/home-collection/routes/[routeId]/status`

```typescript
// Request
{
  routeId: string,
  status: "in_progress" | "completed"
}

// Response
{
  success: boolean,
  routeId: string,
  updatedSlots: number
}
```

## Issue 2: "Cancel Collection" Button Lacks Context

### Current Behavior

```typescript
<Button onClick={() => handleStatusUpdate(appointment.id, "cancelled")}>
  Cancel Collection
</Button>
```

### Problem

- Calls status API with `status: "cancelled"` but NO `cancellationReason`
- API validation requires `cancellationReason` for cancelled status
- Request fails with 400 error
- User sees generic error toast

### What Should Happen

1. User clicks "Cancel Collection"
2. Modal opens asking for cancellation reason
3. User selects/enters reason (dropdown + optional text)
4. Confirmation dialog
5. API call with reason
6. Success toast + patient notification

### Solution Needed

Add cancellation modal component similar to barcode input modal:

```typescript
const [showCancelModal, setShowCancelModal] = useState(false);
const [cancelReason, setCancelReason] = useState("");
const [cancelAppointmentId, setCancelAppointmentId] = useState<string | null>(
  null,
);

// Cancellation reasons
const cancellationReasons = [
  "Patient not available",
  "Wrong address",
  "Patient refused",
  "Sample already collected elsewhere",
  "Appointment rescheduled",
  "Other",
];
```

## Issue 3: No Clear Workflow for "Which Appointment Gets Selected"

### Current Confusion

The page shows ALL appointments with individual buttons for each. There's no concept of "selecting" an appointment - each appointment has its own action buttons.

### How It Actually Works

- **Start Route**: Affects ALL appointments in the route (updates route status)
- **Navigate**: Opens Google Maps for THAT specific appointment
- **Mark En Route**: Updates THAT specific appointment's status
- **Mark Collected**: Updates THAT specific appointment's status
- **Cancel Collection**: Updates THAT specific appointment's status

### Workflow States

#### State 1: Route Not Started (routeStatus = "planned")

```
┌─────────────────────────────────────┐
│ Route Status: Planned               │
│ [Start Route] Button (affects all) │
└─────────────────────────────────────┘

Appointment #1: Scheduled
  [Navigate] - Always available
  [Cancel Collection] - Available

Appointment #2: Scheduled
  [Navigate] - Always available
  [Cancel Collection] - Available

Appointment #3: Scheduled
  [Navigate] - Always available
  [Cancel Collection] - Available
```

#### State 2: Route Started (routeStatus = "in_progress")

```
┌─────────────────────────────────────┐
│ Route Status: In Progress           │
│ No button (route already started)   │
└─────────────────────────────────────┘

Appointment #1: Scheduled
  [Navigate] - Always available
  [Mark En Route] - Available
  [Cancel Collection] - Available

Appointment #2: Scheduled
  [Navigate] - Always available
  [Mark En Route] - Available
  [Cancel Collection] - Available
```

#### State 3: First Appointment En Route

```
Appointment #1: En Route
  [Navigate] - Always available
  [Mark Collected] - Available (opens barcode modal)
  [Cancel Collection] - Available

Appointment #2: Scheduled
  [Navigate] - Always available
  [Mark En Route] - Available
  [Cancel Collection] - Available
```

#### State 4: First Appointment Collected

```
Appointment #1: Collected
  [Navigate] - Always available
  Barcode: ABC123 (displayed)
  No action buttons (terminal state)

Appointment #2: Scheduled
  [Navigate] - Always available
  [Mark En Route] - Available
  [Cancel Collection] - Available
```

## Issue 4: Sample Submission Not Linked

### Current State

- Barcode is entered when marking appointment as "collected"
- Barcode is stored in `LabOrder.barcodeNumber`
- But there's NO UI for submitting samples to the lab

### What's Missing

After collecting all samples, the user needs to:

1. Review all collected samples (with barcodes)
2. Submit them to the lab as a batch
3. Get a submission receipt
4. Update lab orders to "in_queue" status

### Solution Needed

Add "Submit Samples" button that appears when:

- Route status is "in_progress"
- At least one appointment has status "collected"

```typescript
// New API endpoint needed
POST /api/home-collection/submit-samples
{
  labOrderIds: string[]
}

// Response
{
  submissionId: string,
  count: number,
  samples: Array<{
    orderNumber: string,
    barcodeNumber: string,
    patientName: string,
    tests: string[]
  }>
}
```

## Issue 5: Route Completion Not Automated

### Current State

- Route status stays "in_progress" forever
- No automatic completion when all appointments are done

### What Should Happen

Route should auto-complete when:

- All appointments are in terminal state (collected, cancelled, or completed)
- This is partially implemented in `HomeCollectionService.updateCollectionStatus()`

### Verification Needed

Check if the auto-completion logic works:

```typescript
// In HomeCollectionService.updateCollectionStatus()
// Check if route should be auto-completed
if (appointment.homeCollectionSlot?.routeId &&
    (status === "collected" || status === "cancelled")) {
  // Get all appointments in the route
  const routeAppointments = await tx.appointment.findMany({...});

  // Check if all appointments are in terminal state
  const allTerminal = routeAppointments.every(apt =>
    apt.status === "collected" ||
    apt.status === "cancelled" ||
    apt.status === "completed"
  );

  if (allTerminal) {
    // Update route status to completed
    await tx.homeCollectionSlot.updateMany({
      where: { tenantId, routeId },
      data: { routeStatus: "completed" }
    });
  }
}
```

This logic EXISTS but needs testing.

## Recommended Fixes Priority

### Priority 1: Critical (Blocks Workflow)

1. **Fix "Cancel Collection" button** - Add cancellation reason modal
2. **Fix "Start Route" button** - Create API endpoint to update route status

### Priority 2: Important (Improves UX)

3. **Add "Submit Samples" flow** - Batch submission with receipt
4. **Test route auto-completion** - Verify it works correctly

### Priority 3: Nice to Have

5. **Add route summary** - Show progress (X of Y collected)
6. **Add estimated completion time** - Based on remaining appointments
7. **Add sample collection checklist** - Verify all required items

## Implementation Plan

### Step 1: Fix Cancel Collection (30 min)

- Add `CancelCollectionModal` component
- Add cancellation reasons dropdown
- Update button to open modal instead of direct API call

### Step 2: Fix Start Route (45 min)

- Create `PATCH /api/home-collection/routes/[routeId]/status` endpoint
- Add service method to update route status
- Update button to call new API

### Step 3: Add Sample Submission (1 hour)

- Create `POST /api/home-collection/submit-samples` endpoint
- Add service method `HomeCollectionService.submitSamples()`
- Add "Submit Samples" button and confirmation modal
- Show submission receipt

### Step 4: Test & Polish (30 min)

- Test complete workflow end-to-end
- Verify route auto-completion
- Test offline mode
- Verify notifications

## Files to Modify

### New Files to Create

1. `apps/diagnostic-center/components/home-collection/cancel-collection-modal.tsx`
2. `apps/diagnostic-center/components/home-collection/submit-samples-modal.tsx`
3. `apps/diagnostic-center/app/api/home-collection/routes/[routeId]/status/route.ts`
4. `apps/diagnostic-center/app/api/home-collection/submit-samples/route.ts`

### Existing Files to Update

1. `apps/diagnostic-center/app/phlebotomist/route/page.tsx` - Add modals and fix buttons
2. `packages/services/src/diagnostic/home-collection-service.ts` - Add submitSamples method

## Testing Checklist

- [ ] Start route updates database
- [ ] Cancel collection requires reason
- [ ] Cancel collection sends notification
- [ ] Mark en route updates status
- [ ] Mark collected requires barcode
- [ ] Mark collected sends notification
- [ ] Submit samples creates submission record
- [ ] Route auto-completes when all done
- [ ] Offline mode queues updates
- [ ] Sync works when back online
- [ ] Navigate opens Google Maps
- [ ] All notifications sent correctly
