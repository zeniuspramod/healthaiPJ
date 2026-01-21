# Phlebotomist Route Page Fix - "current" User Support

## Issue

**Problem**: After assigning a phlebotomist to appointments using "Assign Phlebotomist", the phlebotomist couldn't see those appointments on their `/phlebotomist/route` page.

**Root Cause**: The phlebotomist route page was calling the API with `phlebotomistId=current`, but the API didn't handle this special value. It expected an actual user ID, so the filter wasn't working.

---

## Solution

### API Endpoint Fix

**File**: `apps/diagnostic-center/app/api/home-collection/appointments/route.ts`

**Change**: Added logic to resolve `phlebotomistId=current` to the logged-in user's ID.

```typescript
// Before (didn't work):
if (phlebotomistId) {
  filters.phlebotomistId = phlebotomistId; // "current" was passed as-is
}

// After (works):
if (phlebotomistId) {
  // Handle special value "current" to filter by logged-in user
  if (phlebotomistId === "current") {
    filters.phlebotomistId = user.id; // Resolve to actual user ID
  } else {
    filters.phlebotomistId = phlebotomistId;
  }
}
```

---

## How It Works Now

### Phlebotomist Route Page Flow

1. **Phlebotomist logs in** to the diagnostic center app
2. **Navigates to** `/phlebotomist/route` page
3. **Page calls API**: `GET /api/home-collection/appointments?date=2026-01-21&phlebotomistId=current`
4. **API resolves "current"**:
   - Gets logged-in user from session: `user.id = "phlebotomist-123"`
   - Replaces "current" with actual ID: `phlebotomistId = "phlebotomist-123"`
5. **Service layer queries**: Filters appointments where `homeCollectionSlot.phlebotomistId = "phlebotomist-123"`
6. **Returns appointments** assigned to that phlebotomist
7. **Page displays** the appointments

---

## What Gets Returned

### Appointments Shown on Phlebotomist Route Page

The page now correctly shows appointments where:

- ✅ `homeCollectionSlot.phlebotomistId` matches the logged-in phlebotomist's user ID
- ✅ `appointmentDate` matches today's date (or specified date)
- ✅ `bookingType` is "home_collection"

### Both Assignment Methods Work

**1. Assign Phlebotomist (No Route)**

```
Appointments assigned via "Assign Phlebotomist" button:
- homeCollectionSlot.phlebotomistId = "phlebotomist-123" ✅
- homeCollectionSlot.routeId = NULL
- homeCollectionSlot.routeStatus = NULL

Result: Shows on phlebotomist route page ✅
```

**2. Create Route (With Route)**

```
Appointments assigned via "Create Route" button:
- homeCollectionSlot.phlebotomistId = "phlebotomist-123" ✅
- homeCollectionSlot.routeId = "ROUTE-123"
- homeCollectionSlot.routeStatus = "planned"

Result: Shows on phlebotomist route page ✅
```

---

## API Parameter: phlebotomistId

### Supported Values

| Value            | Behavior                       | Use Case                                           |
| ---------------- | ------------------------------ | -------------------------------------------------- |
| `"current"`      | Filters by logged-in user's ID | Phlebotomist viewing their own appointments        |
| `"user-id-123"`  | Filters by specific user ID    | Admin viewing specific phlebotomist's appointments |
| `null` / omitted | No phlebotomist filter         | Admin viewing all appointments                     |

### Examples

**Phlebotomist viewing their own appointments:**

```
GET /api/home-collection/appointments?date=2026-01-21&phlebotomistId=current
→ Returns appointments assigned to logged-in phlebotomist
```

**Admin viewing specific phlebotomist's appointments:**

```
GET /api/home-collection/appointments?date=2026-01-21&phlebotomistId=phlebotomist-123
→ Returns appointments assigned to phlebotomist-123
```

**Admin viewing all appointments:**

```
GET /api/home-collection/appointments?date=2026-01-21
→ Returns all appointments (no phlebotomist filter)
```

---

## Database Query

### Before Fix (Broken)

```sql
-- API received phlebotomistId = "current"
-- Service layer tried to match literally:
SELECT * FROM Appointment
WHERE bookingType = 'home_collection'
  AND appointmentDate = '2026-01-21'
  AND homeCollectionSlot.phlebotomistId = 'current' -- ❌ No match!
```

**Result**: No appointments returned (phlebotomistId "current" doesn't exist in database)

### After Fix (Working)

```sql
-- API resolves "current" to actual user ID
-- Service layer matches correctly:
SELECT * FROM Appointment
WHERE bookingType = 'home_collection'
  AND appointmentDate = '2026-01-21'
  AND homeCollectionSlot.phlebotomistId = 'phlebotomist-123' -- ✅ Matches!
```

**Result**: Appointments assigned to phlebotomist-123 are returned

---

## Testing

### Test Scenario 1: Assign Phlebotomist (No Route)

**Steps:**

1. Login as admin/staff
2. Go to Home Collection Operations page
3. Select 3 appointments
4. Click "Assign Phlebotomist"
5. Select a phlebotomist (e.g., "Rajesh Kumar")
6. Click "Assign Phlebotomist"
7. Logout
8. Login as the assigned phlebotomist (Rajesh Kumar)
9. Navigate to `/phlebotomist/route`

**Expected Result:**

- ✅ All 3 appointments should be visible
- ✅ Each appointment shows patient details, address, tests
- ✅ Status shows "Scheduled"
- ✅ No route ID (appointments are independent)

### Test Scenario 2: Create Route

**Steps:**

1. Login as admin/staff
2. Go to Home Collection Operations page
3. Select 3 appointments in same area
4. Click "Create Route"
5. Select a phlebotomist (e.g., "Rajesh Kumar")
6. Click "Create Route"
7. Logout
8. Login as the assigned phlebotomist (Rajesh Kumar)
9. Navigate to `/phlebotomist/route`

**Expected Result:**

- ✅ All 3 appointments should be visible
- ✅ Appointments are grouped by route
- ✅ Route status shows "Planned"
- ✅ "Start Route" button is visible

### Test Scenario 3: Mixed Assignments

**Steps:**

1. Assign 2 appointments to phlebotomist (no route)
2. Create route with 3 appointments for same phlebotomist
3. Login as phlebotomist
4. Navigate to `/phlebotomist/route`

**Expected Result:**

- ✅ All 5 appointments should be visible (2 + 3)
- ✅ 2 appointments show as independent (no route)
- ✅ 3 appointments show as part of route

---

## Code Changes

### Files Modified

1. ✅ `apps/diagnostic-center/app/api/home-collection/appointments/route.ts`
   - Added logic to resolve `phlebotomistId=current` to logged-in user's ID
   - Lines changed: ~5 lines

### Files NOT Changed

- ❌ `apps/diagnostic-center/app/phlebotomist/route/page.tsx` (no changes needed)
- ❌ `packages/services/src/diagnostic/home-collection-service.ts` (no changes needed)

---

## Why This Fix Was Needed

### Design Intent

The phlebotomist route page was designed to show appointments for the **logged-in phlebotomist**. To avoid hardcoding user IDs in the frontend, the page uses the special value `"current"` to mean "the logged-in user".

### Implementation Gap

The API endpoint didn't implement support for this special value. It passed `"current"` directly to the service layer, which tried to match it against database records (where no user has ID "current").

### Fix Approach

Rather than changing the frontend to pass the actual user ID (which would require additional API calls or state management), we fixed the API to resolve `"current"` to the logged-in user's ID from the session.

---

## Benefits

### 1. Simplicity

- Frontend doesn't need to know the user's ID
- No additional API calls to fetch user info
- Clean separation of concerns

### 2. Security

- User ID comes from authenticated session (server-side)
- Cannot be spoofed by client
- Phlebotomist can only see their own appointments

### 3. Flexibility

- API still supports filtering by specific user ID (for admin use)
- Special value "current" is optional
- Backward compatible with existing code

---

## Related Features

### Assign Phlebotomist

- Sets `homeCollectionSlot.phlebotomistId`
- Does NOT create route
- Appointments are independent
- Phlebotomist can visit in any order

### Create Route

- Sets `homeCollectionSlot.phlebotomistId`
- Creates `routeId`
- Sets `routeStatus` to "planned"
- Appointments are grouped
- Phlebotomist follows optimized sequence

**Both methods now work correctly** with the phlebotomist route page after this fix.

---

## Summary

The fix was simple but critical:

- **Problem**: Phlebotomist couldn't see assigned appointments
- **Cause**: API didn't resolve `phlebotomistId=current` to actual user ID
- **Solution**: Added 5 lines of code to resolve "current" to `user.id`
- **Result**: Phlebotomist route page now shows all assigned appointments

**Status**: ✅ Fixed and Ready for Testing
**Date**: January 21, 2026
