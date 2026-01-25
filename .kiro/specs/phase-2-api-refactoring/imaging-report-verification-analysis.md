# Imaging Report Upload & Verification Analysis

## Current Implementation Analysis

### Upload Imaging Report Modal

**File**: `apps/diagnostic-center/components/imaging/upload-report-modal.tsx`

#### Current Workflow

1. User clicks "Upload" button in Reporting tab of Imaging Work Queue
2. Modal opens with fields:
   - **Findings** (required) - Detailed findings from imaging study
   - **Impression** (required) - Clinical impression and diagnosis
   - **Images** (optional) - Upload multiple image files
3. User fills in findings and impression
4. User optionally uploads images
5. User clicks "Upload Report" button
6. System:
   - Uploads images to `/api/imaging-orders/upload-images` (if any)
   - Updates order via PATCH `/api/imaging-orders/[id]` with:
     - `status: 'completed'`
     - `findings`
     - `impression`
     - `imageUrls`
     - `reportedAt: new Date()`
7. Order status changes to "completed"
8. Modal closes and queue refreshes

#### Current Behavior

- ✅ Validates required fields (findings and impression)
- ✅ Handles image upload
- ✅ Updates order status to "completed"
- ✅ Sets reportedAt timestamp
- ✅ Shows success/error toasts
- ✅ Refreshes queue after upload

---

## Comparison with Lab Results Workflow

### Lab Results Entry & Verification

**File**: `apps/diagnostic-center/components/technician/enhanced-result-entry-modal.tsx`

#### Lab Results Workflow

1. Technician enters lab results
2. Results are submitted with status: **"draft"**
3. System shows: "Results submitted for verification"
4. Results appear in **Verification Queue** (`/api/results/verification-queue`)
5. Pathologist/Doctor reviews results in Verification Queue
6. Doctor can:
   - **Verify** results (status: "verified")
   - **Reject** results (back to draft)
7. After verification, results can be **released** to patient (status: "released")

#### Lab Result Status Flow

```
draft → verified → released
  ↑        ↓
  └─ reject ─┘
```

#### Lab Result Model Fields

```prisma
model LabResult {
  status String // "draft", "verified", "released"

  // Entry tracking
  enteredBy String

  // Verification
  verifiedBy String?
  verifiedAt DateTime?

  // Delivery
  deliveryMode String?
  deliveredAt  DateTime?
}
```

---

## Imaging Order Model Analysis

### Current ImagingOrder Fields

```prisma
model ImagingOrder {
  // Results
  findings      String?   @db.Text
  impression    String?   @db.Text
  radiologistId String?
  reportedAt    DateTime?

  // Processing
  status   String // "scheduled", "in_progress", "completed", "cancelled"

  // NO verification fields:
  // ❌ No verifiedBy field
  // ❌ No verifiedAt field
  // ❌ No status for "draft" or "verified"
  // ❌ No deliveredAt field
}
```

### Missing Fields for Verification Workflow

1. **No separate verification status** - status goes directly to "completed"
2. **No verifiedBy field** - No tracking of who verified the report
3. **No verifiedAt timestamp** - No tracking of when verification occurred
4. **No enteredBy field** - No tracking of who entered the report
5. **No deliveryMode field** - No tracking of how report was delivered
6. **No deliveredAt field** - No tracking of when report was delivered

---

## Gap Analysis

### Current Issues

#### 1. No Verification Step

- **Problem**: Imaging reports go directly to "completed" status without verification
- **Risk**: Unverified reports could be released to patients
- **Comparison**: Lab results require pathologist verification before release

#### 2. No Quality Control

- **Problem**: No doctor/radiologist review before report is finalized
- **Risk**: Errors in findings or impression could go unnoticed
- **Comparison**: Lab results have a verification queue for quality control

#### 3. No Audit Trail for Verification

- **Problem**: No tracking of who verified the report or when
- **Risk**: Compliance and accountability issues
- **Comparison**: Lab results track enteredBy, verifiedBy, verifiedAt

#### 4. No Rejection Mechanism

- **Problem**: If report has errors, no way to send back for correction
- **Risk**: Reports with errors remain in system
- **Comparison**: Lab results can be rejected and sent back to technician

#### 5. No Delivery Tracking

- **Problem**: No tracking of when/how report was delivered to patient
- **Risk**: Cannot verify if patient received report
- **Comparison**: Lab results track deliveryMode and deliveredAt

---

## Recommended Solution

### Option 1: Add Verification Workflow (Recommended)

#### Schema Changes Required

```prisma
model ImagingOrder {
  // ... existing fields ...

  // Results - Update status values
  status String // "scheduled", "in_progress", "completed", "draft", "verified", "released", "cancelled"

  // Entry tracking
  enteredBy String? // User who entered the report

  // Verification
  verifiedBy String? // Doctor/Radiologist who verified
  verifiedAt DateTime?

  // Delivery
  deliveryMode String? // "whatsapp", "sms", "email", "portal"
  deliveredAt  DateTime?
}
```

#### Updated Workflow

1. **Report Entry** (Radiologist/Technician)
   - Upload findings, impression, images
   - Status: "draft"
   - Set enteredBy field
   - Set reportedAt timestamp

2. **Verification Queue**
   - Create `/api/imaging-orders/verification-queue` endpoint
   - Show all orders with status "draft"
   - Senior radiologist/doctor reviews

3. **Verification Actions**
   - **Verify**: Status → "verified", set verifiedBy and verifiedAt
   - **Reject**: Keep status "draft", add rejection reason

4. **Release to Patient**
   - After verification, report can be released
   - Status → "released"
   - Set deliveryMode and deliveredAt

#### Status Flow

```
scheduled → in_progress → draft → verified → released
                            ↑         ↓
                            └─ reject ─┘
```

### Option 2: Simplified Verification (Minimal Changes)

If full workflow is too complex, add minimal verification:

#### Schema Changes

```prisma
model ImagingOrder {
  // Add only verification fields
  verifiedBy String?
  verifiedAt DateTime?

  // Keep existing status values
  status String // "scheduled", "in_progress", "completed", "cancelled"
}
```

#### Updated Workflow

1. Upload report → status: "completed" (as current)
2. Add "Verify" button in UI for senior radiologist
3. Clicking "Verify" sets verifiedBy and verifiedAt
4. Reports can only be released to patients if verifiedAt is set

---

## Implementation Recommendations

### Immediate Actions

#### 1. Update Upload Report Modal

**Current behavior**: Sets status to "completed"
**Recommended**: Set status to "draft"

```typescript
// In upload-report-modal.tsx
body: JSON.stringify({
  status: "draft", // Changed from 'completed'
  findings,
  impression,
  imageUrls,
  reportedAt: new Date().toISOString(),
  enteredBy: user.id, // Add user tracking
});
```

#### 2. Create Verification Queue Component

Similar to lab results verification queue:

- `/app/dashboard/imaging-verification/page.tsx`
- Component: `imaging-verification-queue.tsx`
- Shows all imaging orders with status "draft"

#### 3. Create Verification API Endpoint

```typescript
// /api/imaging-orders/verification-queue/route.ts
GET - Fetch orders with status "draft"
```

#### 4. Add Verification Actions

```typescript
// /api/imaging-orders/[id]/verify/route.ts
POST - Verify report (status: draft → verified)
POST - Reject report (keep status: draft, add reason)
```

#### 5. Update ImagingOrderService

Add methods:

- `getVerificationQueue(tenantId)` - Get draft reports
- `verifyReport(tenantId, orderId, verifiedBy)` - Verify report
- `rejectReport(tenantId, orderId, reason)` - Reject report

#### 6. Update UI Components

- Add "Verification" tab to Imaging Work Queue
- Show draft reports awaiting verification
- Add "Verify" and "Reject" buttons
- Add verification status badges

---

## Database Migration Required

### Migration Steps

1. **Add new fields to ImagingOrder table**:

```sql
ALTER TABLE imaging_orders
ADD COLUMN entered_by VARCHAR(255),
ADD COLUMN verified_by VARCHAR(255),
ADD COLUMN verified_at TIMESTAMP,
ADD COLUMN delivery_mode VARCHAR(50),
ADD COLUMN delivered_at TIMESTAMP;
```

2. **Update existing completed orders**:

```sql
-- Set existing completed orders to "verified" status
UPDATE imaging_orders
SET status = 'verified',
    verified_at = reported_at
WHERE status = 'completed'
  AND reported_at IS NOT NULL;
```

3. **Update Prisma schema** and regenerate client

---

## Benefits of Adding Verification

### Quality Control

- ✅ Senior radiologist reviews all reports before release
- ✅ Catches errors in findings or impression
- ✅ Ensures diagnostic accuracy

### Compliance

- ✅ Audit trail of who entered and verified reports
- ✅ Timestamps for all workflow stages
- ✅ Meets regulatory requirements

### Patient Safety

- ✅ Prevents unverified reports from reaching patients
- ✅ Reduces risk of misdiagnosis
- ✅ Improves quality of care

### Workflow Consistency

- ✅ Matches lab results verification workflow
- ✅ Familiar process for staff
- ✅ Consistent user experience

---

## Comparison Table

| Feature               | Lab Results                  | Imaging Reports (Current) | Imaging Reports (Recommended) |
| --------------------- | ---------------------------- | ------------------------- | ----------------------------- |
| Entry Status          | draft                        | completed                 | draft                         |
| Verification Required | ✅ Yes                       | ❌ No                     | ✅ Yes                        |
| Verification Queue    | ✅ Yes                       | ❌ No                     | ✅ Yes                        |
| Reject Mechanism      | ✅ Yes                       | ❌ No                     | ✅ Yes                        |
| Entry Tracking        | ✅ enteredBy                 | ❌ No                     | ✅ enteredBy                  |
| Verification Tracking | ✅ verifiedBy, verifiedAt    | ❌ No                     | ✅ verifiedBy, verifiedAt     |
| Delivery Tracking     | ✅ deliveryMode, deliveredAt | ❌ No                     | ✅ deliveryMode, deliveredAt  |
| Status Flow           | draft → verified → released  | scheduled → completed     | draft → verified → released   |

---

## Conclusion

### Current State

The imaging report upload workflow is **incomplete** compared to lab results:

- ❌ No verification step
- ❌ No quality control
- ❌ No audit trail
- ❌ Reports go directly to "completed" without review

### Recommendation

**Implement full verification workflow** to match lab results:

1. Add verification fields to schema
2. Change upload to set status "draft"
3. Create verification queue
4. Add verify/reject actions
5. Track entry and verification

### Priority

**HIGH** - This is a quality control and patient safety issue. Imaging reports should not be released without verification, just like lab results.

### Next Steps

1. Get approval for schema changes
2. Create database migration
3. Update ImagingOrderService with verification methods
4. Create verification queue UI
5. Update upload modal to set "draft" status
6. Add verify/reject API endpoints
7. Test complete workflow
