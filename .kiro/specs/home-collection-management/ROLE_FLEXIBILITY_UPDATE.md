# Role Flexibility Update - Assign Any User to Home Collections

## Overview

Updated the home collection assignment feature to allow assigning **any active user** to home collection appointments, not just users with the "phlebotomist" role. This supports smaller diagnostic centers where staff members often handle multiple responsibilities.

**IMPORTANT**: This update applies to BOTH "Assign Staff" and "Create Route" features.

---

## Changes Made

### 1. UI Updates

#### Operations Page

**File**: `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`

**Changes**:

- ✅ Changed API call from `/api/users?role=phlebotomist` to `/api/users?isActive=true`
- ✅ Updated button label: "Assign Phlebotomist" → "Assign Staff"
- ✅ Added optional `role` field to `Phlebotomist` interface for display

#### Assign Modal

**File**: `apps/diagnostic-center/components/home-collection/assign-phlebotomist-modal.tsx`

**Changes**:

- ✅ Updated modal title: "Assign Phlebotomist" → "Assign Staff Member"
- ✅ Updated dropdown label: "Select Phlebotomist" → "Select Staff Member"
- ✅ Updated dropdown placeholder: "Choose a phlebotomist" → "Choose a staff member"
- ✅ Added role display in dropdown (shows user's role if available)
- ✅ Updated help text: "Any active staff member can be assigned to collect samples"
- ✅ Updated all error/success messages to use "staff member" instead of "phlebotomist"

#### Route Modal

**File**: `apps/diagnostic-center/components/home-collection/route-management-modal.tsx`

**Changes**:

- ✅ Updated modal description: "Assign a phlebotomist" → "Assign a staff member"
- ✅ Updated dropdown label: "Select Phlebotomist" → "Select Staff Member"
- ✅ Updated dropdown placeholder: "Choose a phlebotomist" → "Choose a staff member"
- ✅ Updated error message: "Please select a phlebotomist" → "Please select a staff member"

### 2. API Updates

#### Endpoint

**File**: `apps/diagnostic-center/app/api/home-collection/assign-phlebotomist/route.ts`

**Changes**:

- ✅ Updated API documentation comments
- ✅ Changed variable name: `phlebotomist` → `assignedUser`
- ✅ Updated error messages to use "staff member"
- ✅ Updated success message to use "staff member"
- ✅ Updated notification error log message

### 3. Service Layer Updates

#### HomeCollectionService

**File**: `packages/services/src/diagnostic/home-collection-service.ts`

**Methods Updated**:

1. ✅ `assignPhlebotomist()` - Removed role restriction
2. ✅ `createRoute()` - Removed role restriction

**Changes**:

- ✅ Removed role restriction from user validation in both methods
- ✅ Changed query from `role: "phlebotomist"` to just checking `isActive: true`
- ✅ Updated error messages: "Phlebotomist not found" → "User not found"
- ✅ Updated JSDoc comments to reflect any user can be assigned
- ✅ Changed variable names: `phlebotomist` → `user`

**Before (assignPhlebotomist method)**:

```typescript
const phlebotomist = await db.user.findFirst({
  where: {
    id: phlebotomistId,
    tenantId,
    role: "phlebotomist", // ❌ Restricted to phlebotomist role
    isActive: true,
  },
});

if (!phlebotomist) {
  throw new Error("Phlebotomist not found or inactive");
}
```

**After (both assignPhlebotomist and createRoute methods)**:

```typescript
const user = await db.user.findFirst({
  where: {
    id: phlebotomistId,
    tenantId,
    isActive: true, // ✅ Any active user
  },
});

if (!user) {
  throw new Error("User not found or inactive");
}
```

---

## User Experience

### Before (Restricted)

**Dropdown shows**:

```
Select Phlebotomist:
- Rajesh Kumar (Phlebotomist)
- Priya Sharma (Phlebotomist)
```

**Limitation**: Only users with role="phlebotomist" appear in the list.

### After (Flexible)

**Dropdown shows**:

```
Select Staff Member:
- Rajesh Kumar (phlebotomist) • 9876543210
- Priya Sharma (technician) • 9876543211
- Amit Patel (admin) • 9876543212
- Suresh Reddy (front_desk) • 9876543213
```

**Benefit**: All active users appear, with their role displayed for context.

---

## Use Cases

### Small Diagnostic Center

**Scenario**: A small diagnostic center has 5 staff members:

- 1 Admin (also handles collections)
- 2 Technicians (also handle collections)
- 1 Front Desk (backup for collections)
- 1 Dedicated Phlebotomist

**Before**: Only the dedicated phlebotomist could be assigned to home collections.

**After**: Any of the 5 staff members can be assigned based on availability.

### Medium Diagnostic Center

**Scenario**: A medium center has specialized roles but needs flexibility:

- 3 Phlebotomists (primary collectors)
- 2 Technicians (backup collectors)
- 1 Lab Manager (emergency backup)

**Before**: Only the 3 phlebotomists could be assigned.

**After**: All 6 staff members can be assigned, with role displayed for informed decision-making.

---

## Login & Access

### Single Login for All Users

**Login Page**: `/login` (redirects to auth gateway)

**How it works**:

1. All users (admin, phlebotomist, technician, etc.) log in through the same page
2. Auth gateway authenticates the user
3. System redirects based on user's role:
   - Admin → `/dashboard`
   - Phlebotomist → `/phlebotomist/route`
   - Technician → `/technician/queue`
   - Front Desk → `/front-desk`

### Phlebotomist Route Page

**Path**: `/phlebotomist/route`

**Access**: Any user can access this page if they have appointments assigned to them.

**How it works**:

1. User logs in
2. Navigates to `/phlebotomist/route`
3. Page calls API: `GET /api/home-collection/appointments?date=today&phlebotomistId=current`
4. API resolves "current" to logged-in user's ID
5. Shows all appointments assigned to that user (regardless of their role)

**Example**:

- Admin "Amit Patel" is assigned 2 home collections
- Amit logs in and goes to `/phlebotomist/route`
- He sees his 2 assigned appointments
- He can mark them as "En Route" → "Collected"

---

## Validation Rules

### User Selection Validation

**Client-Side** (Modal):

- ✅ Must select a user from dropdown
- ✅ Cannot submit without selection
- ✅ Shows error: "Please select a staff member"

**Server-Side** (API):

- ✅ `phlebotomistId` must be provided
- ✅ `phlebotomistId` must be a valid string
- ✅ User must exist in database
- ✅ User must belong to the same tenant
- ✅ User must be active (`isActive: true`)
- ✅ No role restriction

### Error Messages

| Scenario         | Error Message                  |
| ---------------- | ------------------------------ |
| No user selected | "Please select a staff member" |
| User not found   | "User not found or inactive"   |
| User inactive    | "User not found or inactive"   |
| Wrong tenant     | "User not found or inactive"   |

---

## Database Impact

### No Schema Changes

The database schema remains unchanged. The `phlebotomistId` field name is kept for backward compatibility, but it now accepts any user ID.

**Fields Updated**:

- `HomeCollectionSlot.phlebotomistId` - Can be any user ID
- `LabOrder.phlebotomistId` - Can be any user ID

**Note**: The field name "phlebotomistId" is a misnomer now, but changing it would require a database migration. The field effectively means "assignedUserId" or "collectorId".

---

## API Behavior

### GET /api/users

**Before**:

```
GET /api/users?role=phlebotomist
→ Returns only users with role="phlebotomist"
```

**After**:

```
GET /api/users?isActive=true
→ Returns all active users (any role)
```

### POST /api/home-collection/assign-phlebotomist

**Request** (unchanged):

```json
{
  "appointmentIds": ["apt-1", "apt-2"],
  "phlebotomistId": "user-123"
}
```

**Validation** (changed):

- ❌ Before: Checked if user has role="phlebotomist"
- ✅ After: Only checks if user is active

**Response** (message changed):

```json
{
  "success": true,
  "message": "Successfully assigned staff member to 2 appointments",
  "updatedCount": 2
}
```

---

## Backward Compatibility

### Existing Assignments

**Scenario**: Appointments already assigned to phlebotomists before this update.

**Result**: ✅ No impact. Existing assignments continue to work.

### API Compatibility

**Scenario**: External systems calling the API with `phlebotomistId`.

**Result**: ✅ No breaking changes. The parameter name remains the same, just accepts any user ID now.

### Database Compatibility

**Scenario**: Existing `phlebotomistId` values in database.

**Result**: ✅ No migration needed. Values remain valid.

---

## Testing Checklist

### Test Scenario 1: Assign Non-Phlebotomist User

**Steps**:

1. Login as admin
2. Go to Home Collection Operations
3. Select appointments
4. Click "Assign Staff"
5. Select a technician (not phlebotomist)
6. Click "Assign Staff Member"

**Expected**:

- ✅ Assignment succeeds
- ✅ Success message shows
- ✅ Appointments refresh
- ✅ Technician's name appears in "Phlebotomist" column

### Test Scenario 2: Assigned User Views Appointments

**Steps**:

1. Assign appointments to a technician
2. Logout
3. Login as that technician
4. Navigate to `/phlebotomist/route`

**Expected**:

- ✅ Technician sees assigned appointments
- ✅ Can mark as "En Route"
- ✅ Can mark as "Collected"
- ✅ Can enter barcode

### Test Scenario 3: Dropdown Shows All Users

**Steps**:

1. Login as admin
2. Go to Home Collection Operations
3. Select appointments
4. Click "Assign Staff"
5. Open dropdown

**Expected**:

- ✅ All active users appear
- ✅ Each user shows their role
- ✅ Each user shows their phone
- ✅ Inactive users don't appear

### Test Scenario 4: Role Display

**Steps**:

1. Open assign modal
2. Look at dropdown options

**Expected**:

- ✅ Format: "Name (role) • phone"
- ✅ Example: "Rajesh Kumar (phlebotomist) • 9876543210"
- ✅ Example: "Priya Sharma (technician) • 9876543211"

---

## Benefits

### 1. Flexibility

- Small centers can assign any staff member
- No need to create fake "phlebotomist" users
- Staff can wear multiple hats

### 2. Scalability

- Works for centers of any size
- Adapts to different organizational structures
- No role hierarchy enforcement

### 3. Simplicity

- One assignment workflow for all users
- No special cases or exceptions
- Clear role display for informed decisions

### 4. Backward Compatible

- No breaking changes
- Existing assignments work
- No database migration needed

---

## Future Enhancements

### 1. Rename Field (Optional)

Consider renaming `phlebotomistId` to `assignedUserId` or `collectorId` in a future migration for clarity.

### 2. Role-Based Filtering (Optional)

Add a toggle to filter dropdown by role:

```
☐ Show all users
☑ Show only phlebotomists
☐ Show only technicians
```

### 3. Workload Display (Optional)

Show current workload next to each user:

```
- Rajesh Kumar (phlebotomist) • 5 pending collections
- Priya Sharma (technician) • 2 pending collections
```

### 4. Skill-Based Assignment (Optional)

Allow marking users with specific skills:

```
- Rajesh Kumar ✓ Pediatric collections ✓ Geriatric collections
- Priya Sharma ✓ Pediatric collections
```

---

## Summary

**What Changed**:

- ✅ Removed role restriction from user assignment
- ✅ Updated UI labels from "phlebotomist" to "staff member"
- ✅ Added role display in dropdown for context
- ✅ Updated all error/success messages

**What Stayed the Same**:

- ✅ API endpoint path
- ✅ Request/response format
- ✅ Database schema
- ✅ Parameter names (for backward compatibility)

**Result**: Any active user can now be assigned to home collection appointments, providing flexibility for diagnostic centers of all sizes.

**Status**: ✅ Complete and Ready for Testing
**Date**: January 21, 2026
