# Imaging Verification Workflow - Implementation Plan

## Overview

Complete implementation of imaging report verification workflow to match lab results verification process.

## Status: IN PROGRESS

### Completed ✅

1. Updated Results page with Lab/Imaging tabs
2. Updated Upload Report Modal to set status to "draft"
3. Added verification methods to ImagingOrderService:
   - `getVerificationQueue()` - Get draft reports
   - `verifyReport()` - Verify a report
   - `rejectReport()` - Reject a report with reason
   - `releaseReport()` - Release verified report to patient

### Remaining Tasks

#### 1. Create API Endpoints

- [ ] `/api/imaging-orders/verification-queue/route.ts` - GET verification queue
- [ ] `/api/imaging-orders/[id]/verify/route.ts` - POST verify, POST reject
- [ ] `/api/imaging-orders/[id]/release/route.ts` - POST release

#### 2. Create UI Components

- [ ] `imaging-verification-queue-table.tsx` - Main queue table
- [ ] `imaging-report-review-dialog.tsx` - Review and verify/reject dialog

#### 3. Database Schema Updates (CRITICAL)

**Note**: Current schema does NOT have verification fields. Need to add:

```prisma
model ImagingOrder {
  // Add these fields:
  status String // Update to support: "scheduled", "in_progress", "draft", "verified", "released", "cancelled"
  // radiologistId already exists - will use for verifier
  // reportedAt already exists - will use for submission time
}
```

**Current workaround**: Using existing fields:

- `status` - will use "draft", "verified", "released" (need to update allowed values)
- `radiologistId` - will store verifier user ID
- `reportedAt` - already tracks when report was submitted

**Future enhancement**: Add dedicated verification fields:

- `enteredBy` - who entered the report
- `verifiedAt` - when verified
- `deliveryMode` - how delivered
- `deliveredAt` - when delivered

## Implementation Details

### Service Layer Methods

#### `getVerificationQueue(tenantId)`

- Returns orders with status "draft"
- Includes patient, referring provider, items
- Orders by priority (urgent first), then reportedAt (oldest first)

#### `verifyReport(tenantId, orderId, verifiedBy)`

- Changes status: "draft" → "verified"
- Sets radiologistId to verifier user ID
- Validates order has findings and impression

#### `rejectReport(tenantId, orderId, reason, rejectedBy)`

- Keeps status as "draft" for re-submission
- Creates ImagingOrderHistory record with rejection reason
- Allows technician to correct and resubmit

#### `releaseReport(tenantId, orderId, deliveryMode)`

- Changes status: "verified" → "released"
- Only allows release of verified reports
- Future: Trigger patient notification

### API Endpoints Structure

#### GET /api/imaging-orders/verification-queue

```typescript
// Returns array of draft imaging orders
Response: ImagingOrder[]
```

#### POST /api/imaging-orders/[id]/verify

```typescript
// Body: { action: 'verify' | 'reject', reason?: string }
// verify: Changes status to "verified"
// reject: Creates history record, keeps as "draft"
Response: { success: true, order: ImagingOrder }
```

#### POST /api/imaging-orders/[id]/release

```typescript
// Body: { deliveryMode?: string }
// Changes status to "released"
Response: { success: true, order: ImagingOrder }
```

### UI Components Structure

#### ImagingVerificationQueueTable

- Displays draft imaging reports
- Shows: Patient, MRN, Order#, Services, Priority, Submitted By
- Actions: "Review & Sign" button for draft reports
- Actions: "Release" button for verified reports
- Auto-refreshes every 30 seconds

#### ImagingReportReviewDialog

- Displays full report: Findings, Impression, Images
- Shows patient and order information
- Actions:
  - "Verify & Sign" - Verifies the report
  - "Reject" - Opens rejection reason dialog
  - "Cancel" - Closes without action

### Status Flow

```
Upload Report → draft → verified → released
                  ↑         ↓
                  └─ reject ─┘
```

### Comparison with Lab Results

| Feature            | Lab Results                 | Imaging Results (Implemented)  |
| ------------------ | --------------------------- | ------------------------------ |
| Entry Status       | draft                       | draft ✅                       |
| Verification Queue | ✅                          | ✅                             |
| Verify Action      | ✅                          | ✅                             |
| Reject Action      | ✅                          | ✅                             |
| Release Action     | ✅                          | ✅                             |
| History Tracking   | ✅                          | ✅                             |
| Status Flow        | draft → verified → released | draft → verified → released ✅ |

## Files to Create

### API Routes

1. `apps/diagnostic-center/app/api/imaging-orders/verification-queue/route.ts`
2. `apps/diagnostic-center/app/api/imaging-orders/[id]/verify/route.ts`
3. `apps/diagnostic-center/app/api/imaging-orders/[id]/release/route.ts`

### Components

1. `apps/diagnostic-center/components/results/imaging-verification-queue-table.tsx`
2. `apps/diagnostic-center/components/results/imaging-report-review-dialog.tsx`

## Testing Plan

### Manual Testing Scenarios

1. **Upload Report**
   - Upload imaging report with findings and impression
   - Verify status is set to "draft"
   - Verify report appears in verification queue

2. **Verify Report**
   - Open report from verification queue
   - Review findings and impression
   - Click "Verify & Sign"
   - Verify status changes to "verified"
   - Verify radiologistId is set

3. **Reject Report**
   - Open report from verification queue
   - Click "Reject"
   - Enter rejection reason
   - Verify status remains "draft"
   - Verify history record created

4. **Release Report**
   - Find verified report
   - Click "Release"
   - Verify status changes to "released"

5. **Tab Switching**
   - Switch between Lab Results and Imaging Results tabs
   - Verify each tab shows correct data
   - Verify auto-refresh works on both tabs

## Next Steps

1. Create API endpoint files (3 files)
2. Create UI component files (2 files)
3. Test complete workflow
4. Document any schema changes needed for future enhancement

## Notes

- Using existing schema fields to avoid migration
- `radiologistId` serves dual purpose: report author and verifier
- Future enhancement: Add dedicated verification fields
- All code follows template compliance
- Maintains consistency with lab results workflow
