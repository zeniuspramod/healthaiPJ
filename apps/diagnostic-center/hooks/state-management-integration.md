# State Management Integration Guide

## Overview

This guide explains how the shared state management hooks integrate with the home collection slots multi-view interface.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    HomeCollectionTab                         │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │           useViewState Hook                         │    │
│  │                                                     │    │
│  │  ┌──────────────────┐  ┌──────────────────────┐  │    │
│  │  │ useViewPreference│  │  useFilterState      │  │    │
│  │  │                  │  │                      │  │    │
│  │  │ - mode           │  │ - date               │  │    │
│  │  │ - localStorage   │  │ - areas              │  │    │
│  │  │   persistence    │  │ - pincodes           │  │    │
│  │  │                  │  │ - timeWindows        │  │    │
│  │  └──────────────────┘  │ - statuses           │  │    │
│  │                        │ - capacityThreshold  │  │    │
│  │                        └──────────────────────┘  │    │
│  │                                                   │    │
│  │  Additional State:                               │    │
│  │  - selectedSlots: string[]                       │    │
│  │  - loading: boolean                              │    │
│  │  - data: HomeCollectionSlot[]                    │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │              Component Tree                         │    │
│  │                                                     │    │
│  │  ViewModeSelector ──> uses: mode, setMode         │    │
│  │  FilterPanel ──────> uses: filters, setFilters    │    │
│  │  BulkOperations ───> uses: selectedSlots          │    │
│  │  ListView ─────────> uses: data, selectedSlots    │    │
│  │  GridView ─────────> uses: data                   │    │
│  │  HeatMapView ──────> uses: data                   │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Initial Load

```
User opens page
    ↓
useViewState initializes
    ↓
useViewPreference loads from localStorage → mode = 'list' (or saved preference)
useFilterState initializes → filters = { date: today, ... }
    ↓
Component calls refreshData()
    ↓
API call: GET /api/home-collection/slots?date=2024-01-15
    ↓
Data cached in state.data
    ↓
View renders with cached data
```

### 2. View Mode Switch (NO API CALL)

```
User clicks Grid View button
    ↓
actions.setMode('grid')
    ↓
useViewPreference updates:
  - state.mode = 'grid'
  - localStorage.setItem('homeCollectionView_preference', ...)
    ↓
Component re-renders
    ↓
GridView renders using CACHED state.data (NO API CALL)
```

**CRITICAL**: View switches do NOT trigger API calls. The cached data is reused.

### 3. Filter Change (API CALL)

```
User applies new filters
    ↓
actions.setFilters(newFilters)
    ↓
useFilterState updates:
  - state.filters = newFilters
    ↓
Component calls actions.refreshData()
    ↓
API call: GET /api/home-collection/slots?date=2024-01-15&areas=area1,area2&...
    ↓
New data cached in state.data
    ↓
View re-renders with new data
```

### 4. Bulk Operation (API CALL)

```
User selects slots and performs bulk update
    ↓
API call: PATCH /api/home-collection/slots/bulk-update
    ↓
Operation completes successfully
    ↓
Component calls actions.refreshData()
    ↓
API call: GET /api/home-collection/slots?... (with current filters)
    ↓
Updated data cached in state.data
    ↓
View re-renders with updated data
    ↓
actions.clearSelection() (automatic in refreshData)
```

### 5. Export (NO API CALL)

```
User clicks Export button
    ↓
Export function uses CACHED state.data
    ↓
CSV generated client-side
    ↓
Browser download triggered
```

**CRITICAL**: Export does NOT trigger an API call. It uses the cached data.

## State Persistence

### What is Persisted

| State          | Storage         | Persistence     | Reason                         |
| -------------- | --------------- | --------------- | ------------------------------ |
| View Mode      | localStorage    | Across sessions | User preference should persist |
| Filter State   | Component state | Session only    | Fresh start on page reload     |
| Selected Slots | Component state | Session only    | Selections are temporary       |
| Loading State  | Component state | Session only    | Transient UI state             |
| Data Cache     | Component state | Session only    | Data may be stale              |

### Why Filter State is NOT Persisted

Filter state is intentionally NOT persisted to localStorage because:

1. **Data Freshness**: Filters applied yesterday may not be relevant today
2. **User Expectations**: Users expect a clean slate when returning to the page
3. **Complexity**: Persisting filters adds complexity without clear benefit
4. **Performance**: Loading with complex filters on page load may be slow

However, filter state IS maintained when switching between views within the same session, which is the critical requirement (Requirement 5.1).

## Integration with Existing Components

### ViewModeSelector

```tsx
// Already implemented in task 3.1
import { ViewModeSelector } from "@/components/capacity/view-mode-selector";

function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  return (
    <ViewModeSelector currentMode={state.mode} onModeChange={actions.setMode} />
  );
}
```

### FilterPanel

```tsx
// Already implemented in task 3.3
import { FilterPanel } from "@/components/capacity/filter-panel";

function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  const handleFilterChange = async (newFilters: FilterState) => {
    actions.setFilters(newFilters);
    await actions.refreshData();
  };

  return (
    <FilterPanel
      filters={state.filters}
      onFilterChange={handleFilterChange}
      areas={availableAreas}
      availableTimeWindows={timeWindows}
    />
  );
}
```

### ListView (To be implemented in task 4.1)

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  return (
    <ListView
      slots={state.data}
      selectedSlots={state.selectedSlots}
      onSlotSelect={actions.toggleSlotSelection}
      onSlotClick={(slot) => {
        // Open detail modal
      }}
    />
  );
}
```

### GridView (To be implemented in task 5.1)

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  // Extract unique areas and time windows from data
  const areas = useMemo(
    () => [...new Set(state.data.map((s) => s.areaName))],
    [state.data],
  );

  const timeWindows = useMemo(
    () => [...new Set(state.data.map((s) => s.timeWindow))],
    [state.data],
  );

  return (
    <GridView
      slots={state.data}
      areas={areas}
      timeWindows={timeWindows}
      compactMode={false}
      onCellClick={(slot) => {
        // Open detail modal
      }}
    />
  );
}
```

### HeatMapView (To be implemented in task 6.1)

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  const areas = useMemo(
    () => [...new Set(state.data.map((s) => s.areaName))],
    [state.data],
  );

  return (
    <HeatMapView
      slots={state.data}
      areas={areas}
      onCellHover={(data) => {
        // Show tooltip
      }}
    />
  );
}
```

## API Call Optimization

### API Call Matrix

| Action                   | API Call? | Reason                           |
| ------------------------ | --------- | -------------------------------- |
| Initial page load        | ✅ YES    | Need to fetch initial data       |
| Switch to Grid View      | ❌ NO     | Reuse cached data                |
| Switch to Heat Map View  | ❌ NO     | Reuse cached data                |
| Switch back to List View | ❌ NO     | Reuse cached data                |
| Apply date filter        | ✅ YES    | Need new data for different date |
| Apply area filter        | ✅ YES    | Need filtered data               |
| Clear all filters        | ✅ YES    | Need unfiltered data             |
| Select slots             | ❌ NO     | Client-side state only           |
| Bulk generate slots      | ✅ YES    | Server operation + refresh       |
| Bulk update capacity     | ✅ YES    | Server operation + refresh       |
| Export to CSV            | ❌ NO     | Use cached data                  |
| Sort slots               | ❌ NO     | Sort cached data client-side     |
| Group slots              | ❌ NO     | Group cached data client-side    |

### Implementation Example

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  // ✅ GOOD: Switch views without API call
  const handleViewSwitch = (mode: ViewMode) => {
    actions.setMode(mode); // No API call
  };

  // ✅ GOOD: Apply filters with single API call
  const handleFilterChange = async (newFilters: FilterState) => {
    actions.setFilters(newFilters);
    await actions.refreshData(); // Single API call
  };

  // ✅ GOOD: Export without API call
  const handleExport = () => {
    const csv = generateCSV(state.data); // Use cached data
    downloadCSV(csv);
  };

  // ✅ GOOD: Bulk operation with refresh
  const handleBulkUpdate = async () => {
    await bulkUpdateAPI(state.selectedSlots);
    await actions.refreshData(); // Refresh after operation
  };

  return (
    <div>
      <ViewModeSelector
        currentMode={state.mode}
        onModeChange={handleViewSwitch}
      />

      <FilterPanel
        filters={state.filters}
        onFilterChange={handleFilterChange}
      />

      <Button onClick={handleExport}>Export</Button>
      <Button onClick={handleBulkUpdate}>Update Selected</Button>

      {state.mode === "list" && <ListView data={state.data} />}
      {state.mode === "grid" && <GridView data={state.data} />}
      {state.mode === "heatmap" && <HeatMapView data={state.data} />}
    </div>
  );
}
```

## Error Handling

### Network Errors

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);
  const [error, setError] = useState<string | null>(null);

  const handleRefresh = async () => {
    try {
      setError(null);
      await actions.refreshData();
    } catch (err) {
      setError("Failed to load slots. Please try again.");
      console.error("Refresh error:", err);
    }
  };

  return (
    <div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
          <Button onClick={handleRefresh}>Retry</Button>
        </Alert>
      )}

      {/* Rest of UI */}
    </div>
  );
}
```

### Validation Errors

```tsx
function FilterPanel({ filters, setFilters }) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleCapacityThresholdChange = (value: string) => {
    const numValue = Number(value);

    if (numValue < 0 || numValue > 100) {
      setValidationError("Capacity threshold must be between 0 and 100");
      return;
    }

    setValidationError(null);
    setFilters({
      ...filters,
      capacityThreshold: {
        operator: "gte",
        value: numValue,
      },
    });
  };

  return (
    <div>
      <Input
        type="number"
        onChange={(e) => handleCapacityThresholdChange(e.target.value)}
      />
      {validationError && (
        <p className="text-sm text-destructive">{validationError}</p>
      )}
    </div>
  );
}
```

## Testing Considerations

### Unit Tests

```tsx
import { renderHook, act } from "@testing-library/react";
import { useViewState } from "./use-view-state";

describe("useViewState", () => {
  it("should maintain filter state when switching views", async () => {
    const mockFetch = jest.fn().mockResolvedValue([]);
    const { result } = renderHook(() => useViewState(mockFetch));

    // Apply filters
    act(() => {
      result.current.actions.setFilters({
        date: "2024-01-15",
        areas: ["area1"],
        pincodes: [],
        timeWindows: ["09:00-11:00"],
        statuses: ["available"],
      });
    });

    // Switch to grid view
    act(() => {
      result.current.actions.setMode("grid");
    });

    // Filters should be unchanged
    expect(result.current.state.filters.areas).toEqual(["area1"]);
    expect(result.current.state.filters.timeWindows).toEqual(["09:00-11:00"]);

    // No additional API call should be made
    expect(mockFetch).toHaveBeenCalledTimes(0);
  });
});
```

### Integration Tests

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import HomeCollectionTab from "./home-collection-tab";

describe("HomeCollectionTab", () => {
  it("should not call API when switching views", async () => {
    const mockFetch = jest.fn().mockResolvedValue([]);
    global.fetch = mockFetch;

    render(<HomeCollectionTab />);

    // Initial load
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Switch to grid view
    fireEvent.click(screen.getByLabelText("Grid View"));

    // No additional API call
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Switch to heat map view
    fireEvent.click(screen.getByLabelText("Heat Map View"));

    // Still no additional API call
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
```

## Summary

The shared state management system provides:

1. ✅ **View mode persistence** via localStorage
2. ✅ **Filter state persistence** across view switches (session-only)
3. ✅ **Data caching** to minimize API calls
4. ✅ **Selection management** for bulk operations
5. ✅ **Loading state** for consistent UX
6. ✅ **Optimized API calls** (only when necessary)

This architecture ensures a smooth, performant user experience while maintaining data consistency across all three view modes.
