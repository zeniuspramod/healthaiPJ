# Imaging Workflow - Visual Guide

**Date**: January 25, 2026

This document provides visual representations of the imaging workflow to help understand the complete process.

---

## 🎯 Complete Workflow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         IMAGING ORDER LIFECYCLE                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────┐
│   PATIENT    │
│  ARRIVES     │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PHASE 1: ORDER CREATION                                                  │
├──────────────────────────────────────────────────────────────────────────┤
│  Action: Front desk creates imaging order                                │
│  Status: scheduled                                                        │
│  Location: Imaging Tab                                                    │
│  Fields Set:                                                              │
│    - orderNumber (IMG-{timestamp}-{random})                              │
│    - queueToken (I001, I002, etc.)                                       │
│    - patientId, serviceId, items[]                                       │
│    - status = 'scheduled'                                                 │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PHASE 2: IMAGING PROCEDURE                                               │
├──────────────────────────────────────────────────────────────────────────┤
│  Step 2a: Technician starts imaging                                      │
│    Action: Click "Start" button                                          │
│    Status: scheduled → in_progress                                        │
│    Location: Imaging Tab                                                  │
│    Fields Set:                                                            │
│      - imagingStartedAt = now()                                          │
│      - status = 'in_progress'                                             │
│                                                                           │
│  Step 2b: Technician completes imaging                                   │
│    Action: Click "Complete" button                                       │
│    Status: in_progress → completed                                        │
│    Location: Moves to Reporting Tab                                      │
│    Fields Set:                                                            │
│      - imagingCompletedAt = now()                                        │
│      - status = 'completed'                                               │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PHASE 3: REPORT CREATION                                                 │
├──────────────────────────────────────────────────────────────────────────┤
│  Action: Radiologist uploads report                                      │
│  Status: completed → draft                                                │
│  Location: Disappears from Reporting Tab → Appears in Results Tab        │
│  Fields Set:                                                              │
│    - findings = "..." (required)                                         │
│    - impression = "..." (required)                                       │
│    - imageUrls = [...] (optional)                                        │
│    - reportedAt = now()                                                   │
│    - reportStartedAt = now()                                             │
│    - status = 'draft' ⭐ KEY FIX: Not overridden to 'completed'         │
│                                                                           │
│  🔧 THE FIX:                                                             │
│    Before: status was overridden to 'completed' when reportedAt set     │
│    After: status respects explicit 'draft' value from upload modal      │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PHASE 4: REPORT VERIFICATION                                             │
├──────────────────────────────────────────────────────────────────────────┤
│  Step 4a: Pathologist reviews report                                     │
│    Action: Click "Review & Sign" in Results → Imaging Results tab       │
│    Status: draft (unchanged)                                             │
│    Location: Results Tab                                                  │
│    UI: Shows full report with findings, impression, images               │
│                                                                           │
│  Step 4b: Pathologist verifies OR rejects                               │
│                                                                           │
│    Option A: VERIFY                                                      │
│      Action: Click "Verify & Sign"                                       │
│      Status: draft → verified                                            │
│      Location: Results Tab (shows "Completed" badge)                     │
│      Fields Set:                                                          │
│        - radiologistId = verifier user ID                                │
│        - status = 'verified'                                              │
│                                                                           │
│    Option B: REJECT                                                      │
│      Action: Click "Reject" and provide reason                           │
│      Status: draft (unchanged)                                           │
│      Location: Results Tab (stays in queue)                              │
│      Fields Set:                                                          │
│        - Creates history record with rejection reason                    │
│        - Notifies original submitter                                     │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PHASE 5: REPORT RELEASE                                                  │
├──────────────────────────────────────────────────────────────────────────┤
│  Action: Verifier releases report to patient                             │
│  Status: verified → released                                             │
│  Location: Results Tab (shows "Released" badge)                          │
│  Fields Set:                                                              │
│    - status = 'released'                                                  │
│    - deliveryMode = 'portal' (default)                                   │
│                                                                           │
│  Side Effects:                                                            │
│    - Report becomes available in patient portal                          │
│    - Patient notification sent (future enhancement)                      │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   PATIENT    │
│ VIEWS REPORT │
└──────────────┘
```

---

## 📊 Status Transition Matrix

| From Status | To Status   | Trigger               | Location Change                |
| ----------- | ----------- | --------------------- | ------------------------------ |
| scheduled   | in_progress | Click "Start"         | Imaging Tab → Imaging Tab      |
| in_progress | completed   | Click "Complete"      | Imaging Tab → Reporting Tab    |
| completed   | draft       | Upload Report         | Reporting Tab → Results Tab ⭐ |
| draft       | verified    | Click "Verify & Sign" | Results Tab → Results Tab      |
| draft       | draft       | Click "Reject"        | Results Tab → Results Tab      |
| verified    | released    | Click "Release"       | Results Tab → Results Tab      |

⭐ = **Key fix location** - Order now correctly disappears from Reporting Tab

---

## 🎨 UI Tab Visibility

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           IMAGING QUEUE PAGE                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────┐  ┌──────────────┐                                    │
│  │ IMAGING TAB  │  │ REPORTING TAB│                                    │
│  └──────────────┘  └──────────────┘                                    │
│                                                                          │
│  Shows:             Shows:                                              │
│  • scheduled        • completed                                         │
│  • in_progress                                                          │
│                                                                          │
│  Actions:           Actions:                                            │
│  • Start            • Upload Report                                     │
│  • Complete                                                             │
│  • Cancel                                                               │
│  • Delete                                                               │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                            RESULTS PAGE                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────┐  ┌──────────────────┐                                │
│  │ LAB RESULTS  │  │ IMAGING RESULTS  │                                │
│  └──────────────┘  └──────────────────┘                                │
│                                                                          │
│                     Shows:                                              │
│                     • draft (pending verification)                      │
│                     • verified (ready to release)                       │
│                     • released (sent to patient)                        │
│                                                                          │
│                     Actions:                                            │
│                     • Review & Sign (for draft)                         │
│                     • Release (for verified)                            │
│                     • Reject (for draft)                                │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         UPLOAD REPORT FLOW                               │
└─────────────────────────────────────────────────────────────────────────┘

USER ACTION:
  Radiologist clicks "Upload" button in Reporting Tab
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ UPLOAD MODAL (upload-report-modal.tsx)                                   │
├──────────────────────────────────────────────────────────────────────────┤
│  User fills in:                                                           │
│    • Findings (required)                                                  │
│    • Impression (required)                                                │
│    • Images (optional)                                                    │
│                                                                           │
│  On Submit:                                                               │
│    PATCH /api/imaging-orders/[id]                                        │
│    Body: {                                                                │
│      status: 'draft',        ⭐ Explicitly set to 'draft'               │
│      findings: "...",                                                     │
│      impression: "...",                                                   │
│      imageUrls: [...],                                                    │
│      reportedAt: "2026-01-25T..."                                        │
│    }                                                                      │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ API ROUTE (api/imaging-orders/[id]/route.ts)                            │
├──────────────────────────────────────────────────────────────────────────┤
│  Receives request body                                                    │
│  Calls: ImagingOrderService.updateImagingOrder(tenantId, orderId, body) │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ SERVICE LAYER (imaging-order-service.ts)                                │
├──────────────────────────────────────────────────────────────────────────┤
│  updateImagingOrder() method:                                            │
│                                                                           │
│  1. Build updateData object                                              │
│     if (data.status) {                                                   │
│       updateData.status = data.status  // ✅ Sets to 'draft'            │
│     }                                                                     │
│                                                                           │
│  2. Handle reportedAt                                                    │
│     if (data.reportedAt) {                                               │
│       updateData.reportedAt = data.reportedAt                            │
│       if (!data.status) {  ⭐ KEY FIX: Only if status not provided      │
│         updateData.status = 'completed'                                  │
│       }                                                                   │
│     }                                                                     │
│                                                                           │
│  3. Update database                                                      │
│     prisma.imagingOrder.update({                                         │
│       where: { id, tenantId },                                           │
│       data: updateData  // status = 'draft' ✅                           │
│     })                                                                    │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ DATABASE (imaging_orders table)                                          │
├──────────────────────────────────────────────────────────────────────────┤
│  Record updated:                                                          │
│    status = 'draft'           ✅ Correct!                                │
│    findings = "..."                                                       │
│    impression = "..."                                                     │
│    reportedAt = timestamp                                                │
│    reportStartedAt = timestamp                                           │
│    updatedAt = timestamp                                                 │
└──────────────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ UI UPDATE                                                                 │
├──────────────────────────────────────────────────────────────────────────┤
│  1. Toast notification: "Report submitted for verification"              │
│  2. Modal closes                                                          │
│  3. Queue refreshes via Socket.IO or polling                             │
│  4. Reporting Tab: Filters for status='completed' → Order NOT shown ✅   │
│  5. Results Tab: Filters for status='draft' → Order IS shown ✅          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 🐛 The Bug and The Fix

### Before (Buggy Behavior)

```typescript
// In updateImagingOrder() method - BEFORE FIX
if (data.status) {
  updateData.status = data.status; // Sets to 'draft'
}

if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  updateData.status = "completed"; // ❌ ALWAYS overrides to 'completed'
  updateData.imagingCompletedAt = new Date();
}

// Result: status = 'completed' (WRONG!)
// Order stays in Reporting Tab (BUG!)
```

### After (Fixed Behavior)

```typescript
// In updateImagingOrder() method - AFTER FIX
if (data.status) {
  updateData.status = data.status; // Sets to 'draft'
}

if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  // ✅ Only set to 'completed' if no explicit status provided
  if (!data.status) {
    updateData.status = "completed";
    updateData.imagingCompletedAt = new Date();
  }
}

// Result: status = 'draft' (CORRECT!)
// Order moves to Results Tab (FIXED!)
```

---

## 📝 Code Locations

### The Fix Location

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`  
**Method**: `updateImagingOrder()`  
**Lines**: 565-575

```typescript
// Set timestamps for report workflow
if (data.reportedAt) {
  updateData.reportedAt = data.reportedAt;
  // Don't override status if explicitly provided (e.g., 'draft' for verification workflow)
  if (!data.status) {
    // ⭐ THIS IS THE FIX
    updateData.status = "completed";
    updateData.imagingCompletedAt = new Date();
  }
}
```

### Upload Modal

**File**: `apps/diagnostic-center/components/imaging/upload-report-modal.tsx`  
**Lines**: 73-80

```typescript
body: JSON.stringify({
  status: "draft", // ⭐ Explicitly set to 'draft'
  findings,
  impression,
  imageUrls,
  reportedAt: new Date().toISOString(),
});
```

### Reporting Tab Filter

**File**: `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`  
**Line**: 52

```typescript
const status = activeTab === "imaging" ? "scheduled,in_progress" : "completed";
```

**Lines**: 127-130

```typescript
const tabMatch =
  activeTab === "imaging"
    ? item.status === "scheduled" || item.status === "in_progress"
    : item.status === "completed"; // ⭐ Only 'completed', not 'draft'
```

---

## ✅ Verification Checklist

Use this to verify the fix is working:

### Database Check

```sql
-- After uploading a report, run this query:
SELECT "orderNumber", status, "reportedAt", findings, impression
FROM imaging_orders
WHERE "orderNumber" = 'YOUR_ORDER_NUMBER';

-- Expected result:
-- status = 'draft' (NOT 'completed')
-- reportedAt = timestamp
-- findings = "..." (not null)
-- impression = "..." (not null)
```

### API Check

```javascript
// In browser console, after upload:
// 1. Check the PATCH request payload
{
  "status": "draft",  // ✅ Should be 'draft'
  "findings": "...",
  "impression": "...",
  "reportedAt": "..."
}

// 2. Check the response
{
  "id": "...",
  "status": "draft",  // ✅ Should be 'draft'
  "findings": "...",
  "impression": "...",
  ...
}
```

### UI Check

```
1. After upload:
   ✅ Order disappears from Reporting Tab
   ✅ Order appears in Results → Imaging Results Tab
   ✅ Toast shows "Report submitted for verification"

2. In Results Tab:
   ✅ Order shows with "Pending" badge
   ✅ "Review & Sign" button is visible
   ✅ Can click to open review dialog
```

---

## 🎉 Success!

If all checks pass, the fix is working correctly! The imaging workflow is now complete and functional.

---

**Last Updated**: January 25, 2026  
**Status**: ✅ Implementation Complete
