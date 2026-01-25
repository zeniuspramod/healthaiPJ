# Active Queue vs Imaging Queue - Deep Dive Analysis

## Executive Summary

**Problem**: Imaging Queue updates automatically via Socket.IO, but Active Queue (Lab Queue) does NOT update automatically. Both widgets are on the same dashboard page, use the same Socket.IO connection, but behave differently.

**Status**: The fix has been applied to `dashboard-context.tsx` but needs testing to confirm it works.

---

## Architecture Overview

### Component Hierarchy

```
DashboardPage
├── DashboardProvider (dashboard-context.tsx)
│   └── Provides: activeQueue, refreshQueue, isLoading
│       └── Uses: useSocket() from socket-provider.tsx
│
├── ActiveQueueDisplay (active-queue-display.tsx)
│   └── Consumes: activeQueue from DashboardProvider
│   └── Does NOT use Socket.IO directly
│
└── ImagingQueueDisplay (imaging-queue-display.tsx)
    └── Uses: useSocket() directly from socket-provider.tsx
    └── Manages its own state: imagingQueue
```

---

## Key Differences

### 1. Data Source

| Aspect               | Active Queue (Lab)              | Imaging Queue                          |
| -------------------- | ------------------------------- | -------------------------------------- |
| **Data Provider**    | DashboardProvider context       | Component's own state                  |
| **API Endpoint**     | `/api/queue/active`             | `/api/imaging-queue`                   |
| **Service Method**   | `QueueService.getActiveQueue()` | `ImagingOrderService.getActiveQueue()` |
| **Database Table**   | `lab_orders`                    | `imaging_orders`                       |
| **State Management** | Context (shared)                | Local state (isolated)                 |

### 2. Socket.IO Event Listeners

#### Active Queue (Lab) - Via DashboardProvider

```typescript
// Location: dashboard-context.tsx
const { socket, connected } = useSocket();

useEffect(() => {
  if (!socket || !connected || !tenantId) return;

  // Event handlers
  socket.on("queue:updated", handleQueueUpdate);
  socket.on("queue:item:added", handleQueueItemAdded);
  socket.on("queue:item:updated", handleQueueItemUpdated);
  socket.on("queue:item:removed", handleQueueItemRemoved);

  return () => {
    socket.off("queue:updated", handleQueueUpdate);
    socket.off("queue:item:added", handleQueueItemAdded);
    socket.off("queue:item:updated", handleQueueItemUpdated);
    socket.off("queue:item:removed", handleQueueItemRemoved);
  };
}, [socket, connected, tenantId, refreshData]);
```

**Dependencies**: `socket`, `connected`, `tenantId`, `refreshData`

#### Imaging Queue - Direct in Component

```typescript
// Location: imaging-queue-display.tsx
const { socket, connected } = useSocket();

useEffect(() => {
  if (!socket || !connected) return;

  const handleQueueUpdate = () => {
    fetchImagingQueue(); // Defined in same component
  };

  socket.on("queue:updated", handleQueueUpdate);
  socket.on("imaging-order:created", handleQueueUpdate);
  socket.on("imaging-order:started", handleQueueUpdate);
  socket.on("imaging-order:completed", handleQueueUpdate);
  socket.on("queue:item:added", handleQueueUpdate);

  return () => {
    socket.off("queue:updated", handleQueueUpdate);
    socket.off("imaging-order:created", handleQueueUpdate);
    socket.off("imaging-order:started", handleQueueUpdate);
    socket.off("imaging-order:completed", handleQueueUpdate);
    socket.off("queue:item:added", handleQueueUpdate);
  };
}, [socket, connected]);
```

**Dependencies**: `socket`, `connected` (NO external dependencies)

### 3. Socket.IO Events Emitted

#### For Lab Orders (from register API)

```typescript
// Event: queue:item:added
SocketEvents.emitQueueItemAdded(user.tenantId, {
  id: labOrder.id,
  patientName: `${patient.firstName} ${patient.lastName}`,
  mrn: labOrder.mrn || "Pending",
  status: labOrder.status,
  priority: "routine",
  timestamp: new Date().toISOString(),
  token: labOrder.queueToken,
  queueToken: labOrder.queueToken,
  orderNumber: labOrder.orderNumber,
});
```

#### For Imaging Orders (from register API)

```typescript
// Event: imaging-order:created
SocketEvents.emitImagingOrderCreated(user.tenantId, {
  orderId: imagingOrder.id,
  orderNumber: imagingOrder.orderNumber,
  patientName: `${patient.firstName} ${patient.lastName}`,
  queueToken: imagingOrder.queueToken,
});
```

---

## Root Cause Analysis

### The REAL Issue: Provider Hierarchy Bug

**Critical Bug Found**: The provider hierarchy in `dashboard-layout.tsx` was incorrect:

```tsx
// ❌ WRONG - DashboardProvider outside SocketProvider
<DashboardProvider>
  {" "}
  ← Tries to use useSocket()
  <SocketProvider>
    {" "}
    ← Provides socket context
    {children}
  </SocketProvider>
</DashboardProvider>
```

**What happened**:

1. `DashboardProvider` mounts and tries to call `useSocket()`
2. `SocketProvider` hasn't mounted yet, so context doesn't exist
3. `useSocket()` returns the default context value: `{ socket: null, connected: false }`
4. Even after `SocketProvider` mounts and creates the socket, `DashboardProvider` still has the stale context
5. Event listeners are NEVER registered because `socket` is always `null`

**The Fix**:

```tsx
// ✅ CORRECT - SocketProvider outside DashboardProvider
<SocketProvider>
  {" "}
  ← Provides socket context FIRST
  <DashboardProvider>
    {" "}
    ← Can now use useSocket()
    {children}
  </DashboardProvider>
</SocketProvider>
```

### Why Imaging Queue Worked

### Why Imaging Queue Worked

The imaging queue component is rendered **inside** the `SocketProvider`, so it has access to the socket context:

```
SocketProvider (provides context)
  └── DashboardProvider
      └── DashboardPage
          └── ImagingQueueDisplay (can access socket context ✓)
```

Even though `DashboardProvider` couldn't access the socket, `ImagingQueueDisplay` could because it's a child component that's rendered inside the `SocketProvider`.

### Why Active Queue (Lab) Failed

The active queue data comes from `DashboardProvider`, which was trying to use `useSocket()` **before** `SocketProvider` was mounted:

```
DashboardProvider (tries to use socket context ✗)
  └── SocketProvider (provides context, but too late)
      └── DashboardPage
          └── ActiveQueueDisplay (gets data from DashboardProvider)
```

1. **Simple Dependencies**: Only depends on `socket` and `connected`
2. **Self-Contained**: `fetchImagingQueue()` is defined in the same component
3. **No External State**: Doesn't depend on context or props
4. **Immediate Registration**: Listeners register as soon as socket connects

### Why Active Queue (Lab) Fails

The issue is in `dashboard-context.tsx`:

#### The Problem (Before Fix)

```typescript
useEffect(() => {
  if (!socket || !connected) {
    console.log("[Dashboard] Socket not connected yet");
    return;
  }

  // Register event listeners...
}, [socket, connected]); // ❌ MISSING: tenantId, refreshData
```

**What happens**:

1. Component mounts → `socket=null, connected=false, tenantId=null`
2. User loads → `tenantId` becomes available
3. Socket connects → `connected=true`
4. Effect runs with `socket=✓, connected=✓` but `tenantId` might still be loading
5. Event listeners register with **stale closure** of `refreshData` that has old `tenantId`
6. When `tenantId` loads, effect doesn't re-run (not in dependency array)
7. Event handlers call `refreshData()` with stale `tenantId=null`
8. API call fails or returns empty data

#### The Fix (Applied)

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

  // Register event listeners...
}, [socket, connected, tenantId, refreshData]); // ✅ ALL dependencies
```

**Why this works**:

1. Waits for ALL prerequisites: `socket`, `connected`, AND `tenantId`
2. Re-runs when `refreshData` changes (which happens when `tenantId` changes)
3. Event handlers always have current closure with correct `tenantId`
4. No stale closures

---

## Data Flow Comparison

### Active Queue (Lab) Flow

```
1. User registers lab order
   ↓
2. API: /api/queue/register
   ↓
3. LabOrderService.createOrder() → Creates lab_order with queueToken
   ↓
4. SocketEvents.emitQueueItemAdded(tenantId, {...})
   ↓
5. Socket.IO emits: "queue:item:added" → tenant:xxx
   ↓
6. DashboardProvider receives event (if listeners registered)
   ↓
7. Calls refreshData()
   ↓
8. Fetches /api/queue/active
   ↓
9. QueueService.getActiveQueue(tenantId)
   ↓
10. Updates activeQueue state
   ↓
11. ActiveQueueDisplay re-renders with new data
```

### Imaging Queue Flow

```
1. User registers imaging order
   ↓
2. API: /api/queue/register
   ↓
3. ImagingOrderService.createOrder() → Creates imaging_order with queueToken
   ↓
4. SocketEvents.emitImagingOrderCreated(tenantId, {...})
   ↓
5. Socket.IO emits: "imaging-order:created" → tenant:xxx
   ↓
6. ImagingQueueDisplay receives event (listeners always registered)
   ↓
7. Calls fetchImagingQueue()
   ↓
8. Fetches /api/imaging-queue
   ↓
9. ImagingOrderService.getActiveQueue(tenantId)
   ↓
10. Updates imagingQueue state
   ↓
11. Component re-renders with new data
```

---

## React Strict Mode Impact

In development, React Strict Mode runs effects **twice** to help catch bugs:

### First Mount (Strict Mode)

```
1. Effect runs: socket=null, connected=false, tenantId=null → early return
2. Effect cleanup runs (unmount simulation)
3. Effect runs again: socket=null, connected=false, tenantId=null → early return
```

### Socket Connects

```
4. Socket connects: connected=true
5. Effect should re-run because dependency changed
```

### The Bug

If `tenantId` is not in the dependency array:

- Effect re-runs with `socket=✓, connected=✓, tenantId=null`
- Listeners register with stale closure
- When `tenantId` loads later, effect doesn't re-run
- Handlers call `refreshData()` with `tenantId=null`

### The Fix

With `tenantId` in dependency array:

- Effect waits until `socket=✓, connected=✓, tenantId=✓`
- Listeners register with correct closure
- When `tenantId` changes, effect re-runs and updates listeners

---

## Testing Checklist

### Before Testing

1. Clear browser console
2. Open Network tab
3. Open dashboard page

### Expected Console Logs (After Fix)

#### On Page Load

```
[Socket] Initializing connection for user: xxx
[Socket] Connected! Socket ID: xxx
[Socket] Joining tenant room: xxx
[Dashboard] Socket not ready - socket: true connected: true tenantId: false
[Dashboard] Socket not ready - socket: true connected: true tenantId: false
[Dashboard] Socket not ready - socket: true connected: true tenantId: true
[Dashboard] Setting up Socket.IO event listeners for tenant: xxx
[Dashboard] Socket.IO event listeners registered successfully
```

**Note**: You may see "Socket not ready" multiple times due to React Strict Mode. The key is seeing "Setting up Socket.IO event listeners" AFTER tenantId is loaded.

#### On Lab Order Registration

```
📤 [Socket] queue:item:added → tenant:xxx (A007)
[Dashboard] Queue item added: { item: {...}, timestamp: "..." }
[Dashboard] Refreshing queue data for tenant: xxx
[Dashboard] Fetched queue data: [...]
```

#### On Imaging Order Registration

```
📤 [Socket] imaging-order:created → tenant:xxx (IMG-xxx)
[Imaging Queue] Update event received
```

### What to Verify

1. **Lab Queue Widget**:
   - [ ] Shows new order immediately (no page refresh)
   - [ ] Displays correct queue token (A001, A002, etc.)
   - [ ] Console shows event reception logs

2. **Imaging Queue Widget**:
   - [ ] Continues to work as before
   - [ ] Shows new order immediately
   - [ ] Displays correct queue token (I001, I002, etc.)

3. **Both Widgets**:
   - [ ] Update simultaneously when orders are created
   - [ ] No errors in console
   - [ ] No duplicate event listeners

---

## Potential Issues to Watch For

### 1. Infinite Loop

**Symptom**: Console floods with logs, page becomes unresponsive

**Cause**: `refreshData` not wrapped in `useCallback` or missing dependencies

**Solution**: Ensure `refreshData` is defined as:

```typescript
const refreshData = useCallback(async () => {
  // ... fetch logic
}, [tenantId]);
```

### 2. Stale Data

**Symptom**: Widget shows old data even after event received

**Cause**: Event handler has stale closure of `refreshData`

**Solution**: Include `refreshData` in useEffect dependency array

### 3. Multiple Event Listeners

**Symptom**: Same event triggers multiple times

**Cause**: Effect cleanup not removing listeners properly

**Solution**: Ensure cleanup function removes all listeners:

```typescript
return () => {
  socket.off("queue:updated", handleQueueUpdate);
  socket.off("queue:item:added", handleQueueItemAdded);
  // ... all listeners
};
```

### 4. Events Not Received

**Symptom**: No console logs when event is emitted

**Cause**: Listeners not registered or socket not connected

**Solution**: Check console for "Setting up Socket.IO event listeners" log

---

## Comparison Table

| Feature              | Active Queue (Lab)                                                              | Imaging Queue                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Component**        | `active-queue-display.tsx`                                                      | `imaging-queue-display.tsx`                                                                                      |
| **Data Source**      | Context (`DashboardProvider`)                                                   | Local state                                                                                                      |
| **Socket Listeners** | In `dashboard-context.tsx`                                                      | In component                                                                                                     |
| **Dependencies**     | `socket`, `connected`, `tenantId`, `refreshData`                                | `socket`, `connected`                                                                                            |
| **Events Listened**  | `queue:updated`, `queue:item:added`, `queue:item:updated`, `queue:item:removed` | `queue:updated`, `imaging-order:created`, `imaging-order:started`, `imaging-order:completed`, `queue:item:added` |
| **Event Emitted**    | `queue:item:added`                                                              | `imaging-order:created`                                                                                          |
| **API Endpoint**     | `/api/queue/active`                                                             | `/api/imaging-queue`                                                                                             |
| **Service**          | `QueueService`                                                                  | `ImagingOrderService`                                                                                            |
| **Database Table**   | `lab_orders`                                                                    | `imaging_orders`                                                                                                 |
| **Token Prefix**     | `A001, A002...`                                                                 | `I001, I002...`                                                                                                  |
| **Status Values**    | `waiting`, `sampling`, `processing`, `billing`, `completed`                     | `scheduled`, `in_progress`, `completed`, `cancelled`                                                             |
| **Working?**         | ❌ NO (before fix) / ✅ YES (after fix)                                         | ✅ YES                                                                                                           |

---

## Recommendations

### Short Term (Immediate)

1. ✅ **DONE**: Fix dependency array in `dashboard-context.tsx`
2. **TODO**: Test the fix with real lab order registration
3. **TODO**: Verify console logs match expected output

### Medium Term (Next Sprint)

1. **Unify Architecture**: Consider moving Active Queue to use the same pattern as Imaging Queue (direct socket listeners in component)
2. **Consolidate Events**: Use consistent event names (`lab-order:created` instead of `queue:item:added`)
3. **Type Safety**: Add TypeScript interfaces for all Socket.IO events

### Long Term (Future)

1. **Custom Hook**: Create `useQueueUpdates()` hook that properly handles dependencies
2. **Event Documentation**: Document all Socket.IO events in a central location
3. **Testing**: Add integration tests for Socket.IO event flow

---

## Conclusion

The Active Queue (Lab) was not updating because the Socket.IO event listeners were registered with **stale closures** due to missing dependencies in the `useEffect` array. The Imaging Queue worked because it had no external dependencies and registered listeners immediately when the socket connected.

The fix adds `tenantId` and `refreshData` to the dependency array, ensuring:

- Listeners are only registered when all prerequisites are ready
- Event handlers always have access to current state
- No stale closures or race conditions

**Next Step**: Test the fix by registering a new lab order and verifying the Active Queue updates automatically without page refresh.

---

## CRITICAL BUG FOUND: Provider Hierarchy

### The Real Root Cause

The actual bug was in `dashboard-layout.tsx` - the provider hierarchy was **backwards**:

```tsx
// ❌ WRONG ORDER
<DashboardProvider>
  {" "}
  ← Tries to call useSocket()
  <SocketProvider>
    {" "}
    ← Provides socket context
    {children}
  </SocketProvider>
</DashboardProvider>
```

**What happened**:

1. `DashboardProvider` mounts first
2. It tries to call `useSocket()` to get socket context
3. But `SocketProvider` hasn't mounted yet!
4. `useSocket()` returns default context: `{ socket: null, connected: false }`
5. Even after `SocketProvider` mounts, `DashboardProvider` keeps the stale context
6. `socket` is always `null`, so event listeners are NEVER registered

### The Fix

```tsx
// ✅ CORRECT ORDER
<SocketProvider>
  {" "}
  ← Provides socket context FIRST
  <DashboardProvider>
    {" "}
    ← Can now access socket context
    {children}
  </DashboardProvider>
</SocketProvider>
```

**File**: `apps/diagnostic-center/components/dashboard/dashboard-layout.tsx`

### Why This Explains Everything

- **Imaging Queue worked**: It's rendered inside `SocketProvider`, so it could access the socket
- **Lab Queue failed**: It got data from `DashboardProvider`, which couldn't access the socket
- **Console showed `socket: false`**: Because `socket` was literally `null` in the context

### Expected Logs After Fix

```
[Socket] Initializing connection for user: xxx
[Socket] Connected! Socket ID: xxx
[Socket] Joining tenant room: xxx
[Dashboard] useEffect triggered - socket: EXISTS connected: true tenantId: EXISTS
[Dashboard] ✅ ALL CONDITIONS MET - Setting up Socket.IO event listeners for tenant: xxx
[Dashboard] Socket.IO event listeners registered successfully
```

**IMPORTANT**: Clear browser cache and hard reload after this fix!
