# Navigation Update - My Collections Link Added

## Overview

Added "My Collections" navigation link to the dashboard sidebar for all user roles. This allows any staff member who has been assigned home collection appointments to easily access their collection route page.

---

## Changes Made

### File Modified

**File**: `apps/diagnostic-center/components/dashboard/role-nav-config.ts`

### Navigation Links Added

Added the following navigation item to all roles:

```typescript
{
  href: "/phlebotomist/route",
  title: "My Collections",
  icon: MapPin,
  label: "My Collections",
}
```

### Roles Updated

#### 1. Admin

**Location**: Under "Patient Care" group (after "Home Collection")

**Navigation Structure**:

```
Patient Care
├── Patients
├── Appointments
├── Home Collection (manage all collections)
├── My Collections (view assigned to me) ← NEW
└── Referring Providers
```

#### 2. Doctor

**Location**: Second item in main menu (after "My Appointments")

**Navigation Structure**:

```
Dashboard
My Appointments
My Collections ← NEW
Verification Queue
Lab Orders
```

#### 3. Technician

**Location**: Second item in main menu (after "Sample Collection")

**Navigation Structure**:

```
Dashboard
Sample Collection
My Collections ← NEW
Result Entry
```

#### 4. Phlebotomist

**Location**: Already existed as "My Route" (no change needed)

**Navigation Structure**:

```
Dashboard
My Route (same as My Collections)
All Collections
```

#### 5. Receptionist

**Location**: Fourth item in main menu (after "Home Collection")

**Navigation Structure**:

```
Dashboard
Patients
Appointments
Home Collection (manage all collections)
My Collections (view assigned to me) ← NEW
New Order
Imaging Queue
Payments
```

---

## User Experience

### Before Update

**Problem**: Users assigned to home collections had to manually navigate to `/phlebotomist/route` by typing the URL.

**Example**:

- Admin assigns technician "Priya" to 3 home collections
- Priya logs in
- Priya doesn't see any link to view her assigned collections
- Priya has to type `/phlebotomist/route` in the browser

### After Update

**Solution**: All users see "My Collections" link in their sidebar navigation.

**Example**:

- Admin assigns technician "Priya" to 3 home collections
- Priya logs in
- Priya sees "My Collections" link in sidebar
- Priya clicks link → sees her 3 assigned collections
- Priya can mark them as "En Route" → "Collected"

---

## Navigation Hierarchy

### Admin View

```
📊 Dashboard
👥 Patient Care
   ├── 👤 Patients
   ├── 📅 Appointments
   ├── 🏠 Home Collection (Operations page - assign to others)
   ├── 📍 My Collections (Route page - view assigned to me)
   └── 👨‍⚕️ Referring Providers
⚙️ Operations
   ├── 🧪 Lab Orders
   ├── 📸 Imaging Queue
   ├── 📄 Results
   └── 💳 Payments
...
```

**Use Cases**:

- **Home Collection**: Admin manages all collections, assigns to staff
- **My Collections**: Admin views collections assigned to them (if any)

### Technician View

```
📊 Dashboard
🧪 Sample Collection
📍 My Collections ← Quick access to assigned home collections
🔬 Result Entry
```

**Use Cases**:

- Technician assigned to home collections can quickly access them
- Can mark samples as collected
- Can enter barcodes

### Receptionist View

```
📊 Dashboard
👤 Patients
📅 Appointments
🏠 Home Collection (Operations page - assign to others)
📍 My Collections (Route page - view assigned to me)
📋 New Order
📸 Imaging Queue
💳 Payments
```

**Use Cases**:

- **Home Collection**: Receptionist books and assigns collections
- **My Collections**: Receptionist views collections assigned to them (backup collector)

---

## Icon Used

**Icon**: `MapPin` from `lucide-react`

**Why MapPin?**

- ✅ Represents location/route
- ✅ Visually distinct from other icons
- ✅ Intuitive for "collections at different locations"
- ✅ Consistent with phlebotomist's "My Route" icon

---

## Link Behavior

### URL

`/phlebotomist/route`

### What It Shows

- All home collection appointments assigned to the logged-in user
- Filtered by today's date (or selected date)
- Includes patient details, address, tests, time window
- Allows marking status: Scheduled → En Route → Collected

### Who Can Access

- ✅ Any authenticated user (no role restriction)
- ✅ Shows only appointments assigned to that specific user
- ✅ Empty state if no appointments assigned

### Security

- ✅ API filters by `phlebotomistId=current` (logged-in user's ID)
- ✅ Users can only see their own assigned appointments
- ✅ Cannot see other users' assignments

---

## Responsive Design

### Desktop

- Link appears in left sidebar
- Always visible
- Grouped appropriately by role

### Mobile

- Link appears in mobile menu (hamburger)
- Same grouping as desktop
- Accessible via Sheet component

---

## Testing Checklist

### Test Scenario 1: Admin with Assignments

**Steps**:

1. Login as admin
2. Assign 2 home collections to yourself
3. Check sidebar navigation

**Expected**:

- ✅ "My Collections" link visible under "Patient Care"
- ✅ Click link → shows 2 assigned appointments
- ✅ Can mark as collected

### Test Scenario 2: Technician with Assignments

**Steps**:

1. Login as admin
2. Assign 3 home collections to technician "Priya"
3. Logout
4. Login as Priya (technician)
5. Check sidebar navigation

**Expected**:

- ✅ "My Collections" link visible in main menu
- ✅ Click link → shows 3 assigned appointments
- ✅ Can mark as collected

### Test Scenario 3: User with No Assignments

**Steps**:

1. Login as technician with no assignments
2. Click "My Collections"

**Expected**:

- ✅ Link is visible
- ✅ Page shows empty state: "No Collections Today"
- ✅ No error

### Test Scenario 4: Mobile Navigation

**Steps**:

1. Login on mobile device
2. Open hamburger menu
3. Check for "My Collections" link

**Expected**:

- ✅ Link visible in mobile menu
- ✅ Same position as desktop
- ✅ Click works correctly

### Test Scenario 5: Active Link Highlighting

**Steps**:

1. Navigate to "My Collections"
2. Check sidebar

**Expected**:

- ✅ "My Collections" link is highlighted/active
- ✅ Other links are not highlighted

---

## Comparison: Home Collection vs My Collections

| Feature           | Home Collection                         | My Collections                   |
| ----------------- | --------------------------------------- | -------------------------------- |
| **URL**           | `/dashboard/home-collection/operations` | `/phlebotomist/route`            |
| **Purpose**       | Manage all collections                  | View my assigned collections     |
| **Who Sees**      | Admin, Receptionist                     | All roles                        |
| **Functionality** | Book, assign, create routes             | Mark as collected, enter barcode |
| **Scope**         | All appointments                        | Only my appointments             |
| **Filters**       | Date, area, status, staff               | Date only                        |
| **Actions**       | Assign staff, create route              | Mark en route, mark collected    |

---

## Benefits

### 1. Discoverability

- Users don't need to know the URL
- Clear label: "My Collections"
- Visible in navigation menu

### 2. Role Flexibility

- Works for all roles
- Supports small centers where staff wear multiple hats
- No special configuration needed

### 3. Consistency

- Same link for all users
- Consistent icon (MapPin)
- Predictable location in menu

### 4. User Experience

- One click to access assigned collections
- No manual URL typing
- Clear separation from "Home Collection" (operations)

---

## Future Enhancements

### 1. Badge with Count (Optional)

Show number of pending collections:

```
📍 My Collections (3)
```

### 2. Notification Indicator (Optional)

Highlight when new collections assigned:

```
📍 My Collections 🔴
```

### 3. Quick Stats (Optional)

Show summary in tooltip:

```
My Collections
├── 3 pending
├── 2 en route
└── 5 completed today
```

### 4. Conditional Display (Optional)

Only show link if user has assignments:

```typescript
// Only show if user has any assigned collections
if (userHasAssignments) {
  showMyCollectionsLink();
}
```

---

## Summary

**What Changed**:

- ✅ Added "My Collections" link to all role navigation configs
- ✅ Positioned appropriately for each role
- ✅ Uses MapPin icon for consistency

**What Stayed the Same**:

- ✅ Phlebotomist role already had "My Route" (same functionality)
- ✅ No changes to page functionality
- ✅ No changes to API or backend

**Result**: All users can now easily access their assigned home collection appointments through a visible navigation link in the sidebar.

**Status**: ✅ Complete and Ready for Testing
**Date**: January 21, 2026
