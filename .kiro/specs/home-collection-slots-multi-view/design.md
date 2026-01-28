# Design Document: Home Collection Slots Multi-View

## Overview

This design implements a multi-view interface for managing home collection slots in the diagnostic center application. The solution addresses the scalability challenge of managing thousands of serviceable areas with multiple time slots by providing three distinct visualization modes: List View (enhanced with advanced filtering), Grid View (calendar-style matrix), and Heat Map View (density visualization).

The design follows a component-based architecture using React and TypeScript, **strictly using the shared @healthai/ui package** for all UI components. All components must follow the component-template.tsx, all API routes must follow api-template.ts, and all service methods must follow service-template.ts. The implementation prioritizes performance through virtual scrolling, lazy loading, and efficient data fetching strategies with **minimal API calls** (fetch once, reuse across views).

## Template Adherence (MANDATORY)

**CRITICAL RULES - MUST FOLLOW**:

1. **Component Template** (`documentation/templates/component-template.tsx`)
   - ✅ All React components MUST follow this exact structure
   - ✅ Use ONLY `@healthai/ui` components (Button, Card, Input, Dialog, etc.)
   - ❌ DO NOT create custom UI components
   - ❌ DO NOT duplicate UI logic
   - ✅ Import icons from `lucide-react`

2. **API Template** (`documentation/templates/api-template.ts`)
   - ✅ All API routes MUST follow this exact structure
   - ✅ Use `withRateLimit` with appropriate preset
   - ✅ Call service layer (NO raw DB queries)
   - ✅ Proper validation with Zod schemas
   - ✅ Proper error handling

3. **Service Template** (`documentation/templates/service-template.ts`)
   - ✅ All service methods MUST follow this exact structure
   - ✅ Use ONLY types from schema-types.ts
   - ❌ DO NOT invent new fields
   - ✅ Use transactions for multi-step operations
   - ✅ Proper JSDoc comments

4. **API Call Optimization**
   - ✅ Fetch data once, reuse across views
   - ✅ Call API only on filter changes
   - ❌ DO NOT call API on view switches
   - ❌ DO NOT call API for client-side operations (sort, group, export)

## Architecture

### Component Hierarchy

```
HomeCollectionTab (Enhanced)
├── ViewModeSelector
│   ├── ListViewButton
│   ├── GridViewButton
│   └── HeatMapViewButton
├── FilterPanel
│   ├── DatePicker
│   ├── AreaSearchAutocomplete
│   ├── PincodeSearch
│   ├── MultiSelectAreaFilter
│   ├── TimeWindowFilter
│   ├── StatusFilter
│   └── CapacityThresholdFilter
├── BulkOperationsToolbar
│   ├── GenerateSlotsButton
│   ├── UpdateCapacityButton
│   └── ExportButton
└── ViewContainer
    ├── ListView (Enhanced)
    │   ├── AreaGroupHeader (collapsible)
    │   └── SlotTableRow
    ├── GridView
    │   ├── GridHeader (time windows)
    │   ├── GridRow (per area)
    │   └── GridCell (slot indicator)
    └── HeatMapView
        ├── HeatMapHeader (time periods)
        ├── HeatMapRow (per area)
        └── HeatMapCell (density indicator)
```

### State Management

The component will use React hooks for state management:

```typescript
interface ViewState {
  mode: "list" | "grid" | "heatmap";
  filters: FilterState;
  selectedSlots: string[];
  loading: boolean;
  data: HomeCollectionSlot[];
}

interface FilterState {
  date: string;
  areas: string[];
  pincodes: string[];
  timeWindows: string[];
  statuses: ("available" | "partial" | "full")[];
  capacityThreshold?: {
    operator: "lt" | "lte" | "gt" | "gte";
    value: number;
  };
}
```

### Data Flow

**CRITICAL: Minimize API Calls**

1. **Initial Load**: Fetch slots for current date with default area set (top 50 areas by booking volume) - **ONE API CALL**
2. **Filter Application**: Send filter parameters to API, receive filtered dataset - **ONE API CALL per filter change**
3. **View Switch**: Transform existing data for new view mode - **NO API CALL** (reuse cached data)
4. **Bulk Operations**: Send operation request, refresh data on success - **ONE API CALL for operation + ONE for refresh**
5. **Export**: Generate CSV from current filtered dataset client-side - **NO API CALL** (use cached data)

**API Call Rules**:

- ✅ Call API on initial load
- ✅ Call API when filters change
- ✅ Call API for bulk operations
- ❌ DO NOT call API when switching views
- ❌ DO NOT call API for export (use client-side data)
- ❌ DO NOT call API for sorting/grouping (use client-side data)

## Components and Interfaces

### 1. ViewModeSelector Component

**Purpose**: Toggle between List, Grid, and Heat Map views

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Button`, `ToggleGroup` from `@healthai/ui`

**Interface**:

```typescript
interface ViewModeSelectorProps {
  currentMode: "list" | "grid" | "heatmap";
  onModeChange: (mode: "list" | "grid" | "heatmap") => void;
}
```

**Behavior**:

- Displays three icon buttons using `Button` from `@healthai/ui`
- Icons from `lucide-react`: List, Grid3x3, Activity
- Highlights currently active mode using variant="default" vs variant="outline"
- Persists selection to localStorage on change
- Accessible via keyboard (Tab + Enter/Space)

### 2. FilterPanel Component

**Purpose**: Provide comprehensive filtering controls across all views

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Input`, `Select`, `Checkbox`, `Label`, `Popover`, `Command` from `@healthai/ui`

**Interface**:

```typescript
interface FilterPanelProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  areas: ServiceableArea[];
  availableTimeWindows: string[];
}

interface ServiceableArea {
  id: string;
  areaName: string;
  pincode: string;
  isActive: boolean;
}
```

**Behavior**:

- Date picker using `Input` type="date" from `@healthai/ui`
- Area search uses `Command` component with autocomplete
- Pincode search using `Input` from `@healthai/ui`
- Multi-select area filter using `Popover` + `Command` with checkboxes
- Time window filter using `Checkbox` components
- Status filter using `Select` component
- Capacity threshold using `Select` + `Input` components

### 3. ListView Component (Enhanced)

**Purpose**: Display slots in grouped, collapsible table format

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Card`, `Table`, `Checkbox`, `Badge`, `Collapsible` from `@healthai/ui`

**Interface**:

```typescript
interface ListViewProps {
  slots: HomeCollectionSlot[];
  selectedSlots: string[];
  onSlotSelect: (slotIds: string[]) => void;
  onSlotClick: (slot: HomeCollectionSlot) => void;
}

interface HomeCollectionSlot {
  id: string;
  date: string;
  timeWindow: string;
  areaName: string;
  areaCode: string;
  maxCollections: number;
  bookedCount: number;
  isActive: boolean;
}
```

**Behavior**:

- Groups slots by area using `Collapsible` component
- Shows area name + pincode in header with slot count using `Badge`
- Each row uses `Table` components from `@healthai/ui`
- `Checkbox` for multi-select from `@healthai/ui`
- Virtual scrolling for performance (react-window)
- Expand/collapse all button using `Button` from `@healthai/ui`

### 4. GridView Component

**Purpose**: Display slots in calendar-style matrix

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Card`, `ScrollArea`, `Tooltip` from `@healthai/ui`

**Interface**:

```typescript
interface GridViewProps {
  slots: HomeCollectionSlot[];
  areas: string[];
  timeWindows: string[];
  compactMode: boolean;
  onCellClick: (slot: HomeCollectionSlot) => void;
}

interface GridCellData {
  slot: HomeCollectionSlot | null;
  bookingPercentage: number;
  color: "green" | "yellow" | "red" | "gray";
}
```

**Behavior**:

- Fixed left column for area names (sticky positioning with Tailwind)
- Scrollable columns using `ScrollArea` from `@healthai/ui`
- Cell colors using Tailwind classes: bg-green-100 (0-30%), bg-yellow-100 (31-80%), bg-red-100 (81-100%), bg-gray-100 (inactive)
- Cell displays booking count or "—" if no slot
- Click cell to open detail modal using `Dialog` from `@healthai/ui`
- Compact mode toggle using `Switch` from `@healthai/ui`
- Virtual scrolling for rows (react-window)

### 5. HeatMapView Component

**Purpose**: Display booking density across time periods

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Card`, `Tooltip`, `HoverCard` from `@healthai/ui`

**Interface**:

```typescript
interface HeatMapViewProps {
  slots: HomeCollectionSlot[];
  areas: string[];
  onCellHover: (data: HeatMapCellData) => void;
}

interface HeatMapCellData {
  area: string;
  timePeriod: "morning" | "afternoon" | "evening";
  averageBookingPercentage: number;
  slotCount: number;
  slots: HomeCollectionSlot[];
}

interface TimePeriod {
  name: string;
  label: string;
  timeRange: string;
  windows: string[];
}
```

**Behavior**:

- Three columns: Morning (06:00-12:00), Afternoon (12:00-17:00), Evening (17:00-21:00)
- Cell shading using Tailwind opacity classes: bg-blue-500/[0-100]
- Shading scale: 0% (bg-blue-500/0) → 100% (bg-blue-500/100)
- Hover shows `HoverCard` from `@healthai/ui` with details
- Fixed left column for area names
- Virtual scrolling for rows (react-window)

### 6. BulkOperationsToolbar Component

**Purpose**: Enable bulk actions on selected slots

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Button`, `Dialog`, `Input`, `Select`, `Badge` from `@healthai/ui`

**Interface**:

```typescript
interface BulkOperationsToolbarProps {
  selectedSlots: string[];
  onGenerateSlots: (
    areas: string[],
    date: string,
    timeWindows: string[],
  ) => Promise<void>;
  onUpdateCapacity: (slotIds: string[], newCapacity: number) => Promise<void>;
  onExport: () => void;
  disabled: boolean;
}
```

**Behavior**:

- Shows selected count using `Badge` from `@healthai/ui`
- Generate Slots: Opens `Dialog` with form controls
- Update Capacity: Opens `Dialog` with `Input` for number
- Export: Uses `Button` from `@healthai/ui`
- Disabled state using Button disabled prop
- Loading state using `Loader2` icon from lucide-react

### 7. SlotDetailModal Component

**Purpose**: Display and edit individual slot details

**Template**: Follow `component-template.tsx`

**UI Components**: Use `Dialog`, `Input`, `Label`, `Switch`, `Button` from `@healthai/ui`

**Interface**:

```typescript
interface SlotDetailModalProps {
  slot: HomeCollectionSlot | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (
    slotId: string,
    updates: Partial<HomeCollectionSlot>,
  ) => Promise<void>;
}
```

**Behavior**:

- Uses `Dialog` component from `@healthai/ui`
- Shows all slot fields using `Label` and read-only text
- Editable fields: maxCollections (`Input`), isActive (`Switch`)
- Save button using `Button` from `@healthai/ui`
- Cancel button closes without saving
- Validation: maxCollections must be >= bookedCount

## Data Models

### HomeCollectionSlot (Extended)

```typescript
interface HomeCollectionSlot {
  id: string;
  tenantId: string;

  // Coverage Area
  areaCode: string;
  areaName: string;

  // Time Window
  date: Date;
  timeWindow: string; // "09:00-11:00"

  // Capacity
  maxCollections: number;
  bookedCount: number;

  // Route Planning
  routeId?: string;
  phlebotomistId?: string;
  routeStatus: "pending" | "planned" | "in_progress" | "completed";

  // Estimated Timings
  estimatedStartTime?: Date;
  estimatedEndTime?: Date;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}
```

### ViewPreference (LocalStorage)

```typescript
interface ViewPreference {
  mode: "list" | "grid" | "heatmap";
  compactMode?: boolean;
  lastUpdated: string;
}

// Storage key: 'homeCollectionView_preference'
```

### FilterState (Session)

```typescript
interface FilterState {
  date: string; // ISO date string
  areas: string[]; // area IDs
  pincodes: string[]; // area codes
  timeWindows: string[]; // e.g., ["09:00-11:00", "11:00-13:00"]
  statuses: ("available" | "partial" | "full")[];
  capacityThreshold?: {
    operator: "lt" | "lte" | "gt" | "gte";
    value: number; // percentage
  };
}
```

## API Endpoints

### Existing Endpoints (No Changes Required)

The following endpoints already exist and will be used as-is:

1. **GET /api/home-collection/slots** - Already supports date and pincode filtering
2. **GET /api/serviceable-areas** - Already returns active areas

### New API Endpoints Required

The following new endpoints need to be created to support the multi-view functionality:

### GET /api/home-collection/slots (Enhanced)

**Purpose**: Enhance existing endpoint to support additional filters

**New Query Parameters** (add to existing):

```typescript
interface SlotQueryParams {
  date?: string; // ISO date (existing)
  pincode?: string; // area code (existing, rename from areaCode)
  areaIds?: string; // comma-separated area IDs (NEW)
  timeWindows?: string; // comma-separated time windows (NEW)
  status?: "available" | "partial" | "full"; // (NEW)
  capacityThreshold?: string; // e.g., "gte:50" (NEW)
}
```

**Response** (existing structure, no changes):

```typescript
// Returns: HomeCollectionSlot[]
```

**Implementation Notes**:

- Extend existing `/api/home-collection/slots/route.ts`
- **Follow api-template.ts strictly**
- Add new filter logic to `HomeCollectionService.findSlots()` method
- Status calculation: available (0-30%), partial (31-99%), full (100%)
- Capacity threshold format: "operator:value" (e.g., "gte:50", "lt:80")
- Use `withRateLimit` with `RateLimitPresets.general`

### POST /api/home-collection/slots/bulk-generate

**Purpose**: Create multiple slots at once for selected areas

**Request Body**:

```typescript
interface BulkGenerateRequest {
  areaIds: string[]; // ServiceableArea IDs
  date: string; // ISO date
  timeWindows: string[]; // e.g., ["09:00-11:00", "11:00-13:00"]
  maxCollections: number;
}
```

**Response**:

```typescript
interface BulkGenerateResponse {
  created: number;
  skipped: number; // already exist
  errors: Array<{ areaId: string; error: string }>;
}
```

**Implementation Notes**:

- Create new route: `/api/home-collection/slots/bulk-generate/route.ts`
- **Follow api-template.ts strictly**
- Use existing `HomeCollectionService.createSlots()` method
- Fetch area details from ServiceableArea table
- Handle duplicate slot errors gracefully (skip existing)
- Use `withRateLimit` with `RateLimitPresets.userManagement`

### PATCH /api/home-collection/slots/bulk-update

**Purpose**: Update capacity for multiple slots at once

**Request Body**:

```typescript
interface BulkUpdateRequest {
  slotIds: string[];
  updates: {
    maxCollections?: number;
    isActive?: boolean;
  };
}
```

**Response**:

```typescript
interface BulkUpdateResponse {
  updated: number;
  errors: Array<{ slotId: string; error: string }>;
}
```

**Implementation Notes**:

- Create new route: `/api/home-collection/slots/bulk-update/route.ts`
- **Follow api-template.ts strictly**
- Add new method to HomeCollectionService: `bulkUpdateSlots()`
- **Follow service-template.ts for the service method**
- Validate maxCollections >= bookedCount
- Use database transaction for atomicity
- Use `withRateLimit` with `RateLimitPresets.userManagement`

### Service Layer Changes

**Extend HomeCollectionService** with new methods:

**CRITICAL**: Follow `service-template.ts` strictly for all service methods

```typescript
// Add to packages/services/src/diagnostic/home-collection-service.ts

/**
 * Find slots with enhanced filtering
 * Follow service-template.ts structure
 */
static async findSlots(
  tenantId: string,
  filters: {
    date?: string;
    areaIds?: string[];
    pincodes?: string[];
    timeWindows?: string[];
    status?: 'available' | 'partial' | 'full';
    capacityThreshold?: { operator: string; value: number };
  }
): Promise<HomeCollectionSlot[]>

/**
 * Bulk update slots
 * Follow service-template.ts structure
 * Use transaction for atomicity
 */
static async bulkUpdateSlots(
  tenantId: string,
  slotIds: string[],
  updates: {
    maxCollections?: number;
    isActive?: boolean;
  }
): Promise<{ updated: number; errors: Array<{ slotId: string; error: string }> }>
```

Now I need to perform the prework analysis before writing the Correctness Properties section.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: View Mode Switching and Persistence

_For any_ view mode selection (list, grid, or heatmap), when a user switches to that view mode, the system should both display the selected view and persist the selection to localStorage.

**Validates: Requirements 1.2, 1.3**

### Property 2: Filter Application Consistency

_For any_ combination of filters (date, areas, pincodes, time windows, statuses, capacity threshold), when applied, the system should display only slots that match all active filter criteria.

**Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6, 2.7**

### Property 3: Slot Grouping in List View

_For any_ set of home collection slots, when displayed in List View, the slots should be grouped by serviceable area with each area appearing exactly once as a group header.

**Validates: Requirements 2.1**

### Property 4: Grid View Structure

_For any_ set of slots with N unique areas and M unique time windows, the Grid View should render exactly N rows (one per area) and M columns (one per time window).

**Validates: Requirements 3.1**

### Property 5: Heat Map Time Period Grouping

_For any_ set of time windows, the Heat Map View should correctly group them into three time periods: Morning (06:00-12:00), Afternoon (12:00-17:00), and Evening (17:00-21:00).

**Validates: Requirements 4.1, 4.4**

### Property 6: Booking Percentage Color Coding

_For any_ slot with a booking percentage, the system should apply the correct color code: Green (0-30%), Yellow (31-80%), Red (81-100%), or Gray (inactive).

**Validates: Requirements 3.2, 4.2**

### Property 7: Heat Map Average Calculation

_For any_ time period containing multiple time windows, the Heat Map View should calculate the average booking percentage as the mean of all slot booking percentages within that period.

**Validates: Requirements 4.5**

### Property 8: Filter State Persistence Across Views

_For any_ active filter state and any view mode switch, the filter state should remain unchanged and continue to be applied in the new view mode.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 9: Bulk Operation Execution

_For any_ set of selected slots and any bulk operation (generate, update capacity), the operation should be applied to all selected slots and the view should refresh to display the updated data.

**Validates: Requirements 6.2, 6.3, 6.4**

### Property 10: Bulk Operation Error Reporting

_For any_ bulk operation that encounters errors, the system should display an error message containing details of which specific operations failed.

**Validates: Requirements 6.5**

### Property 11: CSV Export Content

_For any_ set of visible slots based on current filters, the exported CSV should contain exactly those slots with all required columns: Date, Time Window, Area Name, Pincode, Max Capacity, Booked Count, Booking Percentage, Status.

**Validates: Requirements 7.1, 7.2**

### Property 12: API Call Optimization

_For any_ filter change, the system should make an API call with the filter parameters, and for any subsequent view mode switch without filter changes, the system should not make additional API calls.

**Validates: Requirements 8.3, 8.4**

### Property 13: Loading State Display

_For any_ data fetch operation, the system should display a loading indicator in the current view mode format until the data is loaded.

**Validates: Requirements 8.5**

### Property 14: Bulk Operations Button State

_For any_ selection state in List View, the bulk operation buttons should be enabled if and only if at least one slot is selected.

**Validates: Requirements 6.1**

### Property 15: Inactive Slot Visual Indicator

_For any_ inactive slot, the Grid View should display the cell with a distinct visual indicator (gray color) that differentiates it from active slots.

**Validates: Requirements 3.6**

### Property 16: Cell Interaction Handlers

_For any_ grid cell click or heat map cell hover, the system should display detailed slot information for that specific cell.

**Validates: Requirements 3.3, 4.3**

### Property 17: Keyboard Navigation Support

_For any_ keyboard event (Enter/Space on view toggle, arrow keys in grid), the system should respond with the appropriate navigation or action.

**Validates: Requirements 10.2, 10.5**

### Property 18: Accessibility Labels

_For any_ grid cell or heat map cell, the system should provide an aria-label attribute containing descriptive information about the slot (area, time, capacity).

**Validates: Requirements 10.4**

## Error Handling

### Client-Side Errors

1. **Invalid Filter Values**
   - Validation: Capacity threshold must be 0-100
   - Validation: Date must be valid ISO date string
   - Handling: Display inline error message, prevent filter application

2. **Empty Results**
   - Condition: No slots match current filters
   - Handling: Display "No slots found" message with suggestion to adjust filters

3. **LocalStorage Unavailable**
   - Condition: Browser blocks localStorage access
   - Handling: Fall back to session-only preference storage, log warning

4. **Invalid Slot Selection**
   - Condition: User attempts bulk operation on invalid slot IDs
   - Handling: Filter out invalid IDs, proceed with valid ones, show warning

### Server-Side Errors

1. **API Fetch Failure**
   - Condition: Network error or 500 response
   - Handling: Display error toast, retry button, maintain last known good state

2. **Bulk Operation Partial Failure**
   - Condition: Some operations succeed, some fail
   - Handling: Show success count + error details, refresh to show partial updates

3. **Unauthorized Access**
   - Condition: 401 response from API
   - Handling: Redirect to login page

4. **Rate Limiting**
   - Condition: 429 response from API
   - Handling: Display "Too many requests" message, disable actions for cooldown period

### Data Validation Errors

1. **Invalid Slot Data**
   - Condition: API returns slot with bookedCount > maxCollections
   - Handling: Log error, display slot with warning indicator, prevent editing

2. **Missing Required Fields**
   - Condition: Slot missing areaName or timeWindow
   - Handling: Log error, skip rendering that slot, show warning toast

3. **Date Parsing Errors**
   - Condition: Invalid date format from API
   - Handling: Log error, display "Invalid date" in UI, prevent interaction

## Testing Strategy

### Unit Testing

Unit tests will focus on specific examples, edge cases, and component behavior:

1. **Component Rendering**
   - ViewModeSelector renders three buttons
   - FilterPanel renders all filter controls
   - Empty state displays "No slots found" message
   - Loading state displays appropriate indicators

2. **Edge Cases**
   - No view preference in localStorage defaults to List View
   - Export button disabled when no slots visible
   - Compact mode toggle reduces cell size
   - Horizontal scrolling enabled when columns overflow

3. **Event Handlers**
   - View mode button click triggers mode change
   - Filter input triggers filter application
   - Cell click opens detail modal
   - Export button triggers CSV download

4. **Data Transformation**
   - Slots correctly grouped by area in List View
   - Grid cells correctly mapped to area/time coordinates
   - Time windows correctly grouped into periods for Heat Map
   - Booking percentage correctly calculated

5. **Error Handling**
   - Invalid filter values show error messages
   - API errors display error toast
   - Partial bulk operation failures show detailed errors

### Property-Based Testing

Property tests will verify universal properties across all inputs using a property-based testing library (fast-check for TypeScript):

**Configuration**: Each property test will run a minimum of 100 iterations with randomized inputs.

**Test Tagging**: Each test will include a comment tag referencing the design property:

```typescript
// Feature: home-collection-slots-multi-view, Property 1: View Mode Switching and Persistence
```

1. **Property 1 Test: View Mode Switching and Persistence**
   - Generate: Random view mode selections
   - Action: Switch to view mode
   - Assert: View displays correctly AND localStorage contains preference

2. **Property 2 Test: Filter Application Consistency**
   - Generate: Random filter combinations (dates, areas, pincodes, time windows, statuses, thresholds)
   - Action: Apply filters
   - Assert: All displayed slots match ALL active filter criteria

3. **Property 3 Test: Slot Grouping in List View**
   - Generate: Random sets of slots with various areas
   - Action: Render List View
   - Assert: Each area appears exactly once as group header, all slots under correct area

4. **Property 4 Test: Grid View Structure**
   - Generate: Random sets of slots with N areas and M time windows
   - Action: Render Grid View
   - Assert: Grid has exactly N rows and M columns

5. **Property 5 Test: Heat Map Time Period Grouping**
   - Generate: Random sets of time windows
   - Action: Render Heat Map View
   - Assert: All windows correctly grouped into Morning/Afternoon/Evening

6. **Property 6 Test: Booking Percentage Color Coding**
   - Generate: Random booking percentages (0-100) and active/inactive states
   - Action: Render cell
   - Assert: Color matches percentage range (Green/Yellow/Red/Gray)

7. **Property 7 Test: Heat Map Average Calculation**
   - Generate: Random sets of slots within same time period
   - Action: Calculate average for heat map cell
   - Assert: Average equals mean of all slot booking percentages

8. **Property 8 Test: Filter State Persistence Across Views**
   - Generate: Random filter state and view mode switches
   - Action: Apply filters, switch views
   - Assert: Filter state unchanged, same slots visible in new view

9. **Property 9 Test: Bulk Operation Execution**
   - Generate: Random sets of slot selections and operation types
   - Action: Execute bulk operation
   - Assert: All selected slots updated, view refreshed

10. **Property 10 Test: Bulk Operation Error Reporting**
    - Generate: Random bulk operations with some designed to fail
    - Action: Execute operation
    - Assert: Error message contains details of failed operations

11. **Property 11 Test: CSV Export Content**
    - Generate: Random filter states and slot sets
    - Action: Export CSV
    - Assert: CSV contains exactly visible slots with all required columns

12. **Property 12 Test: API Call Optimization**
    - Generate: Random filter changes and view switches
    - Action: Apply filters, switch views
    - Assert: API called on filter change, NOT called on view switch

13. **Property 13 Test: Loading State Display**
    - Generate: Random data fetch scenarios
    - Action: Trigger data fetch
    - Assert: Loading indicator visible during fetch, hidden after

14. **Property 14 Test: Bulk Operations Button State**
    - Generate: Random slot selection states (0, 1, multiple slots)
    - Action: Update selection
    - Assert: Buttons enabled iff at least one slot selected

15. **Property 15 Test: Inactive Slot Visual Indicator**
    - Generate: Random slots with isActive true/false
    - Action: Render Grid View
    - Assert: Inactive slots have gray color indicator

16. **Property 16 Test: Cell Interaction Handlers**
    - Generate: Random cell selections (grid/heat map)
    - Action: Click/hover cell
    - Assert: Detail information displayed for correct slot

17. **Property 17 Test: Keyboard Navigation Support**
    - Generate: Random keyboard events (Enter/Space/Arrow keys)
    - Action: Trigger keyboard event
    - Assert: Appropriate navigation or action occurs

18. **Property 18 Test: Accessibility Labels**
    - Generate: Random slots
    - Action: Render grid/heat map cells
    - Assert: Each cell has aria-label with area, time, capacity info

### Integration Testing

Integration tests will verify end-to-end workflows:

1. **Complete Filter Workflow**
   - Load page → Apply multiple filters → Switch views → Verify consistent results

2. **Bulk Operations Workflow**
   - Select slots → Generate new slots → Verify creation → Update capacity → Verify updates

3. **Export Workflow**
   - Apply filters → Export CSV → Verify file content matches visible slots

4. **View Preference Workflow**
   - Switch to Grid View → Reload page → Verify Grid View restored

5. **Error Recovery Workflow**
   - Trigger API error → Verify error display → Retry → Verify success

### Performance Testing

Performance tests will verify scalability:

1. **Large Dataset Rendering**
   - Load 1000+ slots → Verify render time < 2 seconds
   - Verify virtual scrolling renders only visible rows

2. **Filter Performance**
   - Apply complex filters to 1000+ slots → Verify response time < 500ms

3. **View Switch Performance**
   - Switch between views with 1000+ slots → Verify transition < 300ms

4. **Export Performance**
   - Export 1000+ slots to CSV → Verify generation time < 3 seconds

### Testing Tools

- **Unit Testing**: Vitest + React Testing Library
- **Property-Based Testing**: fast-check
- **Integration Testing**: Playwright or Cypress
- **Performance Testing**: Lighthouse + Custom metrics
- **Accessibility Testing**: axe-core + manual testing
