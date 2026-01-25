# Imaging Queue Reporting Tab - Status Filter Fix

## Issue

After uploading an imaging report, the order was:

- ❌ Not clearing from the Reporting tab
- ❌ Not appearing in Results → Imaging Results verification queue

## Root Cause

The Reporting tab was only filtering for `status === 'completed'`, but when a report is uploaded, the status changes to `'draft'` (awaiting verification). This caused the order to disappear from both queues.

## Solution

Updated the Imaging Work Queue component to include both statuses in the Reporting tab:

### Changes Made

#### 1. Updated Status Fetch Logic

**File**: `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

```typescript
// Before
const status = activeTab === "imaging" ? "scheduled,in_progress" : "completed";

// After
const status =
  activeTab === "imaging" ? "scheduled,in_progress" : "completed,draft";
```

#### 2. Updated Filter Logic

```typescript
// Before
const tabMatch =
  activeTab === "imaging"
    ? item.status === "scheduled" || item.status === "in_progress"
    : item.status === "completed";

// After
const tabMatch =
  activeTab === "imaging"
    ? item.status === "scheduled" || item.status === "in_progress"
    : item.status === "completed" || item.status === "draft";
```

#### 3. Updated TypeScript Interface

```typescript
// Before
status: "scheduled" | "in_progress" | "completed" | "reported";

// After
status: "scheduled" |
  "in_progress" |
  "completed" |
  "draft" |
  "verified" |
  "released";
```

#### 4. Updated Reporting Tab Actions

Added conditional rendering to show different UI for draft reports:

```typescript
// Reporting tab actions
item.status === 'draft' ? (
    <Badge variant="default" className="gap-1 bg-blue-600">
        <CheckCircle className="h-3 w-3" /> Submitted
    </Badge>
) : (
    <Button
        size="sm"
        className="gap-2 bg-blue-600 hover:bg-blue-700"
        onClick={() => handleUploadReport(item.id)}
    >
        Upload <FileText className="h-3 w-3" />
    </Button>
)
```

## Expected Behavior After Fix

### Reporting Tab Status Flow

1. **Completed** (scan done, no report) → Shows "Upload" button
2. **Draft** (report uploaded, awaiting verification) → Shows "Submitted" badge
3. **Verified** (report verified) → Removed from Reporting tab (moves to Results)
4. **Released** (report released to patient) → Removed from Reporting tab

### Results → Imaging Results Tab

- Shows only **Draft** reports (awaiting verification)
- Shows only **Verified** reports (awaiting release)
- Does NOT show **Released** reports (already delivered)

## Testing Steps

1. **Upload Report**:
   - Go to Imaging Queue → Reporting tab
   - Find an order with status "completed"
   - Click "Upload" button
   - Enter findings and impression
   - Click "Upload Report"
   - ✅ Order should now show "Submitted" badge in Reporting tab
   - ✅ Order should appear in Results → Imaging Results tab

2. **Verify Report**:
   - Go to Results → Imaging Results tab
   - Click "Review & Sign" on the draft report
   - Click "Verify & Sign"
   - ✅ Order should show "Completed" badge in Reporting tab
   - ✅ Order should show "Release" button in Results tab

3. **Release Report**:
   - In Results → Imaging Results tab
   - Click "Release" on verified report
   - ✅ Order should disappear from both queues

## Status Lifecycle

```
Imaging Queue:
  scheduled → in_progress → completed
                              ↓
Reporting Tab:
  completed → draft (upload) → verified → released
                ↓              ↓
Results Tab:
              draft --------→ verified → released
              (verify)        (release)
```

## Files Modified

- `apps/diagnostic-center/components/imaging/imaging-work-queue.tsx`

## Related Files

- `apps/diagnostic-center/components/imaging/upload-report-modal.tsx` (sets status to "draft")
- `apps/diagnostic-center/components/results/imaging-verification-queue-table.tsx` (shows draft reports)
- `packages/services/src/diagnostic/imaging-order-service.ts` (verification methods)
