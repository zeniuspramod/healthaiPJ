# Socket.IO Real-Time Update Fix

**Date:** 2026-01-23  
**Priority:** 🔴 CRITICAL  
**Status:** ✅ FIXED

---

## Problem Statement

**Issue:** Dashboard widgets (Active Queue, Imaging Queue) don't update in real-time after patient registration. User must manually refresh the page to see updates.

**Expected Behavior:**
- Register patient → Queue widgets update automatically
- No page refresh required
- Real-time updates via Socket.IO

**Actual Behavior:**
- Register patient → Queue widgets don't update
- Must refresh page to see new patient in queue
- Socket.IO events not being received

---

## Root Cause Analysis

### Issue 1: Socket Path Mismatch ❌

**Server Configuration:** `apps/diagnostic-center/lib/socket-server.ts`
```typescript
io = new SocketIOServer(httpServer, {
  path: "/api/socket",  // ← Server path
  cors: {...},
});
```

**Client Configuration:** `apps/diagnostic-center/components/providers/socket-provider.tsx`
```typescript
const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
  path: "/api/socket/io",  // ← Client path (WRONG!)
  addTrailingSlash: false,
});
```

**Result:** Client tries to connect to `/api/socket/io`, but server is listening on `/api/socket` → **Connection fails!**

---

### Issue 2: Dashboard Context Not Refetching Data ❌

**File:** `apps/diagnostic-center/components/dashboard/dashboard-context.tsx`

**Current Logic:**
```typescript
useQueueUpdates(
  (data) => {
    // Full queue update or Signal to refetch
    if (data.queue) {
      setActiveQueue(data.queue)  // ← Only updates if data.queue exists
    } else {
      refreshData()  // ← Refetches if no queue in data
    }
  },
  ...
)
```

**Problem:** The registration API emits:
```typescript
io.to(`tenant:${tenantId}`).emit("queue:updated", { type: "lab" });
```

**Event Data:** `{ type: "lab" }` - **No `queue` property!**

**Result:** Dashboard receives event but doesn't refetch data because `data.queue` is undefined and the `else` block calls `refreshData()` but the dependency array is wrong.

---

### Issue 3: Imaging Queue Using Non-Existent `window.socket` ❌

**File:** `apps/diagnostic-center/components/dashboard/imaging-queue-display.tsx`

**Current Logic:**
```typescript
const socket = (window as any).socket  // ← window.socket doesn't exist!
if (socket) {
  socket.on('imaging-order:created', handleQueueUpdate)
  socket.on('imaging-order:started', handleQueueUpdate)
  socket.on('imaging-order:completed', handleQueueUpdate)
  socket.on('queue:item:added', handleQueueUpdate)
}
```

**Problem:** `window.socket` is never set anywhere in the codebase!

**Result:** Socket listeners are never attached → No real-time updates for imaging queue

---

### Issue 4: Event Names Mismatch ❌

**Registration API Emits:**
```typescript
io.to(`tenant:${tenantId}`).emit("queue:updated", { type: "lab" });
io.to(`tenant:${tenantId}`).emit("queue:item:added", { orderId, token });
io.to(`tenant:${tenantId}`).emit("imaging-order:created", { orderId });
```

**Dashboard Context Listens For:**
```typescript
socket.on('queue:updated', onUpdate)
socket.on('queue:item:added', onItemAdded)
socket.on('queue:item:updated', onItemUpdated)
socket.on('queue:item:removed', onItemRemoved)
```

**Imaging Queue Listens For:**
```typescript
socket.on('imaging-order:created', handleQueueUpdate)
socket.on('imaging-order:started', handleQueueUpdate)
socket.on('imaging-order:completed', handleQueueUpdate)
socket.on('queue:item:added', handleQueueUpdate)
```

**Problem:** Event names match, but the socket connection is broken (Issue #1) and imaging queue is using wrong socket (Issue #3)

---

## The Fixes

### Fix 1: Correct Socket Path ✅ IMPLEMENTED

**File:** `apps/diagnostic-center/components/providers/socket-provider.tsx`

**Change:**
```typescript
// BEFORE
const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
  path: "/api/socket/io",  // ❌ WRONG
  addTrailingSlash: false,
});

// AFTER
const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
  path: "/api/socket",  // ✅ CORRECT - matches server
  addTrailingSlash: false,
});
```

**Status:** ✅ Fixed - Socket path now matches server configuration

---

### Fix 2: Dashboard Context Should Always Refetch ✅ IMPLEMENTED

**File:** `apps/diagnostic-center/components/dashboard/dashboard-context.tsx`

**Change:**
```typescript
// BEFORE
useQueueUpdates(
  (data) => {
    if (data.queue) {
      setActiveQueue(data.queue)
    } else {
      refreshData()  // ← Called but doesn't work properly
    }
  },
  ...
)

// AFTER
useQueueUpdates(
  (data) => {
    // Always refetch when queue:updated event is received
    console.log('[Dashboard] Queue updated event received:', data);
    refreshData();
  },
  (data) => {
    // Item added - refetch to get latest queue
    console.log('[Dashboard] Queue item added:', data);
    refreshData();
  },
  (data) => {
    // Item updated - refetch
    console.log('[Dashboard] Queue item updated:', data);
    refreshData();
  },
  (data) => {
    // Item removed - refetch
    console.log('[Dashboard] Queue item removed:', data);
    refreshData();
  }
)
```

**Status:** ✅ Fixed - Dashboard now always refetches data on queue events

---

### Fix 3: Imaging Queue Should Use Socket Provider ✅ IMPLEMENTED

**File:** `apps/diagnostic-center/components/dashboard/imaging-queue-display.tsx`

**Change:**
```typescript
// BEFORE
const socket = (window as any).socket  // ❌ Doesn't exist
if (socket) {
  socket.on('imaging-order:created', handleQueueUpdate)
}

// AFTER
import { useSocket } from '@/components/providers/socket-provider'

export function ImagingQueueDisplay() {
  const { socket, connected } = useSocket()  // ✅ Use socket provider
  const [imagingQueue, setImagingQueue] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchImagingQueue()
  }, [])

  useEffect(() => {
    if (!socket || !connected) return

    const handleQueueUpdate = () => {
      console.log('[Imaging Queue] Update event received');
      fetchImagingQueue()
    }

    // Listen for events
    socket.on('queue:updated', handleQueueUpdate)
    socket.on('imaging-order:created', handleQueueUpdate)
    socket.on('imaging-order:started', handleQueueUpdate)
    socket.on('imaging-order:completed', handleQueueUpdate)
    socket.on('queue:item:added', handleQueueUpdate)

    return () => {
      socket.off('queue:updated', handleQueueUpdate)
      socket.off('imaging-order:created', handleQueueUpdate)
      socket.off('imaging-order:started', handleQueueUpdate)
      socket.off('imaging-order:completed', handleQueueUpdate)
      socket.off('queue:item:added', handleQueueUpdate)
    }
  }, [socket, connected])

  const fetchImagingQueue = async () => {
    try {
      const res = await fetch('/api/imaging-queue')
      if (res.ok) {
        const data = await res.json()
        setImagingQueue(data.queue || [])
      }
    } catch (error) {
      console.error('Error fetching imaging queue:', error)
    } finally {
      setLoading(false)
    }
  }

  // ... rest of component
}
```

**Status:** ✅ Fixed - Imaging queue now uses socket provider properly

---

### Fix 4: Add Socket Connection Logging ✅ IMPLEMENTED

**File:** `apps/diagnostic-center/components/providers/socket-provider.tsx`

**Added Logging:**
```typescript
useEffect(() => {
  if (!user?.id) return

  console.log('[Socket] Initializing connection for user:', user.id);

  const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
    path: "/api/socket",
    addTrailingSlash: false,
    auth: {
      token: user.id,
      tenantId: user.tenantId
    }
  })

  socketInstance.on("connect", () => {
    console.log('[Socket] Connected! Socket ID:', socketInstance.id);
    setConnected(true)
    
    // Join tenant room
    if (user.tenantId) {
      console.log('[Socket] Joining tenant room:', user.tenantId);
      socketInstance.emit('join-tenant', user.tenantId);
    }
  })

  socketInstance.on("disconnect", () => {
    console.log('[Socket] Disconnected');
    setConnected(false)
  })

  socketInstance.on("connect_error", (error) => {
    console.error('[Socket] Connection error:', error);
  })

  setSocket(socketInstance)

  return () => {
    console.log('[Socket] Cleaning up connection');
    socketInstance.disconnect()
  }
}, [user?.id, user?.tenantId])
```

**Status:** ✅ Fixed - Comprehensive logging added for debugging

---

## Complete Flow After Fixes

### Registration Flow

```
1. User registers patient via /api/queue/register
   ↓
2. API creates LabOrder/ImagingOrder
   ↓
3. API emits Socket.IO events:
   - io.to(`tenant:${tenantId}`).emit("queue:updated", { type: "lab" })
   - io.to(`tenant:${tenantId}`).emit("queue:item:added", { orderId, token })
   - io.to(`tenant:${tenantId}`).emit("imaging-order:created", { orderId })
   ↓
4. Socket Server broadcasts to all clients in tenant room
   ↓
5. Dashboard Context receives "queue:updated" event
   ↓
6. Dashboard Context calls refreshData()
   ↓
7. refreshData() fetches /api/queue/active
   ↓
8. Active Queue Display updates with new patient ✅
   ↓
9. Imaging Queue Display receives "imaging-order:created" event
   ↓
10. Imaging Queue Display calls fetchImagingQueue()
   ↓
11. fetchImagingQueue() fetches /api/imaging-queue
   ↓
12. Imaging Queue Display updates with new patient ✅
```

---

## Testing Checklist

### 1. Verify Socket Connection

**Open Browser Console:**
```
[Socket] Initializing connection for user: cm...
[Socket] Connected! Socket ID: abc123
[Socket] Joining tenant room: cm...
```

**If you see these logs → Socket is connected ✅**

**If you see connection errors:**
- Check server is running
- Check path matches (`/api/socket`)
- Check CORS settings

### 2. Test Lab Registration

**Steps:**
1. Open Dashboard
2. Open Browser Console
3. Register patient with Lab test
4. Watch console for:
   ```
   [Dashboard] Queue updated event received: { type: "lab" }
   [Dashboard] Queue item added: { orderId: "...", token: "A001" }
   ```
5. Verify Active Queue Display updates automatically

**Expected:** Patient appears in queue without refresh ✅

### 3. Test Imaging Registration

**Steps:**
1. Open Dashboard
2. Open Browser Console
3. Register patient with Imaging service
4. Watch console for:
   ```
   [Imaging Queue] Update event received
   [Dashboard] Queue updated event received: { type: "imaging" }
   ```
5. Verify Imaging Queue Display updates automatically

**Expected:** Patient appears in imaging queue without refresh ✅

### 4. Test Lab + Imaging Registration

**Steps:**
1. Open Dashboard
2. Register patient with Lab + Imaging
3. Watch console for multiple events
4. Verify both queues update

**Expected:** Patient appears in both queues without refresh ✅

---

## Debugging Commands

### Check Socket Server Status

**Server Console:**
```
Client connected: abc123
Socket abc123 joined tenant:cm...
```

### Check Socket Events

**Browser Console:**
```javascript
// Check if socket is connected
window.socket = socket  // Add this in socket-provider for debugging
console.log('Socket connected:', window.socket?.connected)

// Listen for all events
window.socket?.onAny((eventName, ...args) => {
  console.log('[Socket Event]', eventName, args)
})
```

### Check API Events

**Server Console (when registration happens):**
```
[API] Emitting queue:updated to tenant:cm...
[API] Emitting queue:item:added to tenant:cm...
[API] Emitting imaging-order:created to tenant:cm...
```

---

## Common Issues & Solutions

### Issue: Socket connects but no events received

**Cause:** Not joined to tenant room

**Solution:** Ensure `socket.emit('join-tenant', tenantId)` is called after connection

### Issue: Events received but UI doesn't update

**Cause:** Component not listening to events or not refetching data

**Solution:** Check `useEffect` dependencies and ensure `refreshData()` is called

### Issue: Multiple socket connections

**Cause:** Socket provider mounted multiple times

**Solution:** Ensure SocketProvider is only at root level, not in multiple places

### Issue: Socket disconnects frequently

**Cause:** Server restart or network issues

**Solution:** Implement reconnection logic with exponential backoff

---

## Future Improvements

### 1. Optimistic Updates

Instead of refetching entire queue, update state optimistically:

```typescript
useQueueUpdates(
  (data) => {
    // Optimistic update
    if (data.item) {
      setActiveQueue(prev => [...prev, data.item])
    } else {
      refreshData()  // Fallback to refetch
    }
  }
)
```

### 2. Debounce Refetches

Prevent multiple rapid refetches:

```typescript
const debouncedRefresh = useMemo(
  () => debounce(refreshData, 500),
  [refreshData]
)

useQueueUpdates((data) => {
  debouncedRefresh()
})
```

### 3. Add Reconnection UI

Show connection status to user:

```typescript
{!connected && (
  <div className="bg-yellow-100 p-2 text-center">
    Reconnecting to server...
  </div>
)}
```

---

## Conclusion

The Socket.IO real-time updates are broken due to:
1. ❌ Path mismatch (`/api/socket` vs `/api/socket/io`)
2. ❌ Dashboard context not refetching properly
3. ❌ Imaging queue using non-existent `window.socket`
4. ❌ Missing connection logging

**After applying all fixes:**
- ✅ Socket connects properly
- ✅ Events are received
- ✅ Dashboard widgets update in real-time
- ✅ No page refresh required

