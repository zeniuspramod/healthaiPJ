# Imaging Work Queue Alert Dialog Fix

## Issue

The Cancel and Delete buttons in the Imaging Work Queue were using browser's native `confirm()` and `alert()` dialogs instead of the shared AlertDialog component from `@healthai/ui` package.

**Problems with Browser Alerts**:

- ❌ Inconsistent UI/UX with rest of the application
- ❌ Cannot be styled to match application theme
- ❌ Blocks the entire browser (not just the app)
- ❌ Not accessible (no ARIA attributes)
- ❌ Poor mobile experience

## Solution

Replaced browser alerts with proper AlertDialog components from `@healthai/ui` package and added toast notifications for success/error feedback.

## Changes Made

### File: `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

### 1. Added Imports

```typescript
import {
  // ... existing imports
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@healthai/ui";
import { toast } from "sonner";
```

### 2. Added State Management

```typescript
// Alert dialog state
const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
const [orderToCancel, setOrderToCancel] = useState<string | null>(null);
const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
```

### 3. Updated Cancel Handler

**Before**:

```typescript
const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Are you sure...')) return

    try {
        const res = await fetch(...)
        if (res.ok) {
            fetchQueue()
        } else {
            alert('Failed to cancel order')
        }
    } catch (error) {
        alert('Failed to cancel order')
    }
}
```

**After**:

```typescript
const handleCancelOrder = async (orderId: string) => {
  setOrderToCancel(orderId);
  setCancelDialogOpen(true);
};

const confirmCancelOrder = async () => {
  if (!orderToCancel) return;

  try {
    const res = await fetch(`/api/imaging-orders/${orderToCancel}/cancel`, {
      method: "POST",
    });

    if (res.ok) {
      toast.success("Order cancelled successfully");
      fetchQueue();
    } else {
      const error = await res.json();
      toast.error(`Failed to cancel order: ${error.error}`);
    }
  } catch (error) {
    console.error("Error cancelling order:", error);
    toast.error("Failed to cancel order");
  } finally {
    setCancelDialogOpen(false);
    setOrderToCancel(null);
  }
};
```

### 4. Updated Delete Handler

**Before**:

```typescript
const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Are you sure...')) return

    try {
        const res = await fetch(...)
        if (res.ok) {
            fetchQueue()
        } else {
            alert('Failed to delete order')
        }
    } catch (error) {
        alert('Failed to delete order')
    }
}
```

**After**:

```typescript
const handleDeleteOrder = async (orderId: string) => {
  setOrderToDelete(orderId);
  setDeleteDialogOpen(true);
};

const confirmDeleteOrder = async () => {
  if (!orderToDelete) return;

  try {
    const res = await fetch(`/api/imaging-orders/${orderToDelete}/cancel`, {
      method: "DELETE",
    });

    if (res.ok) {
      toast.success("Order deleted successfully");
      fetchQueue();
    } else {
      const error = await res.json();
      toast.error(`Failed to delete order: ${error.error}`);
    }
  } catch (error) {
    console.error("Error deleting order:", error);
    toast.error("Failed to delete order");
  } finally {
    setDeleteDialogOpen(false);
    setOrderToDelete(null);
  }
};
```

### 5. Added AlertDialog Components

```typescript
{/* Cancel Order Confirmation Dialog */}
<AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
    <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>Cancel Imaging Order</AlertDialogTitle>
            <AlertDialogDescription>
                Are you sure you want to cancel this imaging order?
                This will update the order status to cancelled and cancel
                any associated payments.
            </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOrderToCancel(null)}>
                Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelOrder}>
                Confirm
            </AlertDialogAction>
        </AlertDialogFooter>
    </AlertDialogContent>
</AlertDialog>

{/* Delete Order Confirmation Dialog */}
<AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
    <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>Delete Imaging Order</AlertDialogTitle>
            <AlertDialogDescription>
                Are you sure you want to permanently delete this imaging order?
                This action cannot be undone and will remove all associated
                records including payments.
            </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOrderToDelete(null)}>
                Cancel
            </AlertDialogCancel>
            <AlertDialogAction
                onClick={confirmDeleteOrder}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
                Delete
            </AlertDialogAction>
        </AlertDialogFooter>
    </AlertDialogContent>
</AlertDialog>
```

## Benefits

### Consistent UI/UX

- ✅ Matches application design system
- ✅ Consistent with other dialogs in the app
- ✅ Proper theming support (light/dark mode)

### Better User Experience

- ✅ Non-blocking dialogs (only blocks the app, not browser)
- ✅ Smooth animations and transitions
- ✅ Clear visual hierarchy
- ✅ Toast notifications for feedback

### Accessibility

- ✅ Proper ARIA attributes
- ✅ Keyboard navigation support
- ✅ Screen reader friendly
- ✅ Focus management

### Mobile Friendly

- ✅ Responsive design
- ✅ Touch-friendly buttons
- ✅ Proper spacing and sizing

### Error Handling

- ✅ Toast notifications for success/error
- ✅ Proper error messages from API
- ✅ Cleanup state after actions

## User Flow

### Cancel Order Flow

1. User clicks Cancel button (Ban icon)
2. AlertDialog opens with confirmation message
3. User can:
   - Click "Cancel" to abort
   - Click "Confirm" to proceed
4. If confirmed:
   - API call is made
   - Success: Toast shows "Order cancelled successfully"
   - Error: Toast shows error message
5. Dialog closes and queue refreshes

### Delete Order Flow

1. User clicks Delete button (Trash icon)
2. AlertDialog opens with warning message
3. User can:
   - Click "Cancel" to abort
   - Click "Delete" (red button) to proceed
4. If confirmed:
   - API call is made
   - Success: Toast shows "Order deleted successfully"
   - Error: Toast shows error message
5. Dialog closes and queue refreshes

## Testing Steps

### Test 1: Cancel Order Dialog

1. Go to Imaging Queue page → Imaging tab
2. Click the Cancel button (Ban icon) on any scheduled order
3. **Expected**: AlertDialog opens (not browser confirm)
4. **Expected**: Dialog shows title "Cancel Imaging Order"
5. **Expected**: Dialog shows description about cancelling
6. **Expected**: Two buttons: "Cancel" and "Confirm"
7. Click "Cancel"
8. **Expected**: Dialog closes, no action taken

### Test 2: Cancel Order Confirmation

1. Click Cancel button again
2. Click "Confirm"
3. **Expected**: Dialog closes
4. **Expected**: Toast shows "Order cancelled successfully"
5. **Expected**: Order disappears from queue (or status changes)

### Test 3: Delete Order Dialog

1. Click the Delete button (Trash icon) on any scheduled order
2. **Expected**: AlertDialog opens (not browser confirm)
3. **Expected**: Dialog shows title "Delete Imaging Order"
4. **Expected**: Dialog shows warning about permanent deletion
5. **Expected**: Two buttons: "Cancel" and "Delete" (red)
6. Click "Cancel"
7. **Expected**: Dialog closes, no action taken

### Test 4: Delete Order Confirmation

1. Click Delete button again
2. Click "Delete" (red button)
3. **Expected**: Dialog closes
4. **Expected**: Toast shows "Order deleted successfully"
5. **Expected**: Order disappears from queue

### Test 5: Error Handling

1. Disconnect from network
2. Try to cancel an order
3. **Expected**: Toast shows error message
4. **Expected**: Dialog closes
5. **Expected**: Order still in queue

### Test 6: Keyboard Navigation

1. Click Cancel button
2. Press Tab key
3. **Expected**: Focus moves between Cancel and Confirm buttons
4. Press Escape key
5. **Expected**: Dialog closes

### Test 7: Mobile Responsiveness

1. Open on mobile device or resize browser
2. Click Cancel button
3. **Expected**: Dialog is properly sized for mobile
4. **Expected**: Buttons are touch-friendly
5. **Expected**: Text is readable

## Comparison: Before vs After

### Before (Browser Alerts)

```
[Browser Confirm Dialog]
┌─────────────────────────────────┐
│ localhost:3000 says:            │
│                                 │
│ Are you sure you want to        │
│ cancel this imaging order?      │
│                                 │
│ [Cancel] [OK]                   │
└─────────────────────────────────┘
```

- Plain text, no styling
- Blocks entire browser
- No customization
- Poor accessibility

### After (AlertDialog)

```
[Styled AlertDialog]
┌─────────────────────────────────┐
│ Cancel Imaging Order        [×] │
├─────────────────────────────────┤
│                                 │
│ Are you sure you want to cancel │
│ this imaging order? This will   │
│ update the order status to      │
│ cancelled and cancel any        │
│ associated payments.            │
│                                 │
│         [Cancel] [Confirm]      │
└─────────────────────────────────┘
```

- Styled to match app theme
- Only blocks the app
- Fully customizable
- Accessible

## Files Changed

- ✅ `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

## Summary

Replaced browser's native `confirm()` and `alert()` dialogs with proper AlertDialog components from the shared UI package. This provides a consistent, accessible, and user-friendly experience that matches the rest of the application. Added toast notifications for success/error feedback.
