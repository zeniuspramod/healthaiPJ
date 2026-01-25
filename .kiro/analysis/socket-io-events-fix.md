# Socket.IO Events Fix for Dashboard Widget Updates

## Issue

Dashboard widgets were not updating automatically after patient registration:

- **Imaging Queue Widget**: ✅ Working correctly
- **Active Queue (Lab) Widget**: ❌ Not updating automatically

## Root Cause Analysis

### Why Imaging Queue Works

1. `imaging-queue-display.tsx` uses `useSocket()` hook directly
2. Listens for multiple events including `queue:item:added` and `imaging-order:created`
3. When event is received, calls `fetchImagingQueue()` to refresh data
4. API endpoint returns correct data structure

### Why Lab Queue Doesn't Work

1. `dashboard-context.tsx` uses `useQueueUpdates()` hook ✅
2. Listens for `queue:item:added` event ✅
3. When event is received, calls `refreshData()` which fetches from `/api/queue/active` ✅
4. **BUT** - `QueueService.getActiveQueue()` was generating tokens incorrectly! ❌

### The Critical Bug in QueueService

**Problem**: `QueueService.getActiveQueue()` was generating queue tokens based on array index instead of using the actual `queueToken` stored in the database.

**Before (Incorrect)**:

```typescript
return orders.map((order, index) => ({
  token: `A${(index + 1).toString().padStart(3, "0")}`, // ❌ Generates A001, A002 from index
  patientId: order.patientId,
  // ... rest of mapping
}));
```

This was generating tokens like A001, A002, A003 based on the array position, completely ignoring the actual `queueToken` that was correctly stored in the database by the register API.

**After (Fixed)**:

```typescript
return orders.map((order) => ({
  token: order.queueToken || "N/A", // ✅ Uses actual token from database
  patientId: order.patientId,
  // ... rest of mapping
}));
```

### Why This Caused the Widget Not to Update

1. Register API creates lab order with token "A001" and stores it in database
2. Socket.IO event is emitted with correct token "A001"
3. Dashboard widget receives event and calls `refreshData()`
4. `refreshData()` calls `/api/queue/active` which uses `QueueService.getActiveQueue()`
5. `QueueService.getActiveQueue()` regenerates token as "A001" from array index
6. Widget compares old data with new data - **they look identical!**
7. React doesn't re-render because data hasn't changed (from its perspective)
8. User doesn't see the update

The bug was subtle because:

- The first order of the day would always be "A001" (index 0 + 1 = 1)
- The second order would be "A002" (index 1 + 1 = 2)
- So the tokens appeared correct, but they were being regenerated incorrectly
- This would break if orders were filtered or sorted differently

## Solution Implemented

### 1. Fixed QueueService.getActiveQueue()

Changed the token mapping to use the actual `queueToken` field from the database instead of generating it from the array index.

**File**: `packages/services/src/diagnostic/queue-service.ts`

**Change**:

```typescript
// Before
return orders.map((order, index) => ({
  token: `A${(index + 1).toString().padStart(3, "0")}`,
  // ...
}));

// After
return orders.map((order) => ({
  token: order.queueToken || "N/A",
  // ...
}));
```

### 2. Previous Fixes (Already Implemented)

#### Fixed Variable Scoping

Moved `labOrder` variable declaration to outer scope so it can be accessed in the Socket.IO event emission section:

```typescript
// Track lab order for Socket.IO events (needs to be in outer scope)
let labOrder: any = null;

// Process Lab Orders
if (labItems.length > 0) {
  // ... create appointment and order

  // Use LabOrderService to get the created lab order
  labOrder = await LabOrderService.getMostRecentOrderForPatient(
    user.tenantId,
    patientId,
    5, // Within last 5 seconds
  );
  // ...
}
```

#### Migrated to Centralized SocketEvents Class

Replaced direct Socket.IO server access with the centralized `SocketEvents` class for consistency and better logging.

### 3. Socket.IO Event Emissions (Already Implemented)

The register API emits the following events after successful order creation:

```typescript
// Emit queue item added event for lab orders
if (result.labOrderId && labOrder) {
  SocketEvents.emitQueueItemAdded(user.tenantId, {
    id: labOrder.id,
    patientName: `${patient.firstName} ${patient.lastName}`,
    mrn: labOrder.mrn || "Pending",
    status: labOrder.status,
    priority: "routine",
    timestamp: new Date().toISOString(),
    queueToken: labOrder.queueToken,
    orderNumber: labOrder.orderNumber,
  });
}

// Emit imaging order created event for imaging orders
if (result.imagingOrderId) {
  const imagingOrder = await ImagingOrderService.getOrderById(
    user.tenantId,
    result.imagingOrderId,
  );

  if (imagingOrder) {
    SocketEvents.emitImagingOrderCreated(user.tenantId, {
      orderId: imagingOrder.id,
      orderNumber: imagingOrder.orderNumber,
      patientName: imagingOrder.patient
        ? `${imagingOrder.patient.firstName} ${imagingOrder.patient.lastName}`
        : `${patient.firstName} ${patient.lastName}`,
      queueToken: imagingOrder.queueToken || imagingOrder.orderNumber,
    });
  }
}

// Emit patient created event if new patient
if (!patient.id || patient.id === "") {
  SocketEvents.emitPatientCreated(user.tenantId, {
    patientId: patientId,
    mrn: "Pending",
    name: `${patient.firstName} ${patient.lastName}`,
    phone: patient.phone,
  });
}
```

### 4. Added Imaging Order Created Event (Already Implemented)

Created new `emitImagingOrderCreated()` method in `SocketEvents` class to emit `imaging-order:created` events that the imaging queue widget listens for.

### 5. Benefits of Using SocketEvents Class

- **Consistent event format**: All events follow the same structure defined in `socket-types.ts`
- **Better logging**: Centralized logging with emoji indicators (📤) for easy debugging
- **Type safety**: Events are properly typed and validated
- **Maintainability**: Single source of truth for event emission logic

## Event Flow

### Lab Order Registration

1. Patient registers with lab tests
2. `UnifiedAppointmentService.createAppointment()` creates appointment and lab order
3. `LabOrderService.getMostRecentOrderForPatient()` retrieves the created order
4. `SocketEvents.emitQueueItemAdded()` emits event with full queue item details
5. Dashboard widgets listening to `queue:item:added` event receive the update
6. Widgets call `refreshData()` to fetch updated queue from `/api/queue/active`

### Imaging Order Registration

1. Patient registers with imaging tests
2. `UnifiedAppointmentService.createAppointment()` creates appointment
3. `ImagingOrderService.createOrder()` creates imaging order with queue token
4. `ImagingOrderService.getOrderById()` fetches the created order with full details
5. `SocketEvents.emitImagingOrderCreated()` emits event with order details
6. Imaging queue widget listening to `imaging-order:created` event receives the update
7. Widget calls `fetchImagingQueue()` to fetch updated queue from `/api/imaging-queue`

### Patient Creation

1. New patient is created via `PatientService.createPatient()`
2. `SocketEvents.emitPatientCreated()` emits event with patient details
3. Any widgets listening for `patient:created` event receive the update

## Widget Event Listeners

### Dashboard Context (`dashboard-context.tsx`)

Uses `useQueueUpdates` hook to listen for:

- `queue:updated` - Triggers full queue refresh
- `queue:item:added` - Triggers queue refresh when new item added
- `queue:item:updated` - Triggers queue refresh when item updated
- `queue:item:removed` - Triggers queue refresh when item removed

### Imaging Queue Display (`imaging-queue-display.tsx`)

Listens for:

- `queue:updated` - Triggers imaging queue refresh
- `imaging-order:created` - Triggers imaging queue refresh
- `imaging-order:started` - Triggers imaging queue refresh
- `imaging-order:completed` - Triggers imaging queue refresh
- `queue:item:added` - Triggers imaging queue refresh

## Testing Instructions

### Manual Testing Steps

1. **Open Dashboard in Browser**
   - Navigate to `/dashboard`
   - Ensure Socket.IO connection is established (check browser console for connection logs)

2. **Register New Walk-in Patient with Lab Tests**
   - Click "Register Walk-in"
   - Fill in patient details
   - Select lab tests (e.g., CBC)
   - Complete payment
   - Submit registration

3. **Verify Dashboard Updates**
   - Check that the lab queue widget updates automatically (no page refresh needed)
   - Verify the new patient appears in the queue with correct token (e.g., A001, A002)
   - Check browser console for Socket.IO event logs:
     ```
     📤 [Socket] queue:item:added → tenant:xxx (A001)
     [Dashboard] Queue item added: { item: {...}, timestamp: "..." }
     ```

4. **Register Patient with Imaging Tests**
   - Register another patient with imaging tests (e.g., X-Ray)
   - Verify imaging queue widget updates automatically
   - Check console for imaging event logs

5. **Register Patient with Both Lab and Imaging**
   - Register patient with both lab and imaging tests
   - Verify both widgets update correctly
   - Verify patient created event is emitted only once

### Expected Console Logs

**Successful Lab Order Registration:**

```
[API] Received registration request: {...}
[API] Creating new patient: John Doe
[API] Created new patient with ID: xxx MRN: DIAG-0001
📤 [Socket] queue:item:added → tenant:xxx (A001)
📤 [Socket] patient:created → tenant:xxx (DIAG-0001)
[Dashboard] Queue item added: {...}
[API] Registration result: {...}
```

**Successful Imaging Order Registration:**

```
[API] Received registration request: {...}
📤 [Socket] imaging-order:created → tenant:xxx (IMG-20260124-001)
[Imaging Queue] Update event received
[API] Registration result: {...}
```

**Widget Update:**

```
[Dashboard] Queue updated event received: {...}
[Imaging Queue] Update event received
```

## Files Modified

1. **packages/services/src/diagnostic/queue-service.ts** ⭐ **NEW FIX**
   - Fixed `getActiveQueue()` to use actual `queueToken` from database instead of regenerating from array index
   - This was the root cause of the widget not updating

2. **apps/diagnostic-center/app/api/queue/register/route.ts** (Previously fixed)
   - Fixed `labOrder` variable scoping
   - Migrated to `SocketEvents` class for event emission
   - Removed direct `getSocketServer()` usage
   - Added imaging order event emission with `emitImagingOrderCreated()`

3. **apps/diagnostic-center/lib/socket/socket-events.ts** (Previously fixed)
   - Added `emitImagingOrderCreated()` method for imaging order events

## Next Steps

1. **Test the implementation** following the manual testing steps above
2. **Monitor console logs** to ensure events are being emitted and received correctly
3. **Verify widget updates** happen automatically without page refresh
4. **Consider migrating imaging events** to use `SocketEvents` class for consistency

## Potential Improvements

1. **Optimize imaging order fetch**
   - Currently fetching the full imaging order after creation just to get patient name
   - Could store patient name in result object during creation to avoid extra DB query

2. **Fetch patient data with lab order**
   - Currently using patient data from request for event emission
   - Could enhance `LabOrderService.getMostRecentOrderForPatient()` to include patient details

3. **Add queue:updated event**
   - Currently only emitting `queue:item:added` and `imaging-order:created`
   - Could also emit `queue:updated` for full queue refresh (though widgets already refetch on item:added)

## References

- Socket.IO Event Types: `apps/diagnostic-center/lib/socket/socket-types.ts`
- Centralized Event Emitter: `apps/diagnostic-center/lib/socket/socket-events.ts`
- Dashboard Context: `apps/diagnostic-center/components/dashboard/dashboard-context.tsx`
- Socket Event Hooks: `apps/diagnostic-center/lib/socket/use-socket-events.ts`
- Walk-in Registration Flow: `.kiro/analysis/walk-in-registration-flow.md`
