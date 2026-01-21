# Dashboard Layout Fix - My Collections Page

## Issue

When clicking "My Collections" in the sidebar, the page didn't have the dashboard layout (sidebar, header, etc.). It showed a standalone mobile-focused layout instead.

---

## Root Cause

The "My Collections" link was pointing to `/phlebotomist/route`, which uses a separate `PhlebotomistLayout` designed for mobile use. This layout doesn't include the dashboard sidebar and navigation.

**Path**: `/phlebotomist/route`
**Layout**: `apps/diagnostic-center/app/phlebotomist/layout.tsx` (mobile-focused, no sidebar)

---

## Solution

Created a new page at `/dashboard/my-collections` that:

1. Uses the dashboard layout (with sidebar and header)
2. Re-exports the same phlebotomist route page component
3. Updated all navigation links to point to the new path

---

## Changes Made

### 1. Created New Dashboard Page

**File**: `apps/diagnostic-center/app/dashboard/my-collections/page.tsx`

```typescript
"use client";

/**
 * My Collections Page
 * Shows home collection appointments assigned to the logged-in user
 * Wrapped in dashboard layout for consistent navigation
 */

export { default } from "../../phlebotomist/route/page";
```

**Why Re-export?**

- Avoids code duplication
- Maintains the same functionality (offline support, barcode scanning, etc.)
- Single source of truth for the page logic

### 2. Updated Navigation Config

**File**: `apps/diagnostic-center/components/dashboard/role-nav-config.ts`

**Changed all navigation links from**:

```typescript
href: "/phlebotomist/route";
```

**To**:

```typescript
href: "/dashboard/my-collections";
```

**Roles Updated**:

- ✅ Admin (under "Patient Care" group)
- ✅ Doctor
- ✅ Technician
- ✅ Receptionist
- ✅ Phlebotomist (kept as "My Route" for backward compatibility)

---

## How It Works Now

### URL Structure

**Old Path** (still works for backward compatibility):

- `/phlebotomist/route` → Uses PhlebotomistLayout (mobile-focused)

**New Path** (used in navigation):

- `/dashboard/my-collections` → Uses DashboardLayout (with sidebar)

### Layout Hierarchy

**Dashboard Layout** (`/dashboard/*`):

```
┌─────────────────────────────────────┐
│ Header (with user menu, logout)    │
├──────────┬──────────────────────────┤
│          │                          │
│ Sidebar  │  Page Content            │
│          │  (My Collections)        │
│ - Dashboard                         │
│ - Patients                          │
│ - My Collections ← Active           │
│ - ...                               │
│          │                          │
└──────────┴──────────────────────────┘
```

**Phlebotomist Layout** (`/phlebotomist/*`):

```
┌─────────────────────────────────────┐
│ Simple Mobile Header                │
│ [Back] Phlebotomist [Menu]          │
├─────────────────────────────────────┤
│                                     │
│  Page Content                       │
│  (My Route)                         │
│                                     │
│  No sidebar                         │
│  Mobile-optimized                   │
│                                     │
└─────────────────────────────────────┘
```

---

## User Experience

### Before Fix

**Problem**:

1. User clicks "My Collections" in sidebar
2. Page loads without sidebar/header
3. User loses navigation context
4. Looks like a different app

### After Fix

**Solution**:

1. User clicks "My Collections" in sidebar
2. Page loads with full dashboard layout
3. Sidebar remains visible and active
4. Consistent navigation experience

---

## Navigation Paths

### Admin

```
Patient Care
├── Patients → /dashboard/patients
├── Appointments → /dashboard/appointments
├── Home Collection → /dashboard/home-collection/operations
├── My Collections → /dashboard/my-collections ✅ NEW PATH
└── Referring Providers → /dashboard/referring-providers
```

### Doctor

```
Dashboard → /dashboard
My Appointments → /dashboard/appointments
My Collections → /dashboard/my-collections ✅ NEW PATH
Verification Queue → /dashboard/results
Lab Orders → /dashboard/orders
```

### Technician

```
Dashboard → /dashboard
Sample Collection → /dashboard/orders
My Collections → /dashboard/my-collections ✅ NEW PATH
Result Entry → /dashboard/results
```

### Receptionist

```
Dashboard → /dashboard
Patients → /dashboard/patients
Appointments → /dashboard/appointments
Home Collection → /dashboard/home-collection
My Collections → /dashboard/my-collections ✅ NEW PATH
New Order → /dashboard/orders
Imaging Queue → /dashboard/imaging-queue
Payments → /dashboard/payments
```

### Phlebotomist

```
Dashboard → /dashboard
My Route → /phlebotomist/route (unchanged for mobile use)
All Collections → /dashboard/home-collection/operations
```

**Note**: Phlebotomist role still uses `/phlebotomist/route` for backward compatibility and mobile optimization.

---

## Backward Compatibility

### Old URL Still Works

**Path**: `/phlebotomist/route`
**Status**: ✅ Still functional
**Layout**: PhlebotomistLayout (mobile-focused)
**Use Case**: Direct links, bookmarks, mobile apps

### New URL Preferred

**Path**: `/dashboard/my-collections`
**Status**: ✅ New default
**Layout**: DashboardLayout (with sidebar)
**Use Case**: Dashboard navigation, desktop users

---

## Benefits

### 1. Consistent Navigation

- ✅ Sidebar always visible
- ✅ User knows where they are
- ✅ Easy to navigate to other pages

### 2. Better UX

- ✅ No jarring layout changes
- ✅ Familiar dashboard interface
- ✅ Access to all dashboard features

### 3. Responsive Design

- ✅ Works on desktop (with sidebar)
- ✅ Works on mobile (sidebar collapses to hamburger)
- ✅ Maintains all functionality

### 4. Code Reuse

- ✅ No code duplication
- ✅ Single source of truth
- ✅ Easy to maintain

---

## Testing Checklist

### Test Scenario 1: Desktop Navigation

**Steps**:

1. Login as admin
2. Click "My Collections" in sidebar

**Expected**:

- ✅ Page loads with sidebar visible
- ✅ "My Collections" link is highlighted
- ✅ Header shows user menu
- ✅ Can navigate to other pages via sidebar

### Test Scenario 2: Mobile Navigation

**Steps**:

1. Login on mobile device
2. Open hamburger menu
3. Click "My Collections"

**Expected**:

- ✅ Page loads with mobile layout
- ✅ Hamburger menu available
- ✅ Can navigate back to dashboard
- ✅ All functionality works

### Test Scenario 3: Direct URL Access

**Steps**:

1. Navigate directly to `/dashboard/my-collections`

**Expected**:

- ✅ Page loads correctly
- ✅ Dashboard layout applied
- ✅ Shows assigned appointments

### Test Scenario 4: Backward Compatibility

**Steps**:

1. Navigate directly to `/phlebotomist/route`

**Expected**:

- ✅ Page loads correctly
- ✅ PhlebotomistLayout applied (mobile-focused)
- ✅ Shows assigned appointments
- ✅ No errors

### Test Scenario 5: Active Link Highlighting

**Steps**:

1. Navigate to "My Collections"
2. Check sidebar

**Expected**:

- ✅ "My Collections" link is highlighted/active
- ✅ Other links are not highlighted

---

## Technical Details

### File Structure

```
apps/diagnostic-center/app/
├── dashboard/
│   ├── layout.tsx (DashboardLayout - with sidebar)
│   ├── my-collections/
│   │   └── page.tsx (NEW - re-exports phlebotomist route)
│   └── ...
└── phlebotomist/
    ├── layout.tsx (PhlebotomistLayout - mobile-focused)
    ├── route/
    │   └── page.tsx (Original page component)
    └── ...
```

### Layout Inheritance

**Dashboard Pages** (`/dashboard/*`):

```
app/dashboard/layout.tsx (DashboardLayout)
  └── app/dashboard/my-collections/page.tsx
```

**Phlebotomist Pages** (`/phlebotomist/*`):

```
app/phlebotomist/layout.tsx (PhlebotomistLayout)
  └── app/phlebotomist/route/page.tsx
```

---

## Future Considerations

### Option 1: Unified Layout (Recommended)

Update PhlebotomistLayout to use DashboardLayout on desktop:

```typescript
export default function PhlebotomistLayout({ children }) {
  const isMobile = useMediaQuery('(max-width: 768px)');

  if (isMobile) {
    return <MobileLayout>{children}</MobileLayout>;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
```

### Option 2: Deprecate Phlebotomist Layout

Move all phlebotomist pages to `/dashboard/*`:

- `/phlebotomist/route` → `/dashboard/my-collections`
- `/phlebotomist/submit-samples` → `/dashboard/submit-samples`

### Option 3: Keep Both (Current Approach)

Maintain both layouts for different use cases:

- Dashboard layout for desktop/admin users
- Phlebotomist layout for mobile/field users

---

## Summary

**What Changed**:

- ✅ Created `/dashboard/my-collections` page
- ✅ Updated all navigation links to new path
- ✅ Re-exported phlebotomist route component (no duplication)

**What Stayed the Same**:

- ✅ `/phlebotomist/route` still works (backward compatibility)
- ✅ Same functionality (offline support, barcode scanning, etc.)
- ✅ No changes to page logic

**Result**: "My Collections" now uses the dashboard layout with sidebar and consistent navigation, while maintaining backward compatibility with the old URL.

**Status**: ✅ Complete and Ready for Testing
**Date**: January 21, 2026
