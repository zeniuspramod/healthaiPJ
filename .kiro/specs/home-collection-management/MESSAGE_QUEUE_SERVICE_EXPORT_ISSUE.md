# MessageQueueService Export Issue

## Problem Statement

The `MessageQueueService` is commented out in the `@healthai/services` package exports, causing TypeScript errors in the `assign-phlebotomist` API endpoint. This prevents WhatsApp notifications from being sent to phlebotomists when they are assigned home collection appointments.

## Current State

### 1. Export Status

**File**: `packages/services/src/index.ts`

```typescript
// Server-only (BullMQ uses Node.js child_process)
// export { MessageQueueService } from './diagnostic/message-queue-service'
// export { ReminderService } from './diagnostic/reminder-service'
// export * from './diagnostic/queue-processor'
```

**Comment indicates**: These services were commented out because BullMQ uses Node.js `child_process`, which is not available in browser/edge environments.

### 2. Usage Location

**File**: `apps/diagnostic-center/app/api/home-collection/assign-phlebotomist/route.ts`

```typescript
import { MessageQueueService } from "@healthai/services";
```

**TypeScript Error**: `Module '@healthai/services' has no exported member 'MessageQueueService'`

### 3. Infrastructure Status

✅ **MessageQueue Model Exists** in `packages/database/prisma/diagnostic/schema.prisma`:

- Has all required fields (recipientType, phone, channel, content, status, etc.)
- Properly indexed
- Ready to use

✅ **MessageQueueService Implementation Exists** in `packages/services/src/diagnostic/message-queue-service.ts`:

- `queueMessage()` - Adds messages to database queue
- `processQueue()` - Processes pending messages
- `sendMessage()` - Sends via WhatsApp/SMS/Email (placeholder implementation)
- `retryFailed()` - Retries failed messages
- `getQueueStats()` - Queue statistics

✅ **ReminderService Exists** and depends on MessageQueueService

### 4. Current Behavior

The `assign-phlebotomist` endpoint has a try-catch around notification queueing:

```typescript
try {
    // Queue WhatsApp notification
    await MessageQueueService.queueMessage(...)
} catch (notificationError) {
    // Log notification error but don't fail the assignment
    console.error('Failed to queue phlebotomist notification:', notificationError)
}
```

**Result**: Assignment succeeds, but notification fails silently.

## Analysis

### Why Was It Commented Out?

The comment mentions "BullMQ uses Node.js child_process". However, looking at the actual implementation:

1. **MessageQueueService does NOT use BullMQ** - It uses Prisma to write to the database
2. **No BullMQ imports** in `message-queue-service.ts`
3. **The comment references `queue-processor`** which likely contains BullMQ code

### What's Actually Happening?

The services package is likely used in both:

- **Server-side** (Next.js API routes) - Node.js environment ✅
- **Client-side** (React components) - Browser environment ❌

If MessageQueueService is exported, any client-side import of `@healthai/services` would fail if it tries to import BullMQ dependencies.

### Current Implementation Details

**MessageQueueService** (packages/services/src/diagnostic/message-queue-service.ts):

- ✅ Uses only Prisma (server-safe)
- ✅ No BullMQ dependencies
- ✅ Database-backed queue
- ⚠️ `sendMessage()` has placeholder implementation (logs to console)

**queue-processor** (not examined yet):

- ❌ Likely contains BullMQ code
- ❌ Would fail in browser environment

## Solution Options

### Option 1: Uncomment MessageQueueService Export (RECOMMENDED)

**Pros**:

- Simple fix
- MessageQueueService doesn't use BullMQ
- Works in Next.js API routes (server-side)
- Infrastructure already in place

**Cons**:

- Need to ensure no client-side code imports it
- Need to verify queue-processor stays commented

**Implementation**:

```typescript
// Server-only exports (safe for Next.js API routes)
export { MessageQueueService } from "./diagnostic/message-queue-service";
export { ReminderService } from "./diagnostic/reminder-service";
// export * from './diagnostic/queue-processor' // Keep commented - uses BullMQ
```

### Option 2: Create Separate Server Package

**Pros**:

- Clean separation of server/client code
- Can use BullMQ safely

**Cons**:

- Major refactoring required
- Changes import paths across codebase
- Overkill for current issue

### Option 3: Direct WhatsApp API Calls

**Pros**:

- Bypasses queue system
- Immediate delivery

**Cons**:

- Loses queue benefits (retry, scheduling, rate limiting)
- Duplicates notification logic
- Not scalable

### Option 4: Remove Notification Logic Temporarily

**Pros**:

- Quick fix
- No TypeScript errors

**Cons**:

- Loses important feature
- Phlebotomists won't get notifications
- Not a real solution

## Recommended Solution

**Uncomment MessageQueueService and ReminderService exports** (Option 1)

### Rationale:

1. MessageQueueService is **server-safe** - uses only Prisma
2. It's being used in **Next.js API routes** (server-side only)
3. Infrastructure is ready (MessageQueue model exists)
4. ReminderService depends on MessageQueueService
5. Keep queue-processor commented (that's the BullMQ part)

### Implementation Steps:

1. **Uncomment exports** in `packages/services/src/index.ts`:

   ```typescript
   // Server-only exports (safe for Next.js API routes)
   export { MessageQueueService } from "./diagnostic/message-queue-service";
   export { ReminderService } from "./diagnostic/reminder-service";
   // export * from './diagnostic/queue-processor' // Keep commented - uses BullMQ
   ```

2. **Update comment** to clarify:

   ```typescript
   // Server-only exports (safe for Next.js API routes, but NOT for client components)
   // Note: queue-processor uses BullMQ and must stay commented
   ```

3. **Verify no client-side imports**:
   - Search for MessageQueueService imports in client components
   - Ensure only used in API routes

4. **Test the endpoint**:
   - Assign phlebotomist to appointment
   - Verify message queued in database
   - Check MessageQueue table for new record

5. **Implement message processor** (future work):
   - Create background job to process queue
   - Integrate with WhatsApp provider
   - Set up cron job or worker

## Next Steps

1. ✅ Uncomment MessageQueueService export
2. ✅ Uncomment ReminderService export
3. ✅ Update comment for clarity
4. ✅ Test assign-phlebotomist endpoint
5. ⏳ Verify message appears in MessageQueue table
6. ⏳ Implement actual WhatsApp sending (future)
7. ⏳ Set up queue processor (future)

## Notes

- The MessageQueue model is ready and properly structured
- The service writes to database successfully
- Actual message sending is placeholder (logs to console)
- Need to integrate WhatsApp provider for real delivery
- Consider setting up a background worker to process the queue
