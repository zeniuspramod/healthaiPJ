# Navigation Integration - Home Collection Management

## Summary

The Home Collection Management UI components have been integrated into the diagnostic center navigation system with a **tabbed interface** for unified user experience.

## Implementation: Tabbed Interface (Option 1)

Following the recommendation in `UI_STRUCTURE.md`, we implemented a tabbed navigation structure using the shadcn Tabs component, matching the pattern used in the Capacity Management page.

### Tab Structure

```
┌─────────────────────────────────────────────────────────┐
│  Home Collection                                         │
│  Book appointments and manage home sample collection     │
├─────────────────────────────────────────────────────────┤
│  [Book Appointment] [Operations] [Metrics (Coming Soon)]│
├─────────────────────────────────────────────────────────┤
│                                                          │
│  (Content based on selected tab)                        │
└─────────────────────────────────────────────────────────┘
```

### Implementation Pattern

The implementation follows the same pattern as `apps/diagnostic-center/app/dashboard/settings/capacity/page.tsx`:

1. **Header** - Title and description at the top
2. **Tabs Component** - shadcn Tabs with TabsList below header
3. **Tab Content** - TabsContent wraps the child pages

This provides a consistent user experience across the application.

### Files Created/Modified

1. **`apps/diagnostic-center/app/dashboard/home-collection/layout.tsx`** (NEW)
   - Implements tab navigation
   - Three tabs: Book Appointment, Operations, Metrics
   - Active tab highlighting
   - Responsive design

2. **`apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`** (NEW)
   - Placeholder metrics dashboard
   - Coming soon message
   - Metric cards for future implementation

3. **`apps/diagnostic-center/components/dashboard/role-nav-config.ts`** (UPDATED)
   - Simplified navigation to single "Home Collection" item
   - Tabs handle sub-navigation internally
   - Removed separate "Book" and "Operations" menu items

## Changes Made

### 1. Created Tabbed Layout

**File:** `apps/diagnostic-center/app/dashboard/home-collection/layout.tsx`

**Features:**

- Uses shadcn Tabs component (matching Capacity Management pattern)
- Header with title and description
- Three tabs: Book Appointment, Operations, Metrics
- Active tab highlighting
- Disabled state for "Metrics" (coming soon)
- Programmatic navigation with Next.js router
- Accessible with ARIA labels

**Technical Details:**

```typescript
- Uses shadcn Tabs, TabsList, TabsTrigger, TabsContent
- useRouter() for programmatic navigation
- useState() for active tab management
- Matches pattern from capacity management page
```

### 2. Updated Navigation Config

**File:** `apps/diagnostic-center/components/dashboard/role-nav-config.ts`

#### Admin Role Navigation

Updated Patient Care group:

- **Home Collection** → `/dashboard/home-collection` (single entry point with tabs)

#### Receptionist Role Navigation

Updated:

- **Home Collection** → `/dashboard/home-collection` (single entry point with tabs)

#### Phlebotomist Role Navigation

Kept separate:

- **My Route** → `/phlebotomist/route` (mobile-first route view)
- **All Collections** → `/dashboard/home-collection/operations` (view all collections)

### 3. Created Metrics Placeholder

**File:** `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

**Purpose:** Placeholder for future analytics dashboard

**Features:**

- Coming soon message
- Metric card placeholders
- Consistent styling with other pages

## Navigation Structure

```
Dashboard
├── Patient Care (Admin, Receptionist)
│   ├── Patients
│   ├── Appointments
│   ├── Home Collection ← Single entry with tabs
│   │   ├── [Tab] Book Appointment
│   │   ├── [Tab] Operations
│   │   └── [Tab] Metrics (coming soon)
│   └── Referring Providers
│
└── Phlebotomist (Phlebotomist role only)
    ├── My Route ← Mobile route view
    └── All Collections ← Direct link to operations
```

## Tab Navigation

### Tab 1: Book Appointment

- **URL:** `/dashboard/home-collection`
- **Purpose:** Create new home collection bookings
- **Features:** 3-step wizard (pincode check → address/slot → confirmation)

### Tab 2: Operations

- **URL:** `/dashboard/home-collection/operations`
- **Purpose:** Manage scheduled appointments
- **Features:** List view, filters, bulk actions, route creation

### Tab 3: Metrics (Coming Soon)

- **URL:** `/dashboard/home-collection/metrics`
- **Purpose:** Performance analytics
- **Status:** Placeholder created, implementation pending

## Access Control

### Admin

- ✅ Can access all tabs
- ✅ Can book appointments
- ✅ Can manage operations
- ✅ Can view metrics (when implemented)
- ✅ Can assign phlebotomists
- ✅ Can create routes

### Receptionist

- ✅ Can access all tabs
- ✅ Can book appointments
- ✅ Can manage operations
- ✅ Can view metrics (when implemented)
- ✅ Can assign phlebotomists
- ✅ Can create routes

### Phlebotomist

- ✅ Can access their assigned route
- ✅ Can view operations tab (read-only)
- ✅ Can update collection status
- ✅ Can enter barcodes
- ❌ Cannot book appointments
- ❌ Cannot assign phlebotomists
- ❌ Cannot create routes

## URLs

| Page                       | URL                                     | Role Access                       |
| -------------------------- | --------------------------------------- | --------------------------------- |
| **Home Collection (Tabs)** | `/dashboard/home-collection`            | Admin, Receptionist               |
| **Book Appointment Tab**   | `/dashboard/home-collection`            | Admin, Receptionist               |
| **Operations Tab**         | `/dashboard/home-collection/operations` | Admin, Receptionist, Phlebotomist |
| **Metrics Tab**            | `/dashboard/home-collection/metrics`    | Admin, Receptionist               |
| **Phlebotomist Route**     | `/phlebotomist/route`                   | Phlebotomist                      |

## User Experience Benefits

### Before (Separate Menu Items)

```
Sidebar:
├── Book Home Collection
└── Home Collection Ops
```

**Issues:**

- Two separate menu items for related functionality
- Unclear relationship between booking and operations
- More menu clutter

### After (Tabbed Interface)

```
Sidebar:
└── Home Collection
    └── [Book Appointment] [Operations] [Metrics]
```

**Benefits:**

- ✅ Single entry point for all home collection workflows
- ✅ Clear relationship between booking and operations
- ✅ Cleaner sidebar navigation
- ✅ Easy switching between related tasks
- ✅ Consistent with modern UI patterns

## Testing Navigation

### As Admin/Receptionist:

1. Log in to diagnostic center
2. Navigate to sidebar → Patient Care → "Home Collection"
3. Should see three tabs at the top
4. Click "Book Appointment" tab → Booking wizard
5. Click "Operations" tab → Operations dashboard
6. Click "Metrics" tab → Coming soon message

### As Phlebotomist:

1. Log in to diagnostic center
2. Navigate to sidebar → "My Route"
3. Should see mobile-optimized route view
4. Can access "All Collections" to view operations tab

## Mobile Considerations

### Tabbed Interface

- **Responsive:** Tabs stack on small screens if needed
- **Touch-Friendly:** Large tap targets
- **Accessible:** Keyboard navigation supported

### Phlebotomist Layout

- **Mobile-First:** Optimized for 320px+ screens
- **Standalone:** No dashboard sidebar (reduces clutter)
- **Simple Navigation:** Header with back button and menu
- **Offline Support:** Works with intermittent connectivity

## Next Steps

### Additional Pages to Add:

1. **Sample Submission** → `/phlebotomist/submit-samples` (Task 11.1)
2. **Lab Reception** → `/dashboard/lab/sample-reception` (Task 12.1)
3. **Metrics Dashboard Implementation** → `/dashboard/home-collection/metrics` (Task 14.1)

### When to Add:

- Sample Submission: Add to phlebotomist role
- Lab Reception: Add to technician role
- Metrics Dashboard: Implement analytics and enable tab

## Files Modified/Created

### Created:

1. `apps/diagnostic-center/app/dashboard/home-collection/layout.tsx` - Tab navigation
2. `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx` - Metrics placeholder

### Modified:

1. `apps/diagnostic-center/components/dashboard/role-nav-config.ts` - Simplified navigation
2. `apps/diagnostic-center/app/dashboard/home-collection/page.tsx` - Removed header/padding
3. `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx` - Removed header/padding
4. `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx` - Removed header/padding

### Already Existing:

1. `apps/diagnostic-center/app/dashboard/home-collection/page.tsx` - Booking interface ✅
2. `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx` - Operations dashboard ✅
3. `apps/diagnostic-center/app/phlebotomist/route/page.tsx` - Phlebotomist route view ✅
4. `apps/diagnostic-center/components/home-collection/route-management-modal.tsx` - Route modal ✅

## Verification

To verify the tabbed interface is working:

```bash
# Start the dev server
cd apps/diagnostic-center
npm run dev

# Test URLs:
# http://localhost:3000/dashboard/home-collection (booking tab - default)
# http://localhost:3000/dashboard/home-collection/operations (operations tab)
# http://localhost:3000/dashboard/home-collection/metrics (metrics tab - coming soon)
# http://localhost:3000/phlebotomist/route (phlebotomist route)
```

## Design Rationale

We chose **Option 1: Tabs** from `UI_STRUCTURE.md` because:

1. **Unified Experience:** All home collection workflows in one place
2. **Clear Context:** Users know they're in "Home Collection" section
3. **Easy Navigation:** One click to switch between booking and operations
4. **Scalable:** Easy to add more tabs (metrics, reports, settings)
5. **Modern UX:** Follows common patterns (Gmail, GitHub, etc.)
6. **Cleaner Sidebar:** Reduces menu clutter

## Notes

- The tabbed interface provides a cohesive experience for home collection workflows
- Phlebotomist layout remains separate and mobile-optimized
- Metrics tab is disabled with "Coming Soon" label
- All existing pages work seamlessly with the new tab navigation
- Navigation automatically filters based on user role
