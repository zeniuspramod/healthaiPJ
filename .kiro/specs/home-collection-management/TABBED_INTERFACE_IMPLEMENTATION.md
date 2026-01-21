# Tabbed Interface Implementation - Home Collection

## Overview

Implemented a unified tabbed interface for the Home Collection section following **Option 1** from `UI_STRUCTURE.md`.

## What Was Built

### 1. Tab Navigation Layout

**File:** `apps/diagnostic-center/app/dashboard/home-collection/layout.tsx`

A Next.js layout component that wraps all home collection pages with tab navigation, following the same pattern as the Capacity Management page.

**Features:**

- Uses shadcn Tabs component (TabsList, TabsTrigger, TabsContent)
- Header with title and description at the top
- Two tabs: Operations, Metrics
- Active tab highlighting
- Programmatic navigation with Next.js router
- Accessible with ARIA labels
- Responsive design

**Technical Details:**

```typescript
- Uses shadcn Tabs component from @healthai/ui
- useRouter() hook for programmatic navigation
- useState() for active tab state management
- Client component ("use client")
- Matches pattern from apps/diagnostic-center/app/dashboard/settings/capacity/page.tsx
```

### 2. Metrics Dashboard Page

**File:** `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

A complete analytics dashboard showing collection efficiency metrics.

**Features:**

- KPI cards (Total Collections, Completed, Cancelled, Avg per Route)
- Status breakdown chart
- Phlebotomist performance table
- Area breakdown table
- Date range filters
- CSV export functionality

### 3. Updated Child Pages

**Files:**

- `apps/diagnostic-center/app/dashboard/home-collection/page.tsx` (redirect to operations)
- `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`
- `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

Removed headers and padding from child pages since the layout now provides them.

**Changes:**

- Removed page-level headers (title and description)
- Removed outer padding (p-8)
- Content now renders directly within TabsContent

## User Experience

### Navigation Flow

```
User clicks "Home Collection" in sidebar
    ↓
Lands on /dashboard/home-collection/operations (Operations tab)
    ↓
Sees two tabs at top: [Operations] [Metrics]
    ↓
Can switch between tabs with one click
```

### Tab Behavior

| Tab            | URL                                     | Status    | Purpose                     |
| -------------- | --------------------------------------- | --------- | --------------------------- |
| **Operations** | `/dashboard/home-collection/operations` | ✅ Active | Manage appointments, routes |
| **Metrics**    | `/dashboard/home-collection/metrics`    | ✅ Active | View analytics              |

**Note:** For booking new home collection appointments, users should use the main "Book Appointment" button on the Dashboard, which opens the integrated booking modal.

## Benefits

### Before Implementation

```
Sidebar Menu:
├── Book Home Collection
└── Home Collection Ops
```

**Issues:**

- Two separate menu items
- Unclear relationship
- Menu clutter

### After Implementation

```
Sidebar Menu:
└── Home Collection
    └── [Operations] [Metrics]

Dashboard:
└── Book Appointment (opens modal with home collection option)
```

**Benefits:**

- ✅ Single entry point for operations
- ✅ Clear context
- ✅ Easy task switching
- ✅ Cleaner sidebar
- ✅ Centralized booking via Dashboard
- ✅ Scalable (easy to add more tabs)

## Technical Implementation

### Layout Pattern

```typescript
// apps/diagnostic-center/app/dashboard/home-collection/layout.tsx
export default function HomeCollectionLayout({ children }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("operations")

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    // Navigate programmatically
    router.push(`/dashboard/home-collection/${value}`)
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div>
        <h1>Home Collection</h1>
        <p>Manage home sample collection operations and track performance</p>
      </div>

      {/* Tabs Component */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {children}
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

### Route Structure

```
/dashboard/home-collection/
├── layout.tsx          ← Tab navigation wrapper
├── page.tsx            ← Redirects to operations
├── operations/
│   └── page.tsx        ← Operations tab (default)
└── metrics/
    └── page.tsx        ← Metrics tab
```

### Active Tab Detection

```typescript
const getActiveTab = () => {
  if (pathname === "/dashboard/home-collection/metrics") return "metrics";
  return "operations";
};

const [activeTab, setActiveTab] = useState(getActiveTab());
```

### Navigation Pattern

The layout uses shadcn Tabs component which provides:

- Built-in accessibility (ARIA labels, keyboard navigation)
- Consistent styling with other dashboard pages
- Smooth transitions between tabs
- Disabled state support

## Testing

### Manual Testing Steps

1. **Navigate to Home Collection**

   ```
   Login → Sidebar → Patient Care → Home Collection
   ```

   Expected: See tabs at top, Book Appointment tab active

2. **Switch to Operations Tab**

   ```
   Click "Operations" tab
   ```

   Expected: URL changes to /operations, tab highlighted, operations dashboard shown

3. **Try Metrics Tab**

   ```
   Click "Metrics" tab
   ```

   Expected: URL changes to /metrics, coming soon message shown

4. **Test Direct URLs**
   ```
   Navigate directly to:
   - /dashboard/home-collection
   - /dashboard/home-collection/operations
   - /dashboard/home-collection/metrics
   ```
   Expected: Correct tab highlighted, correct content shown

### Automated Testing (Future)

```typescript
// Test tab navigation
describe("Home Collection Tabs", () => {
  it("should highlight active tab", () => {
    // Test implementation
  });

  it("should navigate between tabs", () => {
    // Test implementation
  });

  it("should disable metrics tab", () => {
    // Test implementation
  });
});
```

## Future Enhancements

### 1. Metrics Dashboard (Task 14.1)

When implementing metrics:

- Remove `disabled: true` from tab config
- Implement analytics in metrics/page.tsx
- Add real-time data fetching
- Add charts and visualizations

### 2. Additional Tabs (Optional)

Could add more tabs:

- **Reports** - Generate reports
- **Settings** - Home collection settings
- **History** - Audit trail

### 3. Tab Badges (Optional)

Show counts on tabs:

```
[Book Appointment] [Operations (12)] [Metrics]
                    ↑ pending count
```

### 4. Keyboard Navigation

Add keyboard shortcuts:

- `Ctrl+1` → Book Appointment
- `Ctrl+2` → Operations
- `Ctrl+3` → Metrics

## Files Created/Modified

### Created (2 files)

1. `apps/diagnostic-center/app/dashboard/home-collection/layout.tsx`
2. `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

### Modified (4 files)

1. `apps/diagnostic-center/components/dashboard/role-nav-config.ts`
2. `apps/diagnostic-center/app/dashboard/home-collection/page.tsx`
3. `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`
4. `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

### Documentation Updated (2 files)

1. `.kiro/specs/home-collection-management/NAVIGATION_INTEGRATION.md`
2. `.kiro/specs/home-collection-management/TABBED_INTERFACE_IMPLEMENTATION.md`

## Verification Checklist

- [x] Layout component created
- [x] Metrics placeholder created
- [x] Navigation config updated
- [x] Operations page cleaned up
- [x] Documentation updated
- [x] No TypeScript errors
- [x] Follows UI_STRUCTURE.md spec
- [x] Accessible (ARIA labels)
- [x] Responsive design
- [x] Consistent styling

## Notes

- Implementation follows the same pattern as Capacity Management page
- Uses shadcn Tabs component for consistency
- Header and tabs are in the layout, content is in child pages
- Child pages no longer have their own headers or padding
- All existing functionality preserved
- No breaking changes to existing pages
- Matches the design pattern used throughout the application

## Related Documentation

- `UI_STRUCTURE.md` - Original design spec
- `NAVIGATION_INTEGRATION.md` - Navigation details
- `tasks.md` - Task 9.2 (completed)
