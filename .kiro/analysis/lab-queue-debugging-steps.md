# Lab Queue Widget Not Updating - Debugging Steps

## Changes Made

### 1. Fixed QueueService.getActiveQueue()

Changed token generation from array index to using actual database field:

```typescript
// Before
token: `A${(index + 1).toString().padStart(3, "0")}`,

// After
token: order.queueToken || "N/A",
```

### 2. Added useCallback to refreshData

Wrapped `refreshData` function in `useCallback` to prevent unnecessary re-creation on every render:

```typescript
const refreshData = useCallback(async () => {
  // ... function body
}, [tenantId]);
```

### 3. Added Enhanced Logging

Added detailed console logs to track:

- When refresh is triggered
- What data is fetched
- Any fetch errors

## Testing Instructions

### Step 1: Open Browser Console

Open the dashboard and open browser DevTools console (F12)

### Step 2: Check Socket.IO Connection

Look for these logs when page loads:

```
[Socket] Initializing connection for user: xxx
[Socket] Connected! Socket ID: xxx
[Socket] Joining tenant room: xxx
```

If you don't see these, the Socket.IO connection isn't working.

### Step 3: Register a Lab Order

Register a new walk-in patient with lab tests (e.g., CBC)

### Step 4: Check Server-Side Event Emission

In the terminal/server logs, look for:

```
📤 [Socket] queue:item:added → tenant:xxx (A001)
```

If you don't see this, the event isn't being emitted from the server.

### Step 5: Check Client-Side Event Reception

In the browser console, look for:

```
[Dashboard] Queue item added: { item: {...}, timestamp: "..." }
```

If you don't see this, the client isn't receiving the event.

### Step 6: Check Data Refresh

In the browser console, look for:

```
[Dashboard] Refreshing queue data for tenant: xxx
[Dashboard] Fetched queue data: [...]
```

If you see this but the widget doesn't update, there's a React rendering issue.

### Step 7: Check Fetched Data

Examine the fetched queue data in the console. Verify:

- The new order is in the array
- The `token` field matches what was created (e.g., "A001")
- The `patientName` is correct
- The `status` is "waiting"

## Possible Issues

### Issue 1: Socket.IO Not Connected

**Symptoms**: No connection logs in console
**Solution**: Check if Socket.IO server is running, verify `NEXT_PUBLIC_SOCKET_URL` env variable

### Issue 2: Event Not Emitted

**Symptoms**: No server-side emission log
**Solution**: Check if `SocketEvents.emitQueueItemAdded()` is being called in register API

### Issue 3: Event Not Received

**Symptoms**: Server emits but client doesn't receive
**Solution**:

- Verify client joined tenant room (check for "Joining tenant room" log)
- Check if `useQueueUpdates` hook is properly set up
- Verify Socket.IO path matches between client and server

### Issue 4: Data Fetched But Widget Doesn't Update

**Symptoms**: Console shows fetched data but UI doesn't change
**Solution**:

- Check if `activeQueue` state is being updated
- Verify `ActiveQueueDisplay` component is re-rendering
- Check React DevTools to see if props are changing

### Issue 5: Token Mismatch

**Symptoms**: Widget shows old token or wrong token
**Solution**: This should be fixed by the QueueService change, but verify the fetched data has correct tokens

## What to Report Back

Please provide:

1. **Socket.IO connection status**: Are you seeing connection logs?
2. **Event emission**: Are you seeing the 📤 emoji logs in server terminal?
3. **Event reception**: Are you seeing "[Dashboard] Queue item added" in browser console?
4. **Data refresh**: Are you seeing "[Dashboard] Refreshing queue data" logs?
5. **Fetched data**: What does the fetched queue data look like? (copy from console)
6. **Widget behavior**: Does the widget show the new order after manual page refresh?

## Next Steps Based on Results

### If Socket.IO isn't connecting:

- Check server.ts Socket.IO initialization
- Verify environment variables
- Check for CORS issues

### If events aren't being emitted:

- Verify register API is calling `SocketEvents.emitQueueItemAdded()`
- Check if `labOrder` variable has data
- Verify `user.tenantId` is correct

### If events aren't being received:

- Check tenant room subscription
- Verify event names match exactly
- Check Socket.IO middleware/authentication

### If data is fetched but widget doesn't update:

- Check React component key props
- Verify state updates are triggering re-renders
- Check for memoization issues in child components
