# Imaging Order Complete Workflow

## From Order Creation to Results Delivery

This document explains the complete lifecycle of an imaging order in the diagnostic center system.

---

## Overview: Status Lifecycle

```
┌─────────────┐
│   ORDER     │
│  CREATION   │
└──────┬──────┘
       │
       ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  scheduled  │────▶│ in_progress  │────▶│  completed  │
└─────────────┘     └──────────────┘     └──────┬──────┘
                                                 │
                                                 ▼
                                          ┌─────────────┐
                                          │    draft    │
                                          └──────┬──────┘
                                                 │
                                                 ▼
                                          ┌─────────────┐
                                          │  verified   │
                                          └──────┬──────┘
                                                 │
                                                 ▼
                                          ┌─────────────┐
                                          │  released   │
                                          └─────────────┘
```

---

## Phase 1: Order Creation & Registration

### Step 1.1: Patient Registration

**Location**: Front Desk / Reception

**Actions**:

1. Patient arrives at diagnostic center
2. Front desk staff creates/retrieves patient record
3. Patient provides:
   - Personal details (name, age, gender, phone)
   - Clinical indication (reason for imaging)
   - Referring doctor details (if any)

**System**:

- Patient record created/updated in database
- MRN (Medical Record Number) assigned if new patient

### Step 1.2: Order Creation

**Location**: Front Desk / Billing

**Actions**:

1. Staff selects imaging service(s):
   - Ultrasound Abdomen
   - X-Ray Chest
   - 2D Echocardiography
   - CT Scan, MRI, etc.
2. System calculates pricing
3. Payment collected (full or partial)
4. Order created

**System State**:

```json
{
  "status": "scheduled",
  "orderNumber": "IMG-1769234785365-F3DTS686M",
  "queueToken": "I001",
  "patientId": "...",
  "serviceId": "...",
  "amount": 1500,
  "paymentStatus": "paid"
}
```

**Database**: `imaging_orders` table
**UI**: Order appears in **Imaging Queue → Imaging Tab**

---

## Phase 2: Imaging Procedure

### Step 2.1: Queue Management

**Location**: Imaging Queue → Imaging Tab

**Display**:

- Token # (I001, I002, etc.)
- Patient name, MRN
- Service requested
- Wait time
- Priority (Routine/Urgent/STAT)

**Actions Available**:

- **Start** button (for scheduled orders)
- **Cancel** button
- **Delete** button (only for scheduled orders)

### Step 2.2: Start Imaging

**Actor**: Imaging Technician / Radiographer

**Actions**:

1. Technician clicks **"Start"** button
2. Patient called into imaging room
3. Imaging procedure begins

**System State**:

```json
{
  "status": "in_progress",
  "imagingStartedAt": "2026-01-25T10:30:00Z"
}
```

**UI**:

- Order shows **"Complete"** button in Imaging tab
- Status badge changes to "In Progress"

### Step 2.3: Complete Imaging

**Actor**: Imaging Technician

**Actions**:

1. Imaging procedure completed
2. Images captured and saved
3. Technician clicks **"Complete"** button

**System State**:

```json
{
  "status": "completed",
  "imagingCompletedAt": "2026-01-25T10:45:00Z"
}
```

**UI**:

- Order **disappears** from Imaging tab
- Order **appears** in **Reporting tab**

---

## Phase 3: Report Creation

### Step 3.1: Reporting Queue

**Location**: Imaging Queue → Reporting Tab

**Display**:

- All orders with status = "completed"
- Orders awaiting report upload
- Shows same patient/service details

**Actions Available**:

- **Upload** button (for completed orders)

### Step 3.2: Upload Report

**Actor**: Radiologist / Reporting Doctor

**Actions**:

1. Radiologist clicks **"Upload"** button
2. Upload Report Modal opens showing:
   - Order number
   - Patient name
   - Service details
3. Radiologist enters:
   - **Findings**: Detailed observations from images
   - **Impression**: Clinical interpretation and diagnosis
   - **Images**: Optional image attachments
4. Clicks **"Upload Report"**

**System State**:

```json
{
  "status": "draft",
  "findings": "Clear lung fields. No acute cardiopulmonary abnormality...",
  "impression": "Normal chest X-ray",
  "imageUrls": ["https://..."],
  "reportedAt": "2026-01-25T11:00:00Z",
  "reportStartedAt": "2026-01-25T10:50:00Z"
}
```

**UI**:

- Success toast: "Report submitted for verification"
- Order **disappears** from Reporting tab
- Order **appears** in **Results → Imaging Results tab**

**Key Point**: Report is in "draft" status, requiring verification before release.

---

## Phase 4: Report Verification

### Step 4.1: Verification Queue

**Location**: Results → Imaging Results Tab

**Display**:

- All orders with status = "draft" or "verified"
- Patient name, MRN, Order #
- Services performed
- Priority
- Submitted by (radiologist)
- Status badge (Pending/Verified)

**Actions Available**:

- **Review & Sign** button (for draft reports)
- **Release** button (for verified reports)

### Step 4.2: Review Report

**Actor**: Senior Radiologist / Pathologist / Quality Checker

**Actions**:

1. Verifier clicks **"Review & Sign"** button
2. Report Review Dialog opens showing:
   - Patient information (name, age, gender, MRN)
   - Order details (services, referring provider)
   - **Findings** (full text)
   - **Impression** (full text)
   - **Images** (if uploaded)
3. Verifier reviews for:
   - Clinical accuracy
   - Completeness
   - Grammar and formatting
   - Critical values

**Actions Available in Dialog**:

- **Verify & Sign**: Approve the report
- **Reject**: Return to radiologist for correction
- **History**: View report history
- **Print**: Print the report
- **Cancel**: Close without action

### Step 4.3: Verify Report

**Actor**: Senior Radiologist

**Actions**:

1. After review, clicks **"Verify & Sign"**
2. System records verification

**System State**:

```json
{
  "status": "verified",
  "radiologistId": "user-id-of-verifier",
  "updatedAt": "2026-01-25T11:15:00Z"
}
```

**UI**:

- Success toast: "Report verified and signed successfully"
- Dialog closes
- Order status changes to "Verified" with green badge
- **"Release"** button appears

### Step 4.4: Reject Report (Alternative Path)

**Actor**: Senior Radiologist

**Actions**:

1. If report has issues, clicks **"Reject"**
2. Rejection dialog opens
3. Enters rejection reason:
   - "Incomplete findings - please add more detail"
   - "Image quality issues"
   - "Clinical correlation needed"
4. Clicks **"Reject Report"**

**System State**:

```json
{
  "status": "draft", // Stays in draft for re-submission
  "history": [
    {
      "status": "rejected",
      "previousStatus": "draft",
      "changedBy": "user-id",
      "reason": "Incomplete findings - please add more detail",
      "createdAt": "2026-01-25T11:15:00Z"
    }
  ]
}
```

**UI**:

- Success toast: "Report returned to technician"
- Order stays in verification queue with "Pending" status
- Radiologist can re-upload corrected report

**Workflow Loop**: Report goes back to radiologist → corrected → re-submitted → verified

---

## Phase 5: Report Release

### Step 5.1: Release Report

**Location**: Results → Imaging Results Tab

**Actor**: Lab Staff / Admin

**Actions**:

1. Staff finds verified report (green "Completed" badge)
2. Clicks **"Release"** button
3. System releases report to patient

**System State**:

```json
{
  "status": "released",
  "updatedAt": "2026-01-25T11:30:00Z"
}
```

**UI**:

- Success toast: "Report released successfully"
- Order **disappears** from verification queue
- Report available to patient via:
  - Patient portal
  - WhatsApp
  - Email
  - SMS notification

---

## Complete Status Flow Summary

| Status          | Location                      | Actor              | Actions Available     |
| --------------- | ----------------------------- | ------------------ | --------------------- |
| **scheduled**   | Imaging Queue → Imaging Tab   | Technician         | Start, Cancel, Delete |
| **in_progress** | Imaging Queue → Imaging Tab   | Technician         | Complete, Cancel      |
| **completed**   | Imaging Queue → Reporting Tab | Radiologist        | Upload Report         |
| **draft**       | Results → Imaging Results Tab | Senior Radiologist | Review & Sign, Reject |
| **verified**    | Results → Imaging Results Tab | Lab Staff          | Release               |
| **released**    | (Removed from queues)         | Patient            | View in portal        |

---

## Key Timestamps Tracked

```typescript
{
  // Order lifecycle
  "createdAt": "2026-01-25T10:00:00Z",        // Order created
  "checkedInAt": "2026-01-25T10:05:00Z",      // Patient checked in
  "queueJoinedAt": "2026-01-25T10:10:00Z",    // Added to queue

  // Imaging workflow
  "imagingStartedAt": "2026-01-25T10:30:00Z", // Imaging started
  "imagingCompletedAt": "2026-01-25T10:45:00Z", // Imaging completed

  // Reporting workflow
  "reportStartedAt": "2026-01-25T10:50:00Z",  // Report entry started
  "reportedAt": "2026-01-25T11:00:00Z",       // Report submitted

  // Verification workflow (future enhancement)
  "verifiedAt": "2026-01-25T11:15:00Z",       // Report verified
  "releasedAt": "2026-01-25T11:30:00Z",       // Report released

  "updatedAt": "2026-01-25T11:30:00Z"         // Last update
}
```

---

## UI Navigation Map

```
Diagnostic Center Dashboard
│
├── Imaging Queue
│   ├── Imaging Tab
│   │   ├── scheduled orders (Start button)
│   │   └── in_progress orders (Complete button)
│   │
│   └── Reporting Tab
│       └── completed orders (Upload button)
│
└── Results
    ├── Lab Results Tab
    │   └── (Lab verification queue)
    │
    └── Imaging Results Tab
        ├── draft orders (Review & Sign button)
        └── verified orders (Release button)
```

---

## User Roles & Permissions

| Role                   | Phase 1         | Phase 2           | Phase 3          | Phase 4          | Phase 5    |
| ---------------------- | --------------- | ----------------- | ---------------- | ---------------- | ---------- |
| **Front Desk**         | ✅ Create Order | ❌                | ❌               | ❌               | ❌         |
| **Technician**         | ❌              | ✅ Start/Complete | ❌               | ❌               | ❌         |
| **Radiologist**        | ❌              | ❌                | ✅ Upload Report | ❌               | ❌         |
| **Senior Radiologist** | ❌              | ❌                | ❌               | ✅ Verify/Reject | ❌         |
| **Lab Staff/Admin**    | ❌              | ❌                | ❌               | ❌               | ✅ Release |

---

## Error Handling & Edge Cases

### Case 1: Patient No-Show

- Order remains in "scheduled" status
- Staff can **Cancel** or **Delete** the order
- Cancel: Soft delete, refunds payment
- Delete: Hard delete, removes all records

### Case 2: Imaging Equipment Failure

- Order in "in_progress" status
- Staff can **Cancel** the order
- Patient rescheduled for another time

### Case 3: Report Rejection Loop

- Report rejected multiple times
- History tracks all rejection reasons
- Radiologist can view history before re-submitting

### Case 4: Critical Findings

- Radiologist marks findings as critical
- System flags report for urgent verification
- Priority badge shows "URGENT" or "STAT"
- Notifications sent to relevant staff

---

## Database Schema Reference

### imaging_orders Table

```sql
CREATE TABLE imaging_orders (
  id VARCHAR PRIMARY KEY,
  tenantId VARCHAR NOT NULL,
  orderNumber VARCHAR UNIQUE,
  queueToken VARCHAR,
  queueDate DATE,

  -- Patient & Service
  patientId VARCHAR NOT NULL,
  serviceId VARCHAR NOT NULL,
  serviceName VARCHAR,
  category VARCHAR,

  -- Clinical
  clinicalIndication TEXT,
  referringProviderId VARCHAR,

  -- Status & Priority
  status VARCHAR, -- scheduled, in_progress, completed, draft, verified, released, cancelled
  priority VARCHAR DEFAULT 'routine', -- routine, urgent, stat

  -- Report Content
  findings TEXT,
  impression TEXT,
  radiologistId VARCHAR,
  imageUrls JSON,

  -- Billing
  amount DECIMAL,
  paymentStatus VARCHAR,

  -- Timestamps
  createdAt TIMESTAMP,
  checkedInAt TIMESTAMP,
  queueJoinedAt TIMESTAMP,
  imagingStartedAt TIMESTAMP,
  imagingCompletedAt TIMESTAMP,
  reportStartedAt TIMESTAMP,
  reportedAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

### imaging_order_history Table

```sql
CREATE TABLE imaging_order_history (
  id VARCHAR PRIMARY KEY,
  orderId VARCHAR NOT NULL,

  status VARCHAR, -- rejected, verified, etc.
  previousStatus VARCHAR,

  changedBy VARCHAR,
  reason TEXT,

  createdAt TIMESTAMP,

  FOREIGN KEY (orderId) REFERENCES imaging_orders(id)
);
```

---

## API Endpoints Reference

### Order Management

- `POST /api/imaging-orders` - Create new order
- `GET /api/imaging-orders?status=scheduled,in_progress` - Get imaging queue
- `GET /api/imaging-orders?status=completed` - Get reporting queue
- `PATCH /api/imaging-orders/[id]` - Update order (start, complete, upload)
- `POST /api/imaging-orders/[id]/cancel` - Cancel order
- `DELETE /api/imaging-orders/[id]/cancel` - Delete order

### Verification Workflow

- `GET /api/imaging-orders/verification-queue` - Get draft reports
- `GET /api/imaging-orders/[id]` - Get single order details
- `POST /api/imaging-orders/[id]/verify` - Verify or reject report
- `POST /api/imaging-orders/[id]/release` - Release verified report
- `GET /api/imaging-orders/[id]/history` - Get order history

---

## Service Layer Methods

### ImagingOrderService

```typescript
// Order Management
createOrder(tenantId, data);
getImagingOrders(tenantId, options);
getImagingOrderById(tenantId, orderId);
updateImagingOrder(tenantId, orderId, data);

// Workflow Methods
markImagingStarted(tenantId, orderId, userId);
markImagingCompleted(tenantId, orderId, userId);
markReportStarted(tenantId, orderId, userId);

// Verification Methods
getVerificationQueue(tenantId);
verifyReport(tenantId, orderId, verifiedBy);
rejectReport(tenantId, orderId, reason, rejectedBy);
releaseReport(tenantId, orderId, deliveryMode);

// Order Actions
cancelImagingOrder(tenantId, orderId);
deleteImagingOrder(tenantId, orderId);
```

---

## Testing Checklist

### ✅ Phase 1: Order Creation

- [ ] Create order with patient details
- [ ] Verify order appears in Imaging tab
- [ ] Check queue token generation (I001, I002, etc.)

### ✅ Phase 2: Imaging Procedure

- [ ] Click "Start" - status changes to in_progress
- [ ] Click "Complete" - status changes to completed
- [ ] Order moves from Imaging tab to Reporting tab

### ✅ Phase 3: Report Upload

- [ ] Click "Upload" in Reporting tab
- [ ] Enter findings and impression
- [ ] Upload images (optional)
- [ ] Click "Upload Report"
- [ ] Verify success toast
- [ ] Order disappears from Reporting tab
- [ ] Order appears in Results → Imaging Results tab

### ✅ Phase 4: Verification

- [ ] Click "Review & Sign" in Results tab
- [ ] Review report content
- [ ] Click "Verify & Sign" - status changes to verified
- [ ] Test "Reject" flow with reason
- [ ] Verify history tracking

### ✅ Phase 5: Release

- [ ] Click "Release" on verified report
- [ ] Verify success toast
- [ ] Order disappears from Results tab
- [ ] Report available to patient

---

## Future Enhancements

### 1. DICOM Integration

- Store images in DICOM format
- DICOM viewer integration
- PACS system integration

### 2. Digital Signature

- Electronic signature for verified reports
- Signature verification
- Audit trail

### 3. Patient Notifications

- WhatsApp notification on report release
- SMS notification
- Email with PDF attachment
- Push notification in patient app

### 4. Analytics & Reporting

- TAT (Turnaround Time) tracking
- Radiologist productivity metrics
- Queue wait time analysis
- Report quality metrics

### 5. Voice Dictation

- Voice-to-text for findings
- Voice-to-text for impression
- Integration with speech recognition

---

## Conclusion

This workflow ensures:

- ✅ **Quality Control**: Two-step verification (upload → verify)
- ✅ **Audit Trail**: Complete history of all status changes
- ✅ **Accountability**: Tracks who performed each action
- ✅ **Efficiency**: Clear queue management and status tracking
- ✅ **Patient Safety**: Verification step prevents errors
- ✅ **Compliance**: Maintains records for regulatory requirements

The system provides a complete end-to-end workflow from order creation to final report delivery, with proper checks and balances at each stage.
