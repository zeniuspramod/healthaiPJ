# Simplified Home Collection Workflow - Design Document

## User Feedback

- **Too many clicks** - Current workflow has too many status transitions
- **Simplified buttons needed** - Just Navigate, Start Collection, Cancel
- **Multiple samples per test** - How are they tracked?
- **Payment collection** - How is it handled at patient's home?

## Current Database Schema Analysis

### Sample Tracking

The system has TWO levels of sample tracking:

#### 1. LabOrder Level (One per appointment)

```prisma
model LabOrder {
  barcodeNumber     String?   @unique  // ONE barcode per order
  sampleCollectedAt DateTime?
  sampleReceivedAt  DateTime?
  status            String    // "pending", "collected", "processing"
}
```

#### 2. SampleTracking Level (Multiple per order)

```prisma
model SampleTracking {
  id            String @id
  orderId       String
  barcodeNumber String @unique  // MULTIPLE barcodes per order
  sampleType    String          // "blood", "urine", "stool"
  containerType String?         // "EDTA tube", "Plain tube"
  collectedAt   DateTime?
  status        String          // "collected", "received", "processed"
}
```

**KEY INSIGHT**: The system SUPPORTS multiple samples per order via `SampleTracking` table, but the current UI only uses the single `LabOrder.barcodeNumber` field!

### Payment Tracking

Payments are tracked at TWO levels:

#### 1. Appointment Level

```prisma
model Appointment {
  totalAmount   Float?  // Total cost
  advanceAmount Float   // Paid during booking
  paidAmount    Float   // Total paid so far
  balanceAmount Float?  // Remaining
  paymentStatus String  // "PENDING", "PARTIAL", "PAID"
  paymentTiming String  // "advance", "on_service"
}
```

#### 2. LabOrder Level

```prisma
model LabOrder {
  totalAmount    Float
  discountAmount Float
  gstAmount      Float
  netAmount      Float
  paymentStatus  String  // "pending", "paid", "partial"
}
```

**KEY INSIGHT**: Payment can be collected at booking (advance) or at service time (on_service). The system tracks both!

## Simplified Workflow Design

### Workflow States (Simplified)

```
┌─────────────────────────────────────────────────────────┐
│ APPOINTMENT CARD                                        │
│                                                         │
│ Patient: John Doe                                       │
│ Tests: CBC, Blood Sugar, Lipid Profile                 │
│ Address: 123 Main St, Pincode: 560001                  │
│ Time: 09:00-11:00                                       │
│ Payment: ₹1,500 (₹500 paid, ₹1,000 pending)           │
│                                                         │
│ Status: Scheduled                                       │
│                                                         │
│ [Navigate] [Start Collection] [Cancel]                 │
└─────────────────────────────────────────────────────────┘
```

### Button Actions

#### 1. Navigate Button

- **Always visible**
- Opens Google Maps with patient address
- No status change

#### 2. Start Collection Button

- **Visible when**: status = "scheduled"
- **Action**: Opens collection modal with:
  - Test list with sample requirements
  - Sample collection checklist
  - Barcode entry for each sample
  - Payment collection (if balance pending)
  - Confirmation
- **Updates**:
  - Appointment status → "collected"
  - LabOrder status → "collected"
  - Creates SampleTracking records
  - Updates payment if collected

#### 3. Cancel Button

- **Always visible** (except when collected)
- **Action**: Opens cancellation modal with:
  - Reason dropdown
  - Optional notes
  - Confirmation
- **Updates**:
  - Appointment status → "cancelled"
  - LabOrder status → "cancelled"
  - Sends notification to patient

## Start Collection Modal Design

### Step 1: Test & Sample Overview

```
┌─────────────────────────────────────────────────────────┐
│ Collect Samples - John Doe                             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Tests Ordered:                                          │
│                                                         │
│ ✓ Complete Blood Count (CBC)                           │
│   Sample: Blood (EDTA tube - Purple cap)               │
│   Volume: 2-3 ml                                        │
│   [Enter Barcode: ___________] [Scan]                  │
│                                                         │
│ ✓ Blood Sugar (Fasting)                                │
│   Sample: Blood (Fluoride tube - Gray cap)             │
│   Volume: 2 ml                                          │
│   [Enter Barcode: ___________] [Scan]                  │
│                                                         │
│ ✓ Lipid Profile                                        │
│   Sample: Blood (Plain tube - Red cap)                 │
│   Volume: 3-5 ml                                        │
│   [Enter Barcode: ___________] [Scan]                  │
│                                                         │
│ Total Samples: 3                                        │
│                                                         │
│ [Next: Payment]                                         │
└─────────────────────────────────────────────────────────┘
```

### Step 2: Payment Collection (if balance pending)

```
┌─────────────────────────────────────────────────────────┐
│ Collect Payment - John Doe                             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Total Amount:    ₹1,500                                 │
│ Advance Paid:    ₹500                                   │
│ Balance Due:     ₹1,000                                 │
│                                                         │
│ Collect Now:                                            │
│ ○ Full Amount (₹1,000)                                  │
│ ○ Partial Amount                                        │
│   [Enter Amount: ___________]                           │
│ ○ Skip (Collect Later)                                  │
│                                                         │
│ Payment Method:                                         │
│ ○ Cash                                                  │
│ ○ UPI/Card                                              │
│ ○ Online (Send Link)                                    │
│                                                         │
│ [Back] [Confirm Collection]                             │
└─────────────────────────────────────────────────────────┘
```

### Step 3: Confirmation

```
┌─────────────────────────────────────────────────────────┐
│ Collection Summary                                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Patient: John Doe                                       │
│                                                         │
│ Samples Collected:                                      │
│ • CBC - Barcode: BC001234                               │
│ • Blood Sugar - Barcode: BC001235                       │
│ • Lipid Profile - Barcode: BC001236                     │
│                                                         │
│ Payment Collected: ₹1,000 (Cash)                        │
│ Remaining Balance: ₹0                                   │
│                                                         │
│ ✓ Patient will receive SMS with sample details         │
│ ✓ Samples will be submitted to lab                      │
│                                                         │
│ [Confirm & Complete]                                    │
└─────────────────────────────────────────────────────────┘
```

## Database Updates on "Start Collection"

### 1. Update Appointment

```typescript
await db.appointment.update({
  where: { id: appointmentId },
  data: {
    status: "collected",
    paidAmount: { increment: collectedAmount },
    balanceAmount: { decrement: collectedAmount },
    paymentStatus: balanceAmount === 0 ? "PAID" : "PARTIAL",
    completedAt: new Date(),
  },
});
```

### 2. Update LabOrder

```typescript
await db.labOrder.update({
  where: { id: labOrderId },
  data: {
    status: "collected",
    sampleCollectedAt: new Date(),
    paymentStatus: balanceAmount === 0 ? "paid" : "partial",
  },
});
```

### 3. Create SampleTracking Records (One per sample)

```typescript
for (const sample of samples) {
  await db.sampleTracking.create({
    data: {
      tenantId,
      orderId: labOrderId,
      barcodeNumber: sample.barcode,
      sampleType: sample.type, // "blood", "urine"
      containerType: sample.container, // "EDTA tube"
      collectedAt: new Date(),
      collectedBy: userId,
      status: "collected",
    },
  });
}
```

### 4. Create Payment Record (if payment collected)

```typescript
if (collectedAmount > 0) {
  await db.payment.create({
    data: {
      tenantId,
      appointmentId,
      amount: collectedAmount,
      method: paymentMethod,
      status: "completed",
      collectedBy: userId,
      collectedAt: new Date(),
    },
  });
}
```

## Sample Requirements Lookup

### How to determine sample requirements per test?

#### Option 1: Add to LabTest Model

```prisma
model LabTest {
  id            String @id
  name          String
  sampleType    String   // "blood", "urine", "stool"
  containerType String?  // "EDTA tube", "Plain tube"
  volume        String?  // "2-3 ml"
  instructions  String?  // "Fasting required"
}
```

#### Option 2: Use JSON field in LabTest

```prisma
model LabTest {
  id               String @id
  name             String
  sampleRequirements Json?  // { type, container, volume, instructions }
}
```

**Recommendation**: Use Option 1 (separate fields) for better querying and validation.

## Payment Collection Scenarios

### Scenario 1: Full Advance Payment

```
Booking: ₹1,500 paid
Collection: ₹0 due
Action: Skip payment step, just collect samples
```

### Scenario 2: Partial Advance Payment

```
Booking: ₹500 paid
Collection: ₹1,000 due
Action: Show payment step, collect balance
```

### Scenario 3: No Advance Payment

```
Booking: ₹0 paid (pay-at-service)
Collection: ₹1,500 due
Action: Show payment step, collect full amount
```

### Scenario 4: Partial Collection at Home

```
Booking: ₹500 paid
Collection: ₹500 collected (partial)
Remaining: ₹500 (collect at center or online)
Action: Update paidAmount, keep paymentStatus as "PARTIAL"
```

## API Endpoints Needed

### 1. Get Sample Requirements

```
GET /api/home-collection/appointments/[id]/sample-requirements

Response:
{
  appointment: {...},
  tests: [
    {
      testId: "test-1",
      testName: "CBC",
      sampleType: "blood",
      containerType: "EDTA tube",
      volume: "2-3 ml",
      instructions: "No fasting required"
    }
  ],
  payment: {
    totalAmount: 1500,
    paidAmount: 500,
    balanceAmount: 1000
  }
}
```

### 2. Complete Collection

```
POST /api/home-collection/appointments/[id]/complete-collection

Request:
{
  samples: [
    {
      testId: "test-1",
      barcodeNumber: "BC001234",
      sampleType: "blood",
      containerType: "EDTA tube"
    }
  ],
  payment: {
    amount: 1000,
    method: "cash"
  }
}

Response:
{
  success: true,
  appointment: {...},
  samples: [...],
  payment: {...},
  receipt: {
    receiptNumber: "RCP001234",
    pdfUrl: "/receipts/RCP001234.pdf"
  }
}
```

## Implementation Priority

### Phase 1: Simplified UI (1-2 hours)

1. Update My Collections page with 3 buttons only
2. Create Start Collection modal (multi-step)
3. Create Cancel modal with reason
4. Remove intermediate status buttons

### Phase 2: Sample Tracking (2-3 hours)

1. Add sample requirement fields to LabTest model
2. Create sample requirements API endpoint
3. Update collection API to create SampleTracking records
4. Test with multiple samples per appointment

### Phase 3: Payment Collection (2-3 hours)

1. Add payment step to collection modal
2. Create payment collection API
3. Generate payment receipt
4. Update payment status correctly

### Phase 4: Testing & Polish (1 hour)

1. Test complete workflow end-to-end
2. Test edge cases (no payment due, partial payment)
3. Test with multiple samples
4. Verify notifications

## Benefits of Simplified Workflow

### For Staff

- **Fewer clicks**: 3 buttons instead of 5-6
- **Clear workflow**: Navigate → Collect → Done
- **All-in-one**: Samples + Payment in one modal
- **Less confusion**: No intermediate statuses

### For Patients

- **Better experience**: Single interaction at home
- **Clear receipt**: All samples and payment in one receipt
- **Faster service**: No waiting for status updates

### For Lab

- **Better tracking**: Individual barcodes per sample
- **Quality control**: Know which tube for which test
- **Audit trail**: Complete chain of custody

## Migration Notes

### Existing Data

- Current appointments use single `LabOrder.barcodeNumber`
- Need to migrate to `SampleTracking` table
- Can keep `LabOrder.barcodeNumber` for backward compatibility

### Backward Compatibility

- If `SampleTracking` records don't exist, fall back to `LabOrder.barcodeNumber`
- Gradually migrate as new collections happen
- Old receipts still work with single barcode

## Questions to Resolve

1. **Sample requirements data**: Do we have this data for existing tests? Need to populate?
2. **Payment methods**: Do we support UPI/Card at home? Or just cash?
3. **Receipt generation**: PDF or just SMS with details?
4. **Barcode scanning**: Camera integration or manual entry only?
5. **Offline mode**: Should payment collection work offline?
