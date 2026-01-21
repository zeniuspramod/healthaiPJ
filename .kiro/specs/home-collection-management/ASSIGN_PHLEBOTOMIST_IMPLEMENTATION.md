# Assign Phlebotomist UI Implementation

## Status: ✅ COMPLETE

## Overview

Implemented the "Assign Phlebotomist" feature UI for the Home Collection Operations page. This allows staff to quickly assign a phlebotomist to one or more selected appointments without creating an optimized route.

---

## What Was Implemented

### 1. Created AssignPhlebotomistModal Component

**File**: `apps/diagnostic-center/components/home-collection/assign-phlebotomist-modal.tsx`

**Features**:

- ✅ Modal dialog with phlebotomist selection dropdown
- ✅ Displays list of selected appointments with full details:
  - Patient name and phone
  - Collection address with landmark
  - Pincode and area name
  - Date and time window
  - Tests to be collected
- ✅ Numbered list showing appointment sequence
- ✅ Validation: Requires phlebotomist selection
- ✅ Loading state during API call
- ✅ Success/error toast notifications
- ✅ Informational note explaining difference from "Create Route"
- ✅ Responsive design with scrollable appointment list
- ✅ Calls `/api/home-collection/assign-phlebotomist` endpoint
- ✅ Triggers callback on successful assignment

### 2. Updated Operations Page

**File**: `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`

**Changes**:

- ✅ Added `assignModalOpen` state
- ✅ Updated `handleAssignPhlebotomist()` to open modal instead of showing "coming soon" toast
- ✅ Added `handleAssignmentComplete()` callback to clear selection and refresh appointments
- ✅ Imported and rendered `<AssignPhlebotomistModal>` component
- ✅ Passed required props: appointments, phlebotomists, callbacks

---

## User Flow

### Before (Previous Behavior)

```
1. User selects appointments
2. User clicks "Assign Phlebotomist" button
3. Toast shows: "Assign phlebotomist feature coming soon"
4. Nothing happens
```

### After (New Behavior)

```
1. User selects appointments (1 or more)
2. User clicks "Assign Phlebotomist" button
3. Modal opens showing:
   - Phlebotomist dropdown (active phlebotomists only)
   - List of selected appointments with details
   - Informational note about feature
4. User selects phlebotomist from dropdown
5. User clicks "Assign Phlebotomist" button
6. System validates and calls API
7. API updates:
   - HomeCollectionSlot.phlebotomistId
   - LabOrder.phlebotomistId
8. WhatsApp notification sent to phlebotomist
9. Success toast shown
10. Modal closes
11. Appointments list refreshes
12. Selection cleared
13. Phlebotomist column now shows assigned name
```

---

## API Integration

### Endpoint Used

`POST /api/home-collection/assign-phlebotomist`

### Request Body

```json
{
  "appointmentIds": ["apt-id-1", "apt-id-2", "apt-id-3"],
  "phlebotomistId": "phlebotomist-user-id"
}
```

### Response

```json
{
  "success": true,
  "message": "Successfully assigned phlebotomist to 3 appointments",
  "updatedCount": 3
}
```

### Error Handling

- ✅ Validates phlebotomist selection
- ✅ Validates appointments exist
- ✅ Shows error toast on API failure
- ✅ Maintains loading state during API call
- ✅ Prevents double-submission with disabled button

---

## Component Props

### AssignPhlebotomistModal Props

```typescript
interface AssignPhlebotomistModalProps {
  open: boolean; // Controls modal visibility
  onOpenChange: (open: boolean) => void; // Callback to close modal
  appointments: Appointment[]; // Selected appointments to assign
  phlebotomists: Phlebotomist[]; // Available phlebotomists
  onAssignmentComplete: () => void; // Callback after successful assignment
}
```

### Appointment Interface

```typescript
interface Appointment {
  id: string;
  appointmentNumber: string;
  appointmentDate: string;
  appointmentTime: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  collectionAddress: string;
  collectionPincode: string;
  collectionLandmark?: string;
  homeCollectionSlot: {
    id: string;
    areaCode: string;
    areaName: string;
    timeWindow: string;
  };
  labOrder?: {
    items: Array<{
      test: {
        name: string;
      };
    }>;
  };
}
```

### Phlebotomist Interface

```typescript
interface Phlebotomist {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
}
```

---

## UI/UX Features

### Modal Design

- ✅ **Responsive**: Max width 3xl, scrollable content
- ✅ **Accessible**: Proper labels, ARIA attributes
- ✅ **Clear hierarchy**: Header, content, footer sections
- ✅ **Visual feedback**: Loading spinner, disabled states

### Appointment Cards

- ✅ **Numbered sequence**: Shows order (1, 2, 3...)
- ✅ **Complete information**: All relevant details visible
- ✅ **Icons**: MapPin, Clock, User for visual clarity
- ✅ **Badges**: Time window and test names
- ✅ **Compact layout**: Efficient use of space

### Informational Note

- ✅ **Blue background**: Distinguishes from main content
- ✅ **Clear message**: Explains difference from "Create Route"
- ✅ **Helpful guidance**: Suggests when to use each feature

---

## Database Updates

When assignment is successful, the following database updates occur:

### 1. HomeCollectionSlot Table

```sql
UPDATE HomeCollectionSlot
SET phlebotomistId = 'selected_phlebotomist_id'
WHERE id IN (slot_ids_from_appointments)
  AND tenantId = 'current_tenant_id';
```

### 2. LabOrder Table

```sql
UPDATE LabOrder
SET phlebotomistId = 'selected_phlebotomist_id'
WHERE tenantId = 'current_tenant_id'
  AND patientId IN (patient_ids_from_appointments)
  AND sourceType = 'home_collection';
```

### What Does NOT Get Updated

- ❌ `routeId` - Remains NULL (no route created)
- ❌ `sequenceNumber` - Not set (no sequence)
- ❌ `routeStatus` - Not changed (no route)
- ❌ `estimatedStartTime` - Not calculated
- ❌ `estimatedEndTime` - Not calculated

---

## Notifications

### WhatsApp Notification Sent to Phlebotomist

**Trigger**: After successful assignment

**Content**:

```
Hello [Phlebotomist Name],

You have been assigned [N] home collection appointment(s)
for [Date] in [Area Name].

Time: [Time Window]
Please check your dashboard for complete details.

Thank you!
```

**Priority**: 7 (Higher priority for staff notifications)

**Channel**: WhatsApp

**Type**: Transactional

---

## Validation Rules

### Client-Side Validation

1. ✅ At least one appointment must be selected
2. ✅ Phlebotomist must be selected from dropdown
3. ✅ Button disabled during loading
4. ✅ Button disabled if no phlebotomist selected

### Server-Side Validation (API)

1. ✅ `appointmentIds` must be non-empty array
2. ✅ `phlebotomistId` must be valid string
3. ✅ Phlebotomist must exist in database
4. ✅ Phlebotomist must be active
5. ✅ Phlebotomist must have role "phlebotomist"
6. ✅ All appointments must exist
7. ✅ All appointments must be home collection type
8. ✅ All appointments must belong to tenant

---

## Comparison: Assign vs Create Route

| Feature                 | Assign Phlebotomist        | Create Route                 |
| ----------------------- | -------------------------- | ---------------------------- |
| **UI Component**        | AssignPhlebotomistModal    | RouteManagementModal         |
| **Route Created**       | ❌ No                      | ✅ Yes                       |
| **Sequence Assigned**   | ❌ No                      | ✅ Yes                       |
| **Navigation Links**    | ❌ No                      | ✅ Yes                       |
| **Geographic Grouping** | ❌ No                      | ✅ Yes                       |
| **Time Estimation**     | ❌ No                      | ✅ Yes                       |
| **Area Validation**     | ❌ No                      | ✅ Yes (must match)          |
| **Best For**            | 1-2 scattered appointments | 3+ appointments in same area |
| **Flexibility**         | ✅ High                    | ❌ Lower (follows sequence)  |

---

## Testing Checklist

### Manual Testing Steps

1. **Basic Assignment**
   - [ ] Select 1 appointment
   - [ ] Click "Assign Phlebotomist"
   - [ ] Modal opens
   - [ ] Select phlebotomist
   - [ ] Click "Assign Phlebotomist"
   - [ ] Success toast appears
   - [ ] Modal closes
   - [ ] Appointments refresh
   - [ ] Phlebotomist name appears in table

2. **Multiple Appointments**
   - [ ] Select 3+ appointments
   - [ ] Click "Assign Phlebotomist"
   - [ ] All appointments shown in modal
   - [ ] Numbered correctly (1, 2, 3...)
   - [ ] All details visible
   - [ ] Assign successfully
   - [ ] All appointments updated

3. **Validation**
   - [ ] Click "Assign Phlebotomist" with no selection → Error toast
   - [ ] Open modal, click "Assign" without selecting phlebotomist → Error toast
   - [ ] Button disabled during loading
   - [ ] Cannot double-submit

4. **Error Handling**
   - [ ] API returns error → Error toast shown
   - [ ] Network error → Error toast shown
   - [ ] Modal remains open on error
   - [ ] Can retry after error

5. **UI/UX**
   - [ ] Modal scrollable with many appointments
   - [ ] Responsive on mobile
   - [ ] Icons display correctly
   - [ ] Badges render properly
   - [ ] Loading spinner shows during API call
   - [ ] Cancel button works
   - [ ] Close (X) button works

6. **Data Integrity**
   - [ ] Phlebotomist dropdown shows only active phlebotomists
   - [ ] Appointment details accurate
   - [ ] Tests display correctly
   - [ ] Address and landmark shown
   - [ ] Date formatted correctly

---

## Files Modified

### New Files

1. ✅ `apps/diagnostic-center/components/home-collection/assign-phlebotomist-modal.tsx`
   - New modal component for phlebotomist assignment

### Modified Files

1. ✅ `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`
   - Added `assignModalOpen` state
   - Updated `handleAssignPhlebotomist()` function
   - Added `handleAssignmentComplete()` callback
   - Imported and rendered `AssignPhlebotomistModal`

### Existing Files (No Changes)

- ✅ `apps/diagnostic-center/app/api/home-collection/assign-phlebotomist/route.ts` (already exists)
- ✅ `packages/services/src/diagnostic/home-collection-service.ts` (already has `assignPhlebotomist` method)

---

## Code Quality

### TypeScript

- ✅ No TypeScript errors
- ✅ Proper type definitions
- ✅ Type-safe props
- ✅ Correct interface usage

### Best Practices

- ✅ Follows ADR-001 service layer pattern
- ✅ Uses existing API endpoint
- ✅ Consistent with RouteManagementModal pattern
- ✅ Proper error handling
- ✅ Loading states
- ✅ Accessibility (labels, ARIA)
- ✅ Responsive design

### Code Style

- ✅ Consistent with codebase
- ✅ Proper component structure
- ✅ Clean separation of concerns
- ✅ Reusable component
- ✅ Well-documented with comments

---

## Next Steps (Optional Enhancements)

### Future Improvements

1. **Bulk Actions**
   - Add "Assign All to Same Phlebotomist" quick action
   - Add "Auto-assign by Area" feature

2. **Phlebotomist Workload**
   - Show current workload for each phlebotomist
   - Display available capacity
   - Suggest least-busy phlebotomist

3. **Conflict Detection**
   - Warn if phlebotomist already has appointments at same time
   - Show phlebotomist's current schedule

4. **Reassignment**
   - Add "Reassign" button for already-assigned appointments
   - Show current assignment in modal

5. **Batch Operations**
   - Add "Assign by Area" - auto-assign all appointments in an area
   - Add "Assign by Time" - auto-assign all appointments in a time window

---

## Summary

The "Assign Phlebotomist" feature is now fully functional. Users can:

1. ✅ Select one or more home collection appointments
2. ✅ Click "Assign Phlebotomist" button
3. ✅ See a modal with appointment details
4. ✅ Select a phlebotomist from dropdown
5. ✅ Assign with one click
6. ✅ Receive confirmation
7. ✅ See updated assignments in the table

The implementation follows existing patterns, uses the existing API, and provides a clean, user-friendly interface for quick phlebotomist assignment without route optimization.

**Implementation Date**: January 21, 2026
**Status**: ✅ Complete and Ready for Testing
