# Socket.IO Event Naming Fix

## Issue

The active queue widget was not updating in real-time because of inconsistent Socket.IO event naming.

## Root Cause

Two different event names were being used across the codebase:

- **`"queue:updated"`** (with colon) - Used in most places
- **`"queue-update"`** (with hyphen) - Used in 2 places

This caused a mismatch where:

- The API emitted `"queue:updated"` events
- The client listened for `"queue-update"` events
- Result: Events were emitted but never received

## Files Fixed

### 1. `apps/diagnostic-center/lib/use-socket.ts`

**Before:**

```typescript
socket.on("queue-update", callback);
socket.off("queue-update", callback);
```

**After:**

```typescript
socket.on("queue:updated", callback);
socket.off("queue:updated", callback);
```

### 2. `apps/diagnostic-center/lib/socket-server.ts`

**Before:**

```typescript
export function emitQueueUpdate(tenantId: string, queueData: any) {
  if (io) {
    io.to(`tenant:${tenantId}`).emit("queue-update", queueData);
  }
}
```

**After:**

```typescript
export function emitQueueUpdate(tenantId: string, queueData: any) {
  if (io) {
    io.to(`tenant:${tenantId}`).emit("queue:updated", queueData);
  }
}
```

## Standard Event Naming Convention

All Socket.IO events now follow the pattern: `"namespace:action"`

### Queue Events

- `queue:updated` - Entire queue updated
- `queue:item:added` - New item added to queue
- `queue:item:updated` - Queue item updated
- `queue:item:removed` - Queue item removed/completed

### Lab Order Events

- `lab-order:created` - New lab order created
- `lab-order:collected` - Sample collected
- `lab-order:results-entered` - Results entered
- `lab-order:rejected` - Order rejected

### Imaging Order Events

- `imaging-order:created` - New imaging order created
- `imaging-order:started` - Imaging started
- `imaging-order:completed` - Imaging completed
- `imaging-order:rejected` - Order rejected

### Result Events

- `lab-result:verified` - Result verified
- `lab-result:released` - Result released to patient

### Appointment Events

- `appointment:created` - New appointment created
- `appointment:updated` - Appointment updated
- `appointment:confirmed` - Appointment confirmed
- `appointment:rescheduled` - Appointment rescheduled
- `appointment:cancelled` - Appointment cancelled
- `appointment:checked-in` - Patient checked in

### Patient Events

- `patient:created` - New patient created

### Notification Events

- `notification` - System notification
- `notification:personal` - Personal user notification

## Testing

After this fix, the active queue widget should:

1. Update in real-time when new walk-in patients are registered
2. Show the correct queue count
3. Display queue items with their tokens (A001, A002, etc.)

## Related Files

- `apps/diagnostic-center/lib/socket/socket-events.ts` - Centralized event emitter (already using correct names)
- `apps/diagnostic-center/lib/socket/socket-types.ts` - TypeScript event definitions (already using correct names)
- `apps/diagnostic-center/lib/socket/use-socket-events.ts` - Socket event hooks (already using correct names)
- `apps/diagnostic-center/app/api/queue/register/route.ts` - Registration API (already using correct names)

## Impact

- ✅ Active queue widget now updates in real-time
- ✅ Dashboard shows accurate queue counts
- ✅ All Socket.IO events use consistent naming
- ✅ No breaking changes (only fixing broken functionality)
