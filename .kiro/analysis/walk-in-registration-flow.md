# Walk-In Registration Flow Analysis

## Overview

Complete analysis of the walk-in patient registration flow from patient creation to order generation and token assignment.

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    WALK-IN REGISTRATION FLOW                     │
└─────────────────────────────────────────────────────────────────┘

1. PATIENT IDENTIFICATION/CREATION
   ├─ Search existing patient (phone/name)
   ├─ If not found → Create new patient
   │  ├─ PatientService.createPatient()
   │  ├─ Generate MRN: DIA-000001, DIA-000002, etc.
   │  └─ Store patient demographics
   └─ Get patientId

2. TEST SELECTION
   ├─ Select Lab Tests (TEST type)
   ├─ Select Packages (PACKAGE type)
   └─ Select Imaging Services (IMAGING type)

3. PAYMENT COLLECTION (Optional for walk-in)
   ├─ Calculate total amount
   ├─ Collect payment (CASH/UPI/CARD)
   └─ Generate receipt number

4. CAPACITY CHECK & RESERVATION
   ├─ Get current hour block (e.g., "09:00-10:00")
   ├─ CapacityService.findAvailableCapacityBlock()
   │  ├─ Check lab capacity (if lab tests selected)
   │  └─ Check imaging capacity (if imaging selected)
   └─ Reserve capacity slots

5. ORDER CREATION (Parallel for Lab + Imaging)

   ┌─────────────────────────────────────────────────────────────┐
   │ LAB ORDERS (if lab tests/packages selected)                 │
   ├─────────────────────────────────────────────────────────────┤
   │ 5a. UnifiedAppointmentService.createAppointment()           │
   │     ├─ Create appointment record                            │
   │     ├─ Link to capacity block                               │
   │     └─ Trigger LabOrderService.createOrder()                │
   │                                                              │
   │ 5b. LabOrderService.createOrder()                           │
   │     ├─ Generate order number: ORD-{timestamp}-{random}      │
   │     ├─ Generate queue token: A001, A002, A003...            │
   │     │  └─ Uses transaction with FOR UPDATE lock             │
   │     ├─ Create lab_orders record                             │
   │     ├─ Create lab_order_items records                       │
   │     └─ Return order with queueToken                         │
   │                                                              │
   │ 5c. LabOrderService.getMostRecentOrderForPatient()          │
   │     └─ Retrieve the just-created order                      │
   └─────────────────────────────────────────────────────────────┘

   ┌─────────────────────────────────────────────────────────────┐
   │ IMAGING ORDERS (if imaging services selected)               │
   ├─────────────────────────────────────────────────────────────┤
   │ 5d. UnifiedAppointmentService.createAppointment()           │
   │     ├─ Create appointment record                            │
   │     ├─ Link to capacity block                               │
   │     └─ NO lab order creation (imaging separate)             │
   │                                                              │
   │ 5e. ImagingOrderService.createOrder()                       │
   │     ├─ Generate order number: IMG-{timestamp}-{random}      │
   │     ├─ Generate queue token: I001, I002, I003...            │
   │     │  └─ Uses transaction with FOR UPDATE lock             │
   │     ├─ Create imaging_orders record                         │
   │     ├─ Create imaging_order_items records                   │
   │     └─ Return order with queueToken                         │
   └─────────────────────────────────────────────────────────────┘

6. PAYMENT RECORD CREATION
   ├─ PaymentService.createPayment()
   ├─ Link to primary order (lab or imaging)
   ├─ Generate receipt number: RCP-{timestamp}-{random}
   └─ Store payment details

7. SOCKET.IO EVENTS
   ├─ Emit "queue:updated" for lab
   ├─ Emit "queue:item:added" with token
   ├─ Emit "imaging-order:created"
   └─ Emit "patient:created" (if new patient)

8. RESPONSE
   └─ Return {
       success: true,
       patientId,
       queueToken,
       labOrderId,
       imagingOrderId,
       labAppointmentNumber,
       imagingAppointmentNumber,
       receiptNumber
     }
```

## Queue Token Generation

### Lab Orders

- **Prefix**: `A` (e.g., A001, A002, A003)
- **Reset**: Daily (based on queueDate field)
- **Locking**: Uses `FOR UPDATE` in transaction
- **Query**: Checks `lab_orders` table for last token of the day

### Imaging Orders

- **Prefix**: `I` (e.g., I001, I002, I003)
- **Reset**: Daily (based on createdAt date)
- **Locking**: Uses `FOR UPDATE` in transaction
- **Query**: Checks `imaging_orders` table for last token of the day

### Token Collision Prevention

1. **Different Prefixes**: Lab (A) vs Imaging (I) - no overlap
2. **Transaction Locking**: `FOR UPDATE` prevents race conditions
3. **Separate Tables**: Each service checks its own table
4. **Date-based Reset**: Tokens reset daily

## Critical Issues Fixed

### Issue 1: Unique Token Constraint Violation

**Problem**: Imaging orders were generating tokens without proper transaction locking

**Root Cause**:

```typescript
// OLD CODE (WRONG)
const queueToken = await this.generateImagingToken(tenantId)
const order = await db.imagingOrder.create({ ... })
```

This created a race condition where two concurrent requests could get the same token.

**Solution**:

```typescript
// NEW CODE (CORRECT)
return await db.$transaction(async (tx) => {
  const lastOrder = await tx.$queryRaw`
    SELECT "queueToken" FROM "imaging_orders"
    WHERE "tenantId" = ${tenantId}
    ORDER BY "queueToken" DESC
    LIMIT 1
    FOR UPDATE  // ← Locks the row
  `
  const queueToken = generateNext(lastOrder)
  const order = await tx.imagingOrder.create({ ... })
  return order
})
```

### Issue 2: Service Layer Violations in Register API

**Problem**: API was directly accessing database for:

- Tenant config lookup
- Capacity block finding
- Lab order retrieval

**Solution**:

- Created `CapacityService.findAvailableCapacityBlock()`
- Created `LabOrderService.getMostRecentOrderForPatient()`
- Removed all direct database imports from API

### Issue 3: Code Duplication

**Problem**: Multiple dynamic imports scattered throughout the code

**Solution**: Consolidated all imports at the top of the file

## Service Layer Architecture

### Services Used

1. **PatientService**: Patient creation and management
2. **CapacityService**: Capacity block finding and reservation
3. **UnifiedAppointmentService**: Appointment creation
4. **LabOrderService**: Lab order creation and retrieval
5. **ImagingOrderService**: Imaging order creation
6. **PaymentService**: Payment record creation

### Data Flow

```
API Route (register/route.ts)
  ↓
PatientService.createPatient()
  ↓
CapacityService.findAvailableCapacityBlock()
  ↓
UnifiedAppointmentService.createAppointment()
  ├─→ LabOrderService.createOrder()
  └─→ ImagingOrderService.createOrder()
  ↓
LabOrderService.getMostRecentOrderForPatient()
  ↓
PaymentService.createPayment()
  ↓
Socket.IO Events
  ↓
Response
```

## Testing Checklist

### Patient Registration

- [ ] Create new patient with all fields
- [ ] Search and select existing patient
- [ ] Verify MRN generation is sequential
- [ ] Verify patient data is saved correctly

### Test Selection

- [ ] Select single lab test
- [ ] Select multiple lab tests
- [ ] Select package
- [ ] Select imaging service
- [ ] Select combination (lab + imaging)

### Payment Collection

- [ ] Cash payment
- [ ] UPI payment
- [ ] Card payment
- [ ] Partial payment
- [ ] No payment (scheduled)

### Order Creation

- [ ] Lab order created with correct items
- [ ] Imaging order created with correct items
- [ ] Both orders created when both selected
- [ ] Queue tokens are unique
- [ ] Queue tokens increment correctly
- [ ] Tokens reset daily

### Token Generation

- [ ] First token of day is A001/I001
- [ ] Tokens increment: A001, A002, A003
- [ ] No duplicate tokens
- [ ] Concurrent registrations don't collide
- [ ] Tokens reset at midnight

### Capacity Management

- [ ] Capacity block found for current hour
- [ ] Capacity reserved correctly
- [ ] Error when no capacity available
- [ ] Multiple orders don't exceed capacity

### Socket.IO Events

- [ ] queue:updated emitted for lab
- [ ] queue:item:added emitted with token
- [ ] imaging-order:created emitted
- [ ] patient:created emitted for new patients

## Known Limitations

1. **Tenant Name**: Currently uses default "DIAG" for MRN generation
   - TODO: Create TenantConfigService to get actual tenant name

2. **Lab Order Retrieval**: Uses time-based query to get just-created order
   - TODO: Modify UnifiedAppointmentService to return created lab order

3. **Single Queue**: Lab and imaging use separate queues
   - This is by design, not a limitation

## Scheduled Appointment Flow

The scheduled appointment flow is similar but with key differences:

1. **Capacity Reservation**: Done at booking time, not check-in
2. **Payment**: Can be advance, on-service, or post-service
3. **Queue Token**: Generated at check-in, not at booking
4. **Status**: Starts as "scheduled", moves to "checked_in"

### Scheduled Flow Diagram

```
1. Patient books appointment (online/phone)
   ├─ Select date/time slot
   ├─ Select tests
   ├─ Optional: Pay advance
   └─ Appointment created (status: scheduled)

2. Patient arrives at center
   ├─ Check-in at front desk
   ├─ Generate queue token
   ├─ Update status: checked_in
   └─ Join queue

3. Sample collection/imaging
   └─ Same as walk-in flow
```

## Recommendations

### Immediate

1. ✅ Fix imaging token generation (DONE)
2. ✅ Remove service layer violations (DONE)
3. ✅ Consolidate imports (DONE)

### Short-term

1. Add TenantConfigService for tenant name retrieval
2. Modify UnifiedAppointmentService to return created orders
3. Add retry logic for token generation failures

### Long-term

1. Consider unified queue token service
2. Add queue position estimation
3. Implement queue priority management
4. Add queue analytics and reporting

## Conclusion

The walk-in registration flow is now properly architected with:

- ✅ Service layer pattern compliance
- ✅ Transaction-based token generation
- ✅ Race condition prevention
- ✅ No code duplication
- ✅ Proper error handling

The unique token constraint violation issue has been resolved by implementing proper transaction locking in the imaging order service.
