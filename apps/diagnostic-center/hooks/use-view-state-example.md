# useViewState Hook - Usage Examples

## Overview

The `useViewState` hook provides comprehensive state management for the home collection slots multi-view interface. It combines view mode preference, filter state, and data management into a single cohesive solution.

## Key Features

1. **View Mode Management**: Persists view mode preference to localStorage
2. **Filter State Persistence**: Maintains filters when switching between views
3. **Data Caching**: Reuses cached data across view switches (NO API calls on view switch)
4. **Selection Management**: Tracks selected slots for bulk operations
5. **Loading State**: Manages loading indicators consistently

## Basic Usage

```tsx
import { useViewState } from "@/hooks/use-view-state";
import { FilterState } from "@/hooks/use-filter-state";

function HomeCollectionTab() {
  // Define data refresh callback
  const fetchSlots = async (filters: FilterState) => {
    const queryParams = new URLSearchParams({
      date: filters.date,
      areaIds: filters.areas.join(","),
      pincodes: filters.pincodes.join(","),
      timeWindows: filters.timeWindows.join(","),
      status: filters.statuses.join(","),
      capacityThreshold: filters.capacityThreshold
        ? `${filters.capacityThreshold.operator}:${filters.capacityThreshold.value}`
        : "",
    });

    const response = await fetch(`/api/home-collection/slots?${queryParams}`);
    if (!response.ok) throw new Error("Failed to fetch slots");
    return response.json();
  };

  // Initialize hook
  const { state, actions } = useViewState(fetchSlots);

  return (
    <div>
      <ViewModeSelector
        currentMode={state.mode}
        onModeChange={actions.setMode}
      />

      <FilterPanel
        filters={state.filters}
        onFilterChange={actions.setFilters}
      />

      {state.loading && <LoadingSpinner />}

      {state.mode === "list" && <ListView data={state.data} />}
      {state.mode === "grid" && <GridView data={state.data} />}
      {state.mode === "heatmap" && <HeatMapView data={state.data} />}
    </div>
  );
}
```

## View Mode Switching

```tsx
function ViewModeSelector({ currentMode, onModeChange }) {
  return (
    <div>
      <Button
        variant={currentMode === "list" ? "default" : "outline"}
        onClick={() => onModeChange("list")}
      >
        <List className="h-4 w-4" />
      </Button>

      <Button
        variant={currentMode === "grid" ? "default" : "outline"}
        onClick={() => onModeChange("grid")}
      >
        <Grid3x3 className="h-4 w-4" />
      </Button>

      <Button
        variant={currentMode === "heatmap" ? "default" : "outline"}
        onClick={() => onModeChange("heatmap")}
      >
        <Activity className="h-4 w-4" />
      </Button>
    </div>
  );
}
```

**CRITICAL**: When switching views, the hook automatically:

- Updates the view mode in state
- Persists the preference to localStorage
- **DOES NOT** trigger an API call (reuses cached data)

## Filter Management

### Updating Individual Filters

```tsx
function DateFilter({ filters, updateFilter }) {
  return (
    <Input
      type="date"
      value={filters.date}
      onChange={(e) => updateFilter("date", e.target.value)}
    />
  );
}
```

### Updating Multiple Filters at Once

```tsx
function QuickFilters({ setFilters, filters }) {
  const applyMorningFilter = () => {
    setFilters({
      ...filters,
      timeWindows: ["06:00-08:00", "08:00-10:00", "10:00-12:00"],
      statuses: ["available"],
    });
  };

  return (
    <Button onClick={applyMorningFilter}>Show Available Morning Slots</Button>
  );
}
```

### Clearing All Filters

```tsx
function FilterPanel({ filters, clearFilters, hasActiveFilters }) {
  return (
    <div>
      {/* Filter controls */}

      {hasActiveFilters() && (
        <Button onClick={clearFilters}>Clear All Filters</Button>
      )}
    </div>
  );
}
```

## Data Refresh

### When to Call refreshData()

**CALL refreshData() when:**

1. ✅ Filters change (user applies new filters)
2. ✅ Bulk operations complete (data has been modified)
3. ✅ Initial page load (fetch initial data)

**DO NOT call refreshData() when:**

1. ❌ Switching between views (reuse cached data)
2. ❌ Sorting data (sort client-side)
3. ❌ Grouping data (group client-side)
4. ❌ Exporting data (use cached data)

### Example: Refresh on Filter Change

```tsx
function FilterPanel({ filters, setFilters, refreshData }) {
  const handleApplyFilters = async (newFilters: FilterState) => {
    // Update filters
    setFilters(newFilters);

    // Trigger data refresh with new filters
    try {
      await refreshData();
    } catch (error) {
      toast.error("Failed to load slots");
    }
  };

  return (
    <div>
      {/* Filter controls */}
      <Button onClick={() => handleApplyFilters(newFilters)}>
        Apply Filters
      </Button>
    </div>
  );
}
```

### Example: Refresh After Bulk Operation

```tsx
function BulkOperationsToolbar({ selectedSlots, refreshData }) {
  const handleBulkUpdate = async () => {
    try {
      // Perform bulk operation
      await fetch("/api/home-collection/slots/bulk-update", {
        method: "PATCH",
        body: JSON.stringify({
          slotIds: selectedSlots,
          updates: { maxCollections: 50 },
        }),
      });

      // Refresh data to show updates
      await refreshData();

      toast.success("Slots updated successfully");
    } catch (error) {
      toast.error("Failed to update slots");
    }
  };

  return <Button onClick={handleBulkUpdate}>Update Capacity</Button>;
}
```

## Selection Management

### Single Selection Toggle

```tsx
function SlotRow({ slot, isSelected, toggleSelection }) {
  return (
    <tr>
      <td>
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => toggleSelection(slot.id)}
        />
      </td>
      <td>{slot.areaName}</td>
      <td>{slot.timeWindow}</td>
    </tr>
  );
}

// Usage
function ListView({ data, selectedSlots, toggleSlotSelection }) {
  return (
    <table>
      <tbody>
        {data.map((slot) => (
          <SlotRow
            key={slot.id}
            slot={slot}
            isSelected={selectedSlots.includes(slot.id)}
            toggleSelection={toggleSlotSelection}
          />
        ))}
      </tbody>
    </table>
  );
}
```

### Select All / Clear Selection

```tsx
function SelectionControls({
  selectedSlots,
  selectAllSlots,
  clearSelection,
  totalSlots,
}) {
  const allSelected = selectedSlots.length === totalSlots;
  const someSelected = selectedSlots.length > 0 && !allSelected;

  return (
    <div>
      <Checkbox
        checked={allSelected}
        indeterminate={someSelected}
        onCheckedChange={(checked) => {
          if (checked) {
            selectAllSlots();
          } else {
            clearSelection();
          }
        }}
      />

      <span>
        {selectedSlots.length} of {totalSlots} selected
      </span>

      {selectedSlots.length > 0 && (
        <Button onClick={clearSelection}>Clear Selection</Button>
      )}
    </div>
  );
}
```

## Loading State Management

```tsx
function HomeCollectionTab() {
  const { state, actions } = useViewState(fetchSlots);

  // Manual loading control (if needed)
  const handleManualRefresh = async () => {
    actions.setLoading(true);
    try {
      // Perform some operation
      await someAsyncOperation();
    } finally {
      actions.setLoading(false);
    }
  };

  return (
    <div>
      {state.loading ? <LoadingSpinner /> : <DataView data={state.data} />}
    </div>
  );
}
```

## Complete Example

```tsx
import { useViewState } from "@/hooks/use-view-state";
import { FilterState } from "@/hooks/use-filter-state";
import { useEffect } from "react";

function HomeCollectionTab() {
  // Initialize state management
  const { state, actions } = useViewState(async (filters: FilterState) => {
    const queryParams = new URLSearchParams();

    if (filters.date) queryParams.set("date", filters.date);
    if (filters.areas.length > 0)
      queryParams.set("areaIds", filters.areas.join(","));
    if (filters.pincodes.length > 0)
      queryParams.set("pincodes", filters.pincodes.join(","));
    if (filters.timeWindows.length > 0)
      queryParams.set("timeWindows", filters.timeWindows.join(","));
    if (filters.statuses.length > 0)
      queryParams.set("status", filters.statuses.join(","));
    if (filters.capacityThreshold) {
      queryParams.set(
        "capacityThreshold",
        `${filters.capacityThreshold.operator}:${filters.capacityThreshold.value}`,
      );
    }

    const response = await fetch(`/api/home-collection/slots?${queryParams}`);
    if (!response.ok) throw new Error("Failed to fetch slots");
    return response.json();
  });

  // Load initial data on mount
  useEffect(() => {
    actions.refreshData();
  }, []);

  // Refresh data when filters change
  const handleFilterChange = async (newFilters: FilterState) => {
    actions.setFilters(newFilters);
    await actions.refreshData();
  };

  return (
    <div className="space-y-4">
      {/* View Mode Selector */}
      <ViewModeSelector
        currentMode={state.mode}
        onModeChange={actions.setMode}
      />

      {/* Filter Panel */}
      <FilterPanel
        filters={state.filters}
        onFilterChange={handleFilterChange}
        areas={availableAreas}
        availableTimeWindows={timeWindows}
      />

      {/* Bulk Operations Toolbar */}
      <BulkOperationsToolbar
        selectedSlots={state.selectedSlots}
        onGenerateSlots={async () => {
          // Generate slots
          await actions.refreshData();
        }}
        onUpdateCapacity={async () => {
          // Update capacity
          await actions.refreshData();
        }}
        onExport={() => {
          // Export using cached data (NO API call)
          exportToCSV(state.data);
        }}
        disabled={state.selectedSlots.length === 0}
      />

      {/* Loading State */}
      {state.loading && <LoadingSpinner />}

      {/* View Container */}
      {!state.loading && (
        <>
          {state.mode === "list" && (
            <ListView
              data={state.data}
              selectedSlots={state.selectedSlots}
              onSlotSelect={actions.toggleSlotSelection}
            />
          )}

          {state.mode === "grid" && (
            <GridView
              data={state.data}
              areas={uniqueAreas}
              timeWindows={uniqueTimeWindows}
            />
          )}

          {state.mode === "heatmap" && (
            <HeatMapView data={state.data} areas={uniqueAreas} />
          )}
        </>
      )}
    </div>
  );
}
```

## Best Practices

### 1. Minimize API Calls

```tsx
// ✅ GOOD: Reuse cached data when switching views
const handleViewSwitch = (newMode: ViewMode) => {
  actions.setMode(newMode); // No API call, uses cached data
};

// ❌ BAD: Don't call refreshData on view switch
const handleViewSwitch = (newMode: ViewMode) => {
  actions.setMode(newMode);
  actions.refreshData(); // Unnecessary API call!
};
```

### 2. Batch Filter Updates

```tsx
// ✅ GOOD: Update all filters at once, then refresh
const applyFilters = async () => {
  actions.setFilters({
    ...state.filters,
    areas: selectedAreas,
    timeWindows: selectedTimeWindows,
    statuses: selectedStatuses,
  });
  await actions.refreshData(); // Single API call
};

// ❌ BAD: Multiple updates trigger multiple refreshes
const applyFilters = async () => {
  actions.updateFilter("areas", selectedAreas);
  await actions.refreshData(); // API call 1

  actions.updateFilter("timeWindows", selectedTimeWindows);
  await actions.refreshData(); // API call 2

  actions.updateFilter("statuses", selectedStatuses);
  await actions.refreshData(); // API call 3
};
```

### 3. Handle Errors Gracefully

```tsx
const handleRefresh = async () => {
  try {
    await actions.refreshData();
  } catch (error) {
    console.error("Failed to refresh data:", error);
    toast.error("Failed to load slots. Please try again.");
    // Don't clear existing data - keep showing last known good state
  }
};
```

### 4. Clear Selection After Data Changes

```tsx
// The hook automatically clears selection when refreshData() is called
// But you can also manually clear if needed
const handleBulkOperation = async () => {
  await performBulkOperation(state.selectedSlots);
  await actions.refreshData(); // Automatically clears selection
};
```

## Performance Considerations

1. **Virtual Scrolling**: Use react-window for large datasets
2. **Memoization**: Memoize expensive computations (grouping, sorting)
3. **Debouncing**: Debounce filter inputs to avoid excessive updates
4. **Lazy Loading**: Load additional data only when needed

```tsx
import { useMemo } from "react";

function ListView({ data }) {
  // Memoize grouped data to avoid recalculation on every render
  const groupedData = useMemo(() => {
    return groupSlotsByArea(data);
  }, [data]);

  return <VirtualizedList data={groupedData} />;
}
```
