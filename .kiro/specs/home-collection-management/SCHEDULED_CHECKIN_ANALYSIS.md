# Scheduled Appointment Check-In Flow Analysis

## Overview

This document analyzes what happens when you click "Check-in" on a scheduled appointment in the Scheduled Appointments Widget.

---

## Current Flow

### 1. **UI Components**

#### Scheduled Appointments Widget

**File**: `apps/diagnostic-center/components/dashboard/scheduled-appointments-widget.tsx`

**Features**:

- Displays scheduled appointments for a selected date
- Filters by `bookingType=scheduled` (excludes home collection and walk-in)
- Shows patient name, MRN, phone, amount, appointment time
- Three action buttons per appointment:
  - ✅ Check In (green)
  - 🔄 Reschedule (blue)
  - ❌ Cancel (red)

**Check-In Trigger**:

```typescript
const handleCheckIn = (appointment: ScheduledAppointment) => {
  setSelectedAppointment(appointment);
  setCheckInDialogOpen(true);
};
```

#### Check-In Dialog

**File**: `apps/diagnostic-center/components/dashboard/check-in-dialog.tsx`

**Features**:

- Simple confirmation dialog
- Shows patient name, MRN, appointment time
- Two buttons: Cancel and Confirm Check In

**API Call**:

```typescript
const res = await fetch(`/api/appointments/${appointment.id}/check-in`, {
  method: "POST",
});
```

---

### 2. **Backend API Endpoint**

**File**: `apps/diagnostic-center/app/api/appointments/[id]/check-in/route.ts`

**Flow Steps**:

#### Step 1: Get Appointment Details

```typescript
const appointment = await db.appointment.findUnique({
  where: { id },
  include: { patient: true },
});
```

#### Step 2: Parse Tests from Appointment

```typescript
let tests: any[] = [];
try {
  const parsed = JSON.parse(appointment.chiefComplaint || "{}");
  tests = parsed.tests || [];
} catch (e) {
  console.warn("Could not parse appointment tests:", e);
}
```

⚠️ **Issue**: Tests are stored in `chiefComplaint` field as JSON string

#### Step 3: Create Lab Order

```typescript
if (!labOrderId && tests.length > 0) {
  const labOrder = await LabOrderService.createOrder(user.tenantId, {
    patientId: appointment.patientId,
    sourceType: "walk_in",
    collectionMode: "walk_in",
    collectionDate: new Date(),
    items: tests.map((t: any) => ({
      itemType: t.type === "PACKAGE" ? "package" : "test",
      testId: t.type === "TEST" ? t.id : undefined,
      packageId: t.type === "PACKAGE" ? t.id : undefined,
      name: t.name,
      price: t.price,
    })),
  });
  labOrderId = labOrder.id;
}
```

#### Step 4: Update Appointment Status

```typescript
const updatedAppointment = await db.appointment.update({
  where: { id },
  data: {
    status: "in_progress",
    checkedInAt: new Date(),
    serviceId: labOrderId,
    serviceType: "lab_test",
  },
});
```

#### Step 5: Emit Socket Events

```typescript
SocketEvents.emitAppointmentCheckedIn(user.tenantId, updatedAppointment);
SocketEvents.emitLabOrderCreated(user.tenantId, labOrder);
```

---

### 3. **LabOrderService**

**File**: `packages/services/src/diagnostic/lab-order-service.ts`

**createOrder Method**:

```typescript
static async createOrder(tenantId: string, data: LabOrderCreateData) {
    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

    // Calculate totals
    const totalAmount = data.items.reduce((sum, item) => sum + item.price, 0)
    const gstAmount = totalAmount * 0.05 // 5% GST
    const netAmount = totalAmount + gstAmount

    const order = await db.labOrder.create({
        data: {
            tenantId,
            orderNumber,
            patientId: data.patientId,
            sourceType: data.sourceType,
            collectionMode: data.collectionMode,
            status: 'pending',
            totalAmount,
            gstAmount,
            netAmount,
            paymentStatus: 'pending',
            checkedInAt: data.checkedInAt,
            queueJoinedAt: data.queueJoinedAt,
            items: {
                create: data.items.map(item => ({
                    itemType: item.itemType,
                    testId: item.testId,
                    packageId: item.packageId,
                    name: item.name,
                    price: item.price
                }))
            }
        },
        include: {
            items: true,
            patient: true
        }
    })

    return order
}
```

---

## Analysis: What's Missing?

### ❌ 1. **NO Queue Token Generation**

**Current**: Order number is generated as `ORD-{timestamp}-{random}`
**Missing**: No `queueToken` field is set (should be A001, A002, etc.)

**Impact**:

- Lab orders from scheduled appointments won't appear in the technician queue with proper tokens
- Technicians can't call patients by token number

**Fix Needed**: Use `QueueService.generateLabToken()` to generate queue token

---

### ❌ 2. **NO Test/Imaging Modification**

**Current**: Check-in dialog is a simple confirmation with no editing capability
**Missing**:

- No UI to view current tests
- No ability to add/remove tests
- No ability to modify imaging orders

**Impact**:

- If patient wants to add tests at check-in, staff must cancel and rebook
- No flexibility for last-minute changes

**Fix Needed**: Add test selection UI similar to walk-in booking flow

---

### ❌ 3. **NO Payment Collection**

**Current**: Lab order is created with `paymentStatus: 'pending'`
**Missing**:

- No payment collection step
- No payment method selection
- No payment amount confirmation

**Impact**:

- All scheduled appointments checked in without payment
- Payment must be collected separately later
- No integration with billing workflow

**Fix Needed**: Add payment collection step before completing check-in

---

### ❌ 4. **NO Imaging Order Support**

**Current**: Only creates lab orders
**Missing**:

- No check for imaging appointments
- No imaging order creation
- No support for mixed lab + imaging appointments

**Impact**:

- Imaging appointments can't be checked in properly
- No workflow for radiology/ultrasound appointments

**Fix Needed**: Detect appointment type and create appropriate orders

---

### ✅ 5. **Socket Events ARE Emitted**

**Current**:

```typescript
SocketEvents.emitAppointmentCheckedIn(user.tenantId, updatedAppointment);
SocketEvents.emitLabOrderCreated(user.tenantId, labOrder);
```

**Good**: Real-time updates are working

---

## Comparison with Walk-In Flow

| Feature             | Walk-In Flow       | Scheduled Check-In | Status |
| ------------------- | ------------------ | ------------------ | ------ |
| Patient Selection   | ✅ Search/Register | ✅ Pre-registered  | ✅     |
| Test Selection      | ✅ Full UI         | ❌ No editing      | ❌     |
| Payment Collection  | ✅ Required        | ❌ Skipped         | ❌     |
| Queue Token         | ✅ Generated       | ❌ Not generated   | ❌     |
| Lab Order Creation  | ✅ With items      | ✅ With items      | ✅     |
| Socket Events       | ✅ Emitted         | ✅ Emitted         | ✅     |
| Workflow Timestamps | ✅ Set             | ⚠️ Partial         | ⚠️     |

---

## Recommended Solution: Reuse Walk-In UI with Prefilled Data

### ✅ **Best Approach: Reuse Existing RegistrationModal**

Instead of creating new UI components, we should **reuse the walk-in RegistrationModal** and prefill it with appointment data. This approach:

1. **Maintains UI Consistency** - Same experience for staff
2. **Reduces Code Duplication** - No new components to maintain
3. **Faster Implementation** - Just pass props to existing components
4. **Easier Testing** - Existing components already tested

---

### Implementation Strategy

#### 1. **Modify RegistrationModal to Accept Initial Data**

**File**: `apps/diagnostic-center/components/front-desk/registration-modal.tsx`

**Current Props**:

```typescript
export function RegistrationModal({ children }: { children: React.ReactNode });
```

**New Props**:

```typescript
interface RegistrationModalProps {
  children: React.ReactNode;
  // NEW: Optional prefill data for scheduled check-in
  initialData?: {
    patient?: any;
    tests?: any[];
    appointmentId?: string;
    skipPatientStep?: boolean; // Auto-advance past patient selection
  };
}

export function RegistrationModal({
  children,
  initialData,
}: RegistrationModalProps);
```

**Changes**:

```typescript
// Initialize state with prefilled data
const [patient, setPatient] = useState<any>(initialData?.patient || null);
const [tests, setTests] = useState<any[]>(initialData?.tests || []);
const [step, setStep] = useState(initialData?.skipPatientStep ? 2 : 1);

// Store appointmentId for linking
const [appointmentId] = useState(initialData?.appointmentId);
```

---

#### 2. **Update Check-In Dialog to Open RegistrationModal**

**File**: `apps/diagnostic-center/components/dashboard/check-in-dialog.tsx`

**Replace Simple Dialog with RegistrationModal Trigger**:

```typescript
import { RegistrationModal } from "../front-desk/registration-modal"

export function CheckInDialog({
    open,
    onOpenChange,
    appointment,
    onSuccess
}: CheckInDialogProps) {
    // Parse tests from appointment
    const tests = useMemo(() => {
        try {
            const parsed = JSON.parse(appointment.chiefComplaint || '{}')
            return parsed.tests || []
        } catch (e) {
            return []
        }
    }, [appointment])

    return (
        <RegistrationModal
            initialData={{
                patient: appointment.patient,
                tests: tests,
                appointmentId: appointment.id,
                skipPatientStep: true  // Skip to test selection
            }}
        >
            {/* Trigger button - controlled by parent */}
        </RegistrationModal>
    )
}
```

**Alternative: Direct Integration in Widget**:

```typescript
// In scheduled-appointments-widget.tsx
<RegistrationModal
    initialData={{
        patient: selectedAppointment.patient,
        tests: parseTests(selectedAppointment),
        appointmentId: selectedAppointment.id,
        skipPatientStep: true
    }}
>
    <Button size="sm" variant="ghost">
        <CheckCircle className="h-4 w-4 text-green-600" />
    </Button>
</RegistrationModal>
```

---

#### 3. **Update API Endpoint to Handle Appointment Link**

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`

**Add appointmentId to Request**:

```typescript
const body = await req.json();
const { patient, tests, payment, appointmentId } = body;

// If appointmentId provided, update appointment status
if (appointmentId) {
  await db.appointment.update({
    where: { id: appointmentId },
    data: {
      status: "in_progress",
      checkedInAt: new Date(),
      serviceId: labOrder.id,
      serviceType: "lab_test",
    },
  });
}
```

---

### UI Flow Comparison

#### Walk-In Flow (Current):

```
Step 1: Patient Lookup/Register
  ↓
Step 2: Test Selection
  ↓
Step 3: Payment Collection
  ↓
Step 4: Success (Token Display)
```

#### Scheduled Check-In Flow (Proposed):

```
Step 1: Patient Lookup (PREFILLED, AUTO-SKIP)
  ↓
Step 2: Test Selection (PREFILLED, EDITABLE)
  ↓
Step 3: Payment Collection (EMPTY, REQUIRED)
  ↓
Step 4: Success (Token Display)
```

---

### Benefits of This Approach

| Aspect               | Benefit                           |
| -------------------- | --------------------------------- |
| **Code Reuse**       | 100% - No new UI components       |
| **Consistency**      | Same UX for walk-in and scheduled |
| **Maintenance**      | Single codebase for both flows    |
| **Testing**          | Existing tests cover both flows   |
| **Development Time** | 2-3 hours vs 8-12 hours           |
| **Bug Risk**         | Low - reusing tested components   |

---

### Implementation Checklist

- [ ] Add `initialData` prop to RegistrationModal
- [ ] Initialize state with prefilled patient and tests
- [ ] Add `skipPatientStep` logic to auto-advance
- [ ] Store `appointmentId` for API linking
- [ ] Update `/api/queue/register` to handle appointmentId
- [ ] Update appointment status after check-in
- [ ] Test with scheduled appointments
- [ ] Verify token generation works
- [ ] Verify payment collection works
- [ ] Verify socket events are emitted

---

## Recommended Improvements

### Priority 1: Add Queue Token Generation

**Why**: Critical for technician workflow
**Effort**: Low (1-2 hours)
**Implementation**:

```typescript
// In check-in route.ts
const { QueueService } = await import("@healthai/services");
const queueToken = await QueueService.generateLabToken(user.tenantId);

// Add to lab order creation
const labOrder = await LabOrderService.createOrder(user.tenantId, {
  // ... existing fields
  queueToken,
  queueJoinedAt: new Date(),
});
```

---

### Priority 2: Add Test Modification UI

**Why**: Flexibility for last-minute changes
**Effort**: Medium (4-6 hours)
**Implementation**:

1. Add test display section to check-in dialog
2. Add "Modify Tests" button
3. Integrate TestSelection component
4. Update lab order items before check-in

**Similar to**: Sample Collection Modal test editing (Task 15)

---

### Priority 3: Add Payment Collection

**Why**: Complete billing workflow
**Effort**: Medium (4-6 hours)
**Implementation**:

1. Add payment step to check-in dialog
2. Show total amount from tests
3. Collect payment method and amount
4. Update lab order `paymentStatus` to 'paid'
5. Create payment record

**Similar to**: Walk-in payment collection flow

---

### Priority 4: Add Imaging Support

**Why**: Support all appointment types
**Effort**: High (8-12 hours)
**Implementation**:

1. Detect appointment service type (lab/imaging/both)
2. Create ImagingOrder for imaging appointments
3. Support mixed appointments (lab + imaging)
4. Generate separate tokens for each service type

---

## Code Locations

### Files to Modify:

1. `apps/diagnostic-center/components/dashboard/check-in-dialog.tsx` - Add test editing and payment UI
2. `apps/diagnostic-center/app/api/appointments/[id]/check-in/route.ts` - Add token generation and payment handling
3. `packages/services/src/diagnostic/lab-order-service.ts` - Add queueToken parameter

### Files to Reference:

1. `apps/diagnostic-center/components/front-desk/appointment-modal.tsx` - Walk-in flow
2. `apps/diagnostic-center/components/technician/sample-collection-modal.tsx` - Test editing UI
3. `apps/diagnostic-center/components/front-desk/payment-collection.tsx` - Payment UI
4. `packages/services/src/diagnostic/queue-service.ts` - Token generation

---

## Summary

**Current State**:

- ✅ Basic check-in works
- ✅ Lab orders are created
- ✅ Socket events are emitted
- ❌ No queue tokens
- ❌ No test modification
- ❌ No payment collection
- ❌ No imaging support

**Recommended Solution**:
**Reuse Walk-In RegistrationModal with prefilled data** instead of creating new UI components.

**Implementation Effort**:

- **New UI Approach**: 12-16 hours
- **Reuse UI Approach**: 2-3 hours ✅

**Key Changes**:

1. Add `initialData` prop to RegistrationModal (30 min)
2. Prefill patient and tests from appointment (30 min)
3. Auto-skip patient step for scheduled check-in (15 min)
4. Update API to link appointment to lab order (30 min)
5. Testing and refinement (30 min)

**Total**: ~2-3 hours vs 12-16 hours for new UI

---

## Code Example: Minimal Changes Required

### Change 1: RegistrationModal Props

```typescript
// Add optional initialData prop
interface RegistrationModalProps {
  children: React.ReactNode;
  initialData?: {
    patient?: any;
    tests?: any[];
    appointmentId?: string;
    skipPatientStep?: boolean;
  };
}
```

### Change 2: Initialize State with Prefill

```typescript
const [patient, setPatient] = useState<any>(initialData?.patient || null);
const [tests, setTests] = useState<any[]>(initialData?.tests || []);
const [step, setStep] = useState(initialData?.skipPatientStep ? 2 : 1);
```

### Change 3: Use in Scheduled Widget

```typescript
<RegistrationModal
    initialData={{
        patient: appointment.patient,
        tests: parseTests(appointment),
        appointmentId: appointment.id,
        skipPatientStep: true
    }}
>
    <Button><CheckCircle /> Check In</Button>
</RegistrationModal>
```

That's it! The existing RegistrationModal handles everything else:

- ✅ Test selection (prefilled, editable)
- ✅ Payment collection
- ✅ Token generation
- ✅ Socket events
- ✅ Success screen
