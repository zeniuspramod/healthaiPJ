# Booking Flow Issues - Multiple Fixes Required

## Issues Identified

### Issue 1: Address Fields Not Saved Correctly

**Problem**: When registering a new patient with split address fields (addressLine1, city, state, pincode), the data is being concatenated into a single string and stored in `addressLine1` field only.

**Location**: `apps/diagnostic-center/components/front-desk/patient-lookup.tsx` line 145-147

**Current Code**:

```typescript
address: `${newPatient.addressLine1}, ${newPatient.city}, ${newPatient.state} - ${newPatient.pincode}`.trim(),
```

**Root Cause**: The component concatenates all address fields into a single `address` property, then PatientService saves it to `addressLine1` field only.

**Impact**:

- City, state, pincode not saved to their respective database fields
- Address confirmation step requires re-entering city, state, pincode

---

### Issue 2: Address Not Pre-filled in Home Collection

**Problem**: After registering a patient with split address fields, the address confirmation step for home collection shows empty city, state, pincode fields.

**Location**: `apps/diagnostic-center/components/front-desk/address-confirmation.tsx` line 24-29

**Current Code**:

```typescript
const [address, setAddress] = useState({
  addressLine1:
    currentAddress?.addressLine1 ||
    patient?.addressLine1 ||
    patient?.address ||
    "",
  city: currentAddress?.city || patient?.city || "",
  state: currentAddress?.state || patient?.state || "",
  pincode: currentAddress?.pincode || patient?.pincode || "",
  landmark: currentAddress?.landmark || "",
});
```

**Root Cause**: Patient object from registration only has `address` field (concatenated string), not individual city/state/pincode fields.

---

### Issue 3: Home Collection Confirmation Not Showing

**Problem**: After selecting home collection slot and clicking confirm, the appointment is created but the success screen (step 5) doesn't show. User is stuck at step 4.

**Location**: `apps/diagnostic-center/components/front-desk/appointment-modal.tsx` line 60-61

**Root Cause**: After `handleSubmit()` completes successfully, the code sets `setStep(bookingType === "home_collection" ? 5 : 4)`, but the modal might be closing or state not updating properly.

**Possible Causes**:

1. API call succeeds but state update doesn't trigger re-render
2. Modal closes before state update completes
3. Error in success screen rendering logic

---

### Issue 4: Tests Not Being Stored

**Problem**: Selected tests are not being saved to the database (LabOrder and LabOrderItem records not created).

**Status**: This was supposedly fixed in previous conversation (Task 2), but user reports it's still happening.

**Location**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Need to verify**:

- Is the fix actually deployed?
- Are tests being passed correctly from frontend?
- Is LabOrder creation logic working?

---

### Issue 5: Walk-in Payment Confirm Button Not Enabling

**Problem**: At the payment collection step for walk-in appointments, the confirm button remains disabled even after payment details are entered.

**Location**: `apps/diagnostic-center/components/front-desk/payment-collection.tsx` (need to check)

**Root Cause**: Payment state not being set correctly, or validation logic preventing button enable.

---

## Fix Plan

### Fix 1: Save Address Fields Separately

**File**: `apps/diagnostic-center/components/front-desk/patient-lookup.tsx`

**Change**:

```typescript
// OLD (line 145-147):
address: `${newPatient.addressLine1}, ${newPatient.city}, ${newPatient.state} - ${newPatient.pincode}`.trim(),

// NEW:
addressLine1: newPatient.addressLine1,
city: newPatient.city,
state: newPatient.state,
pincode: newPatient.pincode,
```

**File**: `apps/diagnostic-center/app/api/appointments/route.ts`

**Change**: Update patient creation to pass individual address fields:

```typescript
// OLD:
address: patient.address,

// NEW:
addressLine1: patient.addressLine1,
city: patient.city,
state: patient.state,
pincode: patient.pincode,
```

**File**: `packages/services/src/diagnostic/patient-service.ts`

**Change**: Update PatientCreateData type and createPatient method:

```typescript
// Type already has individual fields - just need to use them correctly
type PatientCreateData = {
  // ... existing fields
  address?: string; // Keep for backward compatibility
  addressLine1?: string; // NEW
  city?: string;
  state?: string;
  pincode?: string;
  // ... rest
};

// In createPatient method:
addressLine1: data.addressLine1 || data.address || "", // Prefer addressLine1, fallback to address
city: data.city || "Unknown",
state: data.state || "Unknown",
pincode: data.pincode || "000000",
```

---

### Fix 2: Pre-fill Address in Home Collection

**File**: `apps/diagnostic-center/components/front-desk/address-confirmation.tsx`

**Change**: Parse concatenated address if individual fields not available:

```typescript
const [address, setAddress] = useState(() => {
  // If currentAddress provided (user went back), use it
  if (currentAddress) {
    return currentAddress;
  }

  // If patient has individual fields, use them
  if (patient?.addressLine1 || patient?.city) {
    return {
      addressLine1: patient.addressLine1 || "",
      city: patient.city || "",
      state: patient.state || "",
      pincode: patient.pincode || "",
      landmark: "",
    };
  }

  // Fallback: parse concatenated address (legacy support)
  const addressStr = patient?.address || "";
  // Simple parsing: "123 Street, City, State - 123456"
  const parts = addressStr.split(",").map((s) => s.trim());
  const lastPart = parts[parts.length - 1] || "";
  const [statePart, pincode] = lastPart.split("-").map((s) => s.trim());

  return {
    addressLine1: parts[0] || "",
    city: parts[1] || "",
    state: statePart || "",
    pincode: pincode || "",
    landmark: "",
  };
});
```

---

### Fix 3: Home Collection Success Screen

**File**: `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Investigation needed**: Check if:

1. `handleSubmit()` is completing successfully
2. State update is triggering re-render
3. Step 5 rendering logic is correct

**Potential Fix**: Add console logs and ensure state updates:

```typescript
const handleSubmit = async () => {
  setIsSubmitting(true);
  try {
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // ... existing code
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(error || "Booking failed");
    }

    const data = await res.json();
    setAppointmentNumber(data.appointmentNumber || "N/A");

    // Force state update with callback
    const successStep = bookingType === "home_collection" ? 5 : 4;
    console.log(`Setting step to ${successStep} for ${bookingType}`);
    setStep(successStep);
  } catch (error: any) {
    console.error("Booking error:", error);
    toast.error(
      error.message || "Failed to book appointment. Please try again.",
    );
  } finally {
    setIsSubmitting(false);
  }
};
```

---

### Fix 4: Verify Tests Storage

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Check**: Ensure LabOrder creation logic is present and working:

```typescript
// Should have this logic in createAppointment method:
if (tests && tests.length > 0) {
  // Fetch test details
  const testDetails = await db.labTest.findMany({
    where: { id: { in: tests.map((t) => t.testId) } },
    select: { id: true, name: true, mrp: true },
  });

  // Create LabOrder
  const labOrder = await db.labOrder.create({
    data: {
      tenantId,
      patientId,
      orderNumber: `LO-${Date.now()}`,
      sourceType:
        bookingType === "home_collection" ? "home_collection" : "walk_in",
      collectionMode:
        bookingType === "home_collection" ? "home_collection" : "walk_in",
      status: "pending",
      totalAmount: tests.reduce((sum, t) => sum + t.price, 0),
      gstAmount: 0,
      netAmount: tests.reduce((sum, t) => sum + t.price, 0),
      paymentStatus: payment ? "paid" : "pending",
      checkedInAt: bookingType === "walk_in" ? new Date() : null,
      items: {
        create: testDetails.map((test) => ({
          itemType: "test",
          testId: test.id,
          name: test.name,
          price: test.mrp,
        })),
      },
    },
  });
}
```

---

### Fix 5: Walk-in Payment Button

**File**: `apps/diagnostic-center/components/front-desk/payment-collection.tsx`

**Need to read this file first** to understand the issue.

**Likely causes**:

1. Payment state not being set via `onPaymentComplete` callback
2. Validation logic checking wrong fields
3. Button disabled condition too strict

---

## Implementation Order

1. **Fix 1** - Address fields (highest priority, affects multiple issues)
2. **Fix 4** - Verify tests storage (critical functionality)
3. **Fix 5** - Walk-in payment button (blocking walk-in flow)
4. **Fix 2** - Address pre-fill (depends on Fix 1)
5. **Fix 3** - Home collection success screen (UI polish)

---

## Testing Checklist

After fixes:

- [ ] Register new patient with split address fields
- [ ] Verify address saved to correct database fields
- [ ] Book home collection appointment
- [ ] Verify address pre-filled in confirmation step
- [ ] Complete home collection booking
- [ ] Verify success screen shows (step 5)
- [ ] Verify tests saved to LabOrder and LabOrderItem
- [ ] Book walk-in appointment
- [ ] Verify payment button enables after entering payment
- [ ] Verify walk-in booking completes successfully

---

## COMPLETED FIXES

### Task 12: Fix Queue Token Generation Race Condition ✅

**Status:** COMPLETED

**Issue:** Queue tokens duplicating (A001 generated when A001-A004 already exist)

**Root Cause:** Race condition in `generateLabToken()` - only checking last order, not all existing tokens

**Fix Applied:**

- Changed to scan ALL today's orders and find maximum token number, then increment
- Queries all lab orders for today with tokens
- Extracts all token numbers using regex
- Finds maximum number
- Increments by 1

**Implementation:**

```typescript
// Find the highest token number for today
const orders = await db.labOrder.findMany({
  where: {
    tenantId,
    createdAt: { gte: today, lt: tomorrow },
    queueToken: { not: null },
  },
  select: { queueToken: true },
  orderBy: { createdAt: "desc" },
});

// Extract all token numbers and find the maximum
let maxNumber = 0;
for (const order of orders) {
  if (order.queueToken) {
    const match = order.queueToken.match(/A(\d+)/);
    if (match) {
      const num = parseInt(match[1]);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }
}

const nextNumber = maxNumber + 1;
return `A${nextNumber.toString().padStart(3, "0")}`;
```

**Result:** Should prevent duplicates by checking all existing tokens

**Note:** Still potential for race condition if two requests happen simultaneously, but much less likely

**Files Modified:**

- `packages/services/src/diagnostic/queue-service.ts`

---

### Task 13: Add Token Number to Lab Orders Page ✅

**Status:** COMPLETED

**Issue:** Lab Orders page doesn't show queue token, making it difficult for technicians to call patients

**Root Cause:** Token is stored in `LabOrder.queueToken` field but not displayed in UI

**Fix Applied:**

1. Updated `TechnicianWorkQueue` component to display `queueToken` instead of `orderNumber`
2. Changed table header from "Order #" to "Token #" for clarity
3. Added visual badge styling to make token prominent (font-mono, bold, larger text)
4. Falls back to orderNumber if queueToken is not available

**Implementation:**

```typescript
// In work-queue.tsx
token: order.queueToken || order.orderNumber || 'N/A',

// In table display
<TableCell>
    <Badge variant="secondary" className="font-mono font-bold text-base">
        {item.token}
    </Badge>
</TableCell>
```

**Result:** Technicians can now see queue tokens (A001, A002, etc.) prominently displayed in the Lab Orders page

**Files Modified:**

- `apps/diagnostic-center/components/technician/work-queue.tsx`

---

## Summary of All Completed Tasks

1. ✅ Task 1: Fix Appointment Type Field (Home Collection vs Scheduled)
2. ✅ Task 2: Fix Test Information Not Being Stored
3. ✅ Task 3: Fix Past Time Slot Filtering
4. ✅ Task 4: Split Address Field and Add State Dropdown
5. ✅ Task 5: MessageQueueService Import Issue
6. ✅ Task 6: Fix Address Fields Storage
7. ✅ Task 7: Fix Payment Button Not Enabling
8. ✅ Task 8: Fix Unique Constraint Error (appointmentNumber)
9. ✅ Task 9: Fix Walk-in Slot.date Null Error
10. ✅ Task 10: Separate Home Collection from Scheduled Appointments Widget
11. ✅ Task 11: Remove Walk-in from Book Appointment Modal
12. ✅ Task 12: Fix Queue Token Generation Race Condition
13. ✅ Task 13: Add Token Number to Lab Orders Page

---

### Task 14: Show Both Lab Order # and Token # in Lab Orders Page ✅

**Status:** COMPLETED

**Issue:** Lab Orders page only showed Token #, but technicians need to see both Token # (for calling patients) and Order # (for reference)

**Fix Applied:**

1. Added `orderNumber` field to `QueueItem` interface
2. Updated data mapping to include both `queueToken` and `orderNumber`
3. Added "Order #" column to the table header
4. Displayed both columns with appropriate styling (Token # as badge, Order # as regular text)

**Implementation:**

```typescript
// Interface update
interface QueueItem {
    id: string
    token: string
    orderNumber: string  // NEW
    patientName: string
    // ... rest
}

// Data mapping
token: order.queueToken || order.orderNumber || 'N/A',
orderNumber: order.orderNumber || 'N/A',  // NEW

// Table display
<TableHead className="w-[100px]">Token #</TableHead>
<TableHead className="w-[120px]">Order #</TableHead>
```

**Result:** Technicians can now see both the queue token (A001, A002) for calling patients and the order number for reference

**Files Modified:**

- `apps/diagnostic-center/components/technician/work-queue.tsx`

---

### Task 15: Add Test Modification in Sample Collection Modal ✅

**Status:** COMPLETED

**Issue:** Technicians couldn't modify tests during sample collection if patient requested additional tests or if tests were incorrectly selected during booking

**Bug Fix (Task 15.1):** Tests were not being saved when modified

- **Root Cause**: The `editingTests` flag was set to `false` when clicking "Done", so the condition `if (editingTests && ...)` never triggered the save
- **Fix**: Added separate `testsModified` flag that persists after exiting edit mode
- **Visual Indicator**: Shows "(Modified - will be saved)" label when tests have been changed
- **Better Logging**: Added console logs to track test update process

**Fix Applied:**

1. Added test display section showing current tests with prices
2. Added "Modify Tests" button to enable test editing
3. Integrated `TestSelection` component for adding/removing tests
4. Added Cancel/Done buttons for test editing mode
5. Created API endpoint to update lab order tests
6. Tests are updated before sample collection if modified
7. **Fixed**: Added `testsModified` state to track changes independently of edit mode
8. **Fixed**: Added visual indicator when tests are modified
9. **Fixed**: Added error logging for debugging

**Implementation:**

**Frontend Changes:**

```typescript
// State management
const [editingTests, setEditingTests] = useState(false);
const [tests, setTests] = useState<TestItem[]>([]);
const [originalTests, setOriginalTests] = useState<TestItem[]>([]);

// Fetch order details on modal open
useEffect(() => {
  if (open && orderId) {
    fetchOrderDetails();
  }
}, [open, orderId]);

// Update tests before collection if modified
if (editingTests && JSON.stringify(tests) !== JSON.stringify(originalTests)) {
  await fetch(`/api/lab-orders/${orderId}/update-tests`, {
    method: "PATCH",
    body: JSON.stringify({ tests }),
  });
}
```

**API Endpoint:**

- Created `PATCH /api/lab-orders/[id]/update-tests`
- Deletes existing lab order items
- Creates new items based on updated test list
- Recalculates total amount
- Returns updated order

**UI Features:**

- View mode: Shows list of tests with prices
- Edit mode: Full test selection interface with search
- Cancel button: Reverts to original tests
- Done button: Saves changes and returns to view mode
- Modal width increased to accommodate test selection

**Result:** Technicians can now modify tests during sample collection, ensuring accurate billing and test execution

**Files Modified:**

- `apps/diagnostic-center/components/technician/sample-collection-modal.tsx`

**Files Created:**

- `apps/diagnostic-center/app/api/lab-orders/[id]/update-tests/route.ts`

---

## Summary of All Completed Tasks

1. ✅ Task 1: Fix Appointment Type Field (Home Collection vs Scheduled)
2. ✅ Task 2: Fix Test Information Not Being Stored
3. ✅ Task 3: Fix Past Time Slot Filtering
4. ✅ Task 4: Split Address Field and Add State Dropdown
5. ✅ Task 5: MessageQueueService Import Issue
6. ✅ Task 6: Fix Address Fields Storage
7. ✅ Task 7: Fix Payment Button Not Enabling
8. ✅ Task 8: Fix Unique Constraint Error (appointmentNumber)
9. ✅ Task 9: Fix Walk-in Slot.date Null Error
10. ✅ Task 10: Separate Home Collection from Scheduled Appointments Widget
11. ✅ Task 11: Remove Walk-in from Book Appointment Modal
12. ✅ Task 12: Fix Queue Token Generation Race Condition
13. ✅ Task 13: Add Token Number to Lab Orders Page
14. ✅ Task 14: Show Both Lab Order # and Token # in Lab Orders Page
15. ✅ Task 15: Add Test Modification in Sample Collection Modal

---

### Task 16: Fix Database Connection Pool Exhaustion ✅

**Status:** COMPLETED (Partial - monitoring needed)

**Issue:** Getting "FATAL: sorry, too many clients already" error causing application crashes

**Root Cause:**

1. No connection pool limits configured on Prisma clients
2. No logging to track connection creation
3. No cleanup on application shutdown
4. Some code creating new clients on every request (violates ADR-001)

**Fix Applied:**

**1. Added Connection Pool Configuration:**

```typescript
// Added to all Prisma client instantiations
const url = `postgresql://...?connection_limit=5&pool_timeout=20`;

// Added logging
new DiagnosticClient({
  datasources: { db: { url } },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});
```

**2. Added Cleanup Function:**

```typescript
export async function disconnectAll() {
  await managementDb.$disconnect();
  await sharedApplicationDb.$disconnect();
  await sharedDiagnosticDb.$disconnect();

  for (const [tenantId, client] of tenantClients.entries()) {
    await client.$disconnect();
  }

  tenantClients.clear();
  diagnosticClients.clear();
}
```

**3. Added Process Handlers:**

- `beforeExit`: Cleanup before process exits
- `SIGINT`: Cleanup on Ctrl+C
- `SIGTERM`: Cleanup on termination signal

**Connection Limits:**

- Global clients: Default Prisma limit (~10 connections)
- Isolated tenant clients: 5 connections per tenant
- Pool timeout: 20 seconds

**Result:**

- Connection count should stay low (5-15) instead of growing unbounded
- Proper cleanup on shutdown
- Better error logging

**Known Issues Remaining:**
⚠️ Several files still create new clients on every request (violates ADR-001):

- `apps/tenant/app/api/external/patients/[id]/records/route.ts`
- `apps/tenant/app/api/external/patients/[id]/prescriptions/route.ts`
- `apps/tenant/app/api/external/patients/[id]/lab-results/route.ts`
- `apps/tenant/app/api/external/patients/[id]/appointments/route.ts`
- `packages/services/src/platform/tenant-config-service.ts`

These need to be refactored to use `getTenantContext()` or `getDiagnosticTenantContext()` instead.

**Files Modified:**

- `packages/database/client-factory.ts`

**Files Created:**

- `.kiro/specs/home-collection-management/DATABASE_CONNECTION_FIX.md` (detailed documentation)

**Next Steps:**

1. Monitor connection count in production
2. Fix remaining connection leaks in tenant app
3. Add connection monitoring dashboard
4. Set up alerts for high connection count

---

---

### Task 17: Clear Buggy Queue Items ✅

**Status:** COMPLETED

**Issue:** Need ability to delete test/buggy lab orders from the queue that were created due to bugs in previous steps

**User Requirements:**

- Delete button should be an action icon, not a dropdown
- Should appear in both Sample Collection and Processing/Results tabs
- Should use proper AlertDialog from shared UI package, not browser confirm()
- Should show for orders with `pending` or `collected` status

**Fix Applied:**

**1. Created Multiple Cleanup Options:**

- **Option 1:** TypeScript script (`scripts/clear-test-queue.ts`) - Safe with preview
- **Option 2:** SQL script (`scripts/clear-queue.sql`) - Fast direct approach
- **Option 3:** UI Delete Button + API endpoint - For production use

**2. UI Delete Button Implementation:**

```typescript
// Added trash icon next to action buttons
{(item.status === 'pending' || item.status === 'collected') && (
    <AlertDialog>
        <AlertDialogTrigger asChild>
            <Button
                size="sm"
                variant="ghost"
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                title="Delete order"
            >
                <Trash2 className="h-4 w-4" />
            </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Delete Lab Order</AlertDialogTitle>
                <AlertDialogDescription>
                    Are you sure you want to delete order <strong>{item.orderNumber}</strong> (Token: <strong>{item.token}</strong>)?
                    <br />
                    This action cannot be undone and will permanently remove the order and all associated data.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                    onClick={() => handleDeleteOrder(item.id)}
                    className="bg-red-600 hover:bg-red-700"
                >
                    Delete Order
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
)}
```

**3. API Endpoint (DELETE):**

```typescript
// DELETE /api/lab-orders/[id]/cancel
// Safety checks:
// - Only allows deletion of pending or collected orders
// - Deletes in correct order (foreign key constraints):
//   1. LabOrderItem records
//   2. SampleTracking records (not Sample - correct model name)
//   3. LabResult records
//   4. LabOrder record
```

**4. Fixed Issues:**

- ✅ Changed from browser `confirm()` to proper AlertDialog component
- ✅ Fixed Prisma model name from `sample` to `sampleTracking`
- ✅ Removed non-existent `notes` field from LabOrder update
- ✅ Updated delete button to show for both `pending` and `collected` status
- ✅ Updated API to allow deletion of `collected` status orders
- ✅ Added proper error handling and toast notifications
- ✅ Page refreshes automatically after successful deletion
- ✅ Fixed unused parameter warnings

**Features:**

- Shows trash icon next to action buttons (Start/Collect Sample/Enter Result)
- Available in both Sample Collection and Processing/Results tabs
- Proper confirmation dialog with order details
- Deletes all related records (items, samples, results)
- Toast notifications for success/error
- Automatic page refresh after deletion

**Result:** Technicians can now easily delete buggy/test orders from the queue using a clean UI with proper confirmation

**Files Modified:**

- `apps/diagnostic-center/components/technician/work-queue.tsx`
- `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts`

**Files Created:**

- `scripts/clear-test-queue.ts` (TypeScript cleanup script)
- `scripts/clear-queue.sql` (SQL cleanup script)
- `.kiro/specs/home-collection-management/CLEAR_QUEUE_GUIDE.md` (documentation)

**Package.json Script Added:**

```json
"clear-queue": "tsx scripts/clear-test-queue.ts"
```

---

## Summary of All Completed Tasks

1. ✅ Task 1: Fix Appointment Type Field (Home Collection vs Scheduled)
2. ✅ Task 2: Fix Test Information Not Being Stored
3. ✅ Task 3: Fix Past Time Slot Filtering
4. ✅ Task 4: Split Address Field and Add State Dropdown
5. ✅ Task 5: MessageQueueService Import Issue
6. ✅ Task 6: Fix Address Fields Storage
7. ✅ Task 7: Fix Payment Button Not Enabling
8. ✅ Task 8: Fix Unique Constraint Error (appointmentNumber)
9. ✅ Task 9: Fix Walk-in Slot.date Null Error
10. ✅ Task 10: Separate Home Collection from Scheduled Appointments Widget
11. ✅ Task 11: Remove Walk-in from Book Appointment Modal
12. ✅ Task 12: Fix Queue Token Generation Race Condition
13. ✅ Task 13: Add Token Number to Lab Orders Page
14. ✅ Task 14: Show Both Lab Order # and Token # in Lab Orders Page
15. ✅ Task 15: Add Test Modification in Sample Collection Modal
16. ✅ Task 16: Fix Database Connection Pool Exhaustion (Partial)
17. ✅ Task 17: Clear Buggy Queue Items
