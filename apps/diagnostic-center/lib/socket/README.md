# Socket.IO Real-time Server

This folder contains the Socket.IO implementation for real-time updates in the Diagnostic Center.

## 📁 Folder Structure

```
lib/socket/
├── socket-events.ts      # Event emitter class (server-side)
├── socket-types.ts       # TypeScript event type definitions
├── use-socket-events.ts  # React hooks for event subscription
└── README.md            # This file
```

## 🎯 Purpose

Replace polling with real-time WebSocket updates for:
- Queue management (patient check-ins, status changes)
- Lab result verification
- Critical value alerts
- Dashboard statistics
- System notifications

## 📡 How It Works

### Server-Side (API Routes)

```typescript
import { SocketEvents } from '@/lib/socket/socket-events'

// In your API route
await db.queueItem.create({ data: newItem })

// Emit real-time event
SocketEvents.emitQueueItemAdded(tenantId, newItem)
```

### Client-Side (React Components)

```typescript
import { useQueueUpdates } from '@/lib/socket/use-socket-events'

function MyComponent() {
    useQueueUpdates(
        (data) => console.log('Queue updated:', data),
        (data) => console.log('Item added:', data),
        (data) => console.log('Item updated:', data)
    )
}
```

## 🔌 Available Events

### Queue Events
- `queue:updated` - Entire queue refreshed
- `queue:item:added` - New patient added
- `queue:item:updated` - Status changed
- `queue:item:removed` - Patient completed

### Verification Events
- `verification:new` - New result ready
- `verification:completed` - Result verified
- `verification:critical` - Critical value alert

### Dashboard Events
- `stats:updated` - Dashboard metrics updated

### Notification Events
- `notification` - System notification
- `notification:personal` - User-specific notification

## 🚀 Usage Examples

### Example 1: Listen for Queue Updates

```typescript
import { useQueueUpdates } from '@/lib/socket/use-socket-events'

export function WorkQueue() {
    const [items, setItems] = useState([])

    useQueueUpdates(
        undefined, // Skip full queue update
        (data) => {
            // New item added
            setItems(prev => [...prev, data.item])
        },
        (data) => {
            // Item updated
            setItems(prev => prev.map(i => 
                i.id === data.item.id ? data.item : i
            ))
        },
        (data) => {
            // Item removed
            setItems(prev => prev.filter(i => i.id !== data.itemId))
        }
    )

    return <div>{/* Render items */}</div>
}
```

### Example 2: Emit Events from API

```typescript
// app/api/queue/collect/route.ts
import { SocketEvents } from '@/lib/socket/socket-events'

export async function POST(req: NextRequest) {
    const session = await auth()
    const { queueId } = await req.json()
    
    // Update database
    const updated = await db.queueItem.update({
        where: { id: queueId },
        data: { status: 'collected' }
    })
    
    // Emit real-time event
    SocketEvents.emitQueueItemUpdated(
        session.user.tenantId,
        updated
    )
    
    return NextResponse.json({ success: true })
}
```

### Example 3: Critical Value Alerts

```typescript
import { useVerificationUpdates } from '@/lib/socket/use-socket-events'
import { useToast } from '@healthai/ui'

export function VerificationQueue() {
    const { toast } = useToast()

    useVerificationUpdates(
        undefined,
        undefined,
        (data) => {
            // Critical value alert
            toast({
                title: '🚨 Critical Value Alert',
                description: `${data.result.patientName} - ${data.result.testName}`,
                variant: 'destructive'
            })
        }
    )
}
```

## 🔧 Server Configuration

The Socket.IO server is configured in `server.js` at the root of the diagnostic-center app.

**Key Features:**
- Tenant-based rooms for data isolation
- User-specific rooms for personal notifications
- Auto-reconnection on network loss
- CORS configured for development

## 📊 Benefits Over Polling

| Feature | Polling | Socket.IO |
|---------|---------|-----------|
| Update Delay | 30 seconds | < 100ms |
| Server Load | High | Low |
| Bandwidth | Wasteful | Efficient |
| Scalability | Poor | Excellent |

## 🛠️ Development

**Start the server:**
```bash
npm run dev
```

The server will start on port 3003 with Socket.IO enabled at `/api/socket/io`.

**Test connection:**
```javascript
// In browser console
const socket = io('http://localhost:3003', {
    path: '/api/socket/io'
})
socket.on('connect', () => console.log('Connected!'))
```

## 📝 Notes

- All events are tenant-scoped for security
- Events are logged to console in development
- TypeScript types ensure type safety
- Hooks automatically clean up listeners
