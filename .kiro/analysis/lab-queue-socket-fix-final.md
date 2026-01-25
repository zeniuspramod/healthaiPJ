# Lab Queue Socket.IO Fix - Final Solution

## Problem

Lab queue widget was not updating automatically when new orders were registered, but imaging queue was working perfectly. After page refresh, the lab queue would show the new orders.

## Root Cause

The `dashboard-context.tsx` had a dependency array issue in the Socket.IO event listener `useEffect`. The dependency array was `[socket, connected]` but was missing `tenantId` and `refreshData`. This caused the event listeners to be registered before the tenant was loaded, or not re-registered when dependencies changed.

In React Strict Mode (development), the effect runs twice on mount:

1. First run: `socket=null, connected=false` → early return, no listeners registered
2. Socket connects: `connected` changes to `true`
3. Effect should re-run, but if `tenantId` is still loading, listeners get registered without proper context
4. When `tenantId` loads, effect doesn't re-run because `tenantId` wasn't in dependency array

The imaging queue worked because it doesn't depend on `tenantId` for its event listeners.

## Evidence

- Server logs showed event was being emitted: `📤 [Socket] queue:item:added → tenant:xxx (A007)`
- Imaging queue console logs showed: `[Imaging Queue] Update event received`
- Lab queue console logs were **missing** - no `[Dashboard] Queue item added` logs
- After manual page refresh, the lab queue would update correctly

This proved that:

1. ✅ Socket.IO event was being emitted from server
2. ✅ Database had the correct data (refresh worked)
3. ❌ Dashboard context was NOT receiving the Socket.IO event

## Solution Implemented

### 1. Fixed Dependency Array in Socket Event Listener useEffect

The critical issue was that the `useEffect` for registering Socket.IO event listeners was missing `tenantId` and `refreshData` from its dependency array.

**File**: `apps/diagnostic-center/components/dashboard/dashboard-context.tsx`

**Before**:

```typescript
useEffect(() => {
  if (!socket || !connected) {
    console.log(
      "[Dashboard] Socket not connected yet, socket:",
      !!socket,
      "connected:",
      connected,
    );
    return;
  }

  console.log("[Dashboard] Setting up Socket.IO event listeners");

  const handleQueueItemAdded = (data: any) => {
    console.log("[Dashboard] Queue item added:", data);
    refreshData();
  };

  // ... more handlers

  socket.on("queue:item:added", handleQueueItemAdded);
  // ... more listeners

  return () => {
    socket.off("queue:item:added", handleQueueItemAdded);
    // ... cleanup
  };
}, [socket, connected]); // ❌ Missing tenantId and refreshData
```

**After**:

```typescript
useEffect(() => {
  if (!socket || !connected || !tenantId) {
    console.log(
      "[Dashboard] Socket not ready - socket:",
      !!socket,
      "connected:",
      connected,
      "tenantId:",
      !!tenantId,
    );
    return;
  }

  console.log(
    "[Dashboard] Setting up Socket.IO event listeners for tenant:",
    tenantId,
  );

  const handleQueueItemAdded = (data: any) => {
    console.log("[Dashboard] Queue item added:", data);
    refreshData();
  };

  // ... more handlers

  socket.on("queue:item:added", handleQueueItemAdded);
  // ... more listeners

  return () => {
    socket.off("queue:item:added", handleQueueItemAdded);
    // ... cleanup
  };
}, [socket, connected, tenantId, refreshData]); // ✅ All dependencies included
```

**Why this fixes the issue**:

- The effect now waits for `tenantId` to be loaded before registering listeners
- When `refreshData` reference changes (due to `tenantId` change), listeners are re-registered with the correct closure
- No infinite loop because `refreshData` is wrapped in `useCallback([tenantId])`

### 2. Fixed Event Data Structure

Updated the register API to include both `token` and `queueToken` fields for backward compatibility.

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`

```typescript
SocketEvents.emitQueueItemAdded(user.tenantId, {
  id: labOrder.id,
  patientName: `${patient.firstName} ${patient.lastName}`,
  mrn: labOrder.mrn || "Pending",
  status: labOrder.status,
  priority: "routine",
  timestamp: new Date().toISOString(),
  token: labOrder.queueToken, // Added for consistency
  queueToken: labOrder.queueToken, // Keep for backward compatibility
  orderNumber: labOrder.orderNumber,
});
```

### 3. Updated Socket Type Definitions

Added `token` and `queueToken` fields to the `QueueItem` interface.

**File**: `apps/diagnostic-center/lib/socket/socket-types.ts`

```typescript
export interface QueueItem {
  id: string;
  patientName: string;
  mrn: string;
  status: string;
  priority?: string;
  timestamp: string;
  token?: string; // Queue token (e.g., A001, A002)
  queueToken?: string; // Alternative field name for queue token
  orderNumber?: string; // Order number
}
```

### 4. Enhanced Logging

Added comprehensive logging to track:

- Socket connection status
- Event listener registration
- Event reception
- Data refresh triggers
- Fetched data

## Why This Fix Works

### The Issue: Missing Dependencies

The `useEffect` for registering Socket.IO event listeners had an incomplete dependency array:

```typescript
useEffect(() => {
  // ... register listeners that call refreshData()
}, [socket, connected]); // ❌ Missing tenantId and refreshData
```

This caused several problems:

1. **Stale Closures**: Event handlers captured old versions of `refreshData` that referenced stale `tenantId`
2. **Timing Issues**: Listeners might be registered before `tenantId` was loaded
3. **No Re-registration**: When `tenantId` changed, listeners weren't updated with new context

### The Fix: Complete Dependencies

```typescript
useEffect(() => {
  if (!socket || !connected || !tenantId) return;
  // ... register listeners that call refreshData()
}, [socket, connected, tenantId, refreshData]); // ✅ All dependencies
```

This ensures:

- ✅ Event listeners are only registered when socket is connected AND tenant is loaded
- ✅ Handlers always have access to current `refreshData` function
- ✅ Listeners are re-registered when any dependency changes
- ✅ No infinite loop because `refreshData` is memoized with `useCallback([tenantId])`

### Why Imaging Queue Worked

The imaging queue component doesn't depend on `tenantId` for its event listeners:

```typescript
useEffect(() => {
  if (!socket || !connected) return;

  const handleUpdate = () => fetchImagingQueue(); // No external dependencies
  socket.on("imaging-order:created", handleUpdate);

  return () => socket.off("imaging-order:created", handleUpdate);
}, [socket, connected]); // ✅ Complete dependencies for this component
```

The `fetchImagingQueue` function is defined inside the component and doesn't use any props or state, so it doesn't need to be in the dependency array.

## Testing Instructions

1. **Open Dashboard**: Navigate to `/dashboard`
2. **Check Console**: Look for:

   ```
   [Socket] Connected! Socket ID: xxx
   [Socket] Joining tenant room: xxx
   [Dashboard] Socket not ready - socket: true connected: true tenantId: false
   [Dashboard] Socket not ready - socket: true connected: true tenantId: true
   [Dashboard] Setting up Socket.IO event listeners for tenant: xxx
   [Dashboard] Socket.IO event listeners registered successfully
   ```

   Note: You may see "Socket not ready" logs multiple times due to React Strict Mode in development. The important thing is that you eventually see "Setting up Socket.IO event listeners" after the tenant is loaded.

3. **Register Lab Order**: Create a new walk-in patient with lab tests

4. **Verify Console Logs**:

   ```
   📤 [Socket] queue:item:added → tenant:xxx (A007)
   [Dashboard] Queue item added: { item: {...}, timestamp: "..." }
   [Dashboard] Refreshing queue data for tenant: xxx
   [Dashboard] Fetched queue data: [...]
   ```

5. **Verify Widget Updates**: The lab queue widget should show the new order immediately without page refresh

## Files Modified

1. **apps/diagnostic-center/components/dashboard/dashboard-context.tsx**
   - Replaced `useQueueUpdates` hook with direct `useSocket()` usage
   - Added `useCallback` for `refreshData` function
   - Enhanced logging for debugging
   - Proper dependency tracking in `useEffect`

2. **apps/diagnostic-center/app/api/queue/register/route.ts**
   - Added `token` field to Socket.IO event data
   - Kept `queueToken` for backward compatibility

3. **apps/diagnostic-center/lib/socket/socket-types.ts**
   - Added `token`, `queueToken`, and `orderNumber` fields to `QueueItem` interface

4. **packages/services/src/diagnostic/queue-service.ts** (Previous fix)
   - Fixed `getActiveQueue()` to use actual `queueToken` from database

## Expected Behavior After Fix

### Lab Queue Widget

- ✅ Updates immediately when new lab order is registered
- ✅ Shows correct queue token (A001, A002, etc.)
- ✅ No page refresh needed
- ✅ Console logs show event reception and data refresh

### Imaging Queue Widget

- ✅ Continues to work as before
- ✅ Updates immediately when new imaging order is registered

### Both Widgets

- ✅ Use the same Socket.IO connection pattern
- ✅ Receive events from the same tenant room
- ✅ Refresh data automatically on events

## Comparison: Before vs After

### Before

- Imaging queue: ✅ Working
- Lab queue: ❌ Not updating (required page refresh)
- Socket.IO events: ✅ Being emitted
- Event reception: ❌ Not received by dashboard context

### After

- Imaging queue: ✅ Working
- Lab queue: ✅ Working (updates automatically)
- Socket.IO events: ✅ Being emitted
- Event reception: ✅ Received by dashboard context

## Why useQueueUpdates Hook Failed (Previous Attempt)

The initial attempt used a `useQueueUpdates` hook, which had issues with:

1. **Stale Closures**: The callback functions captured old versions of `refreshData`
2. **Dependency Tracking**: The hook didn't properly track dependencies
3. **Event Listener Timing**: Listeners were registered before socket connected
4. **Cleanup Issues**: Event listeners weren't properly removed

However, the real issue was simpler: **missing dependencies in the useEffect array**. Once we added all dependencies (`socket`, `connected`, `tenantId`, `refreshData`), the direct socket pattern worked perfectly.

## Lessons Learned

1. **Complete Dependency Arrays**: Always include ALL dependencies in `useEffect` and `useCallback` arrays
2. **Check for Stale Closures**: If event handlers use external functions/state, ensure they're in the dependency array
3. **Wait for All Prerequisites**: Don't register event listeners until all required data (like `tenantId`) is loaded
4. **Use useCallback for Memoization**: Wrap functions in `useCallback` to prevent unnecessary re-renders while maintaining correct dependencies
5. **Comprehensive Logging**: Add logs at every step to track event flow and identify timing issues
6. **Test Event Reception**: Don't assume events are being received - verify with console logs
7. **React Strict Mode**: Remember that effects run twice in development, which can help catch dependency issues
