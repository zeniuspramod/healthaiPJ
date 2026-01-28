# ViewModeSelector Component - Usage Example

## Overview

The `ViewModeSelector` component provides a toggle interface for switching between List, Grid, and Heat Map views for home collection slots. It follows the component-template.tsx structure and uses only @healthai/ui components.

## Features

- ✅ Three icon buttons for List, Grid, and Heat Map views
- ✅ Visual indication of active mode using button variants (default vs outline)
- ✅ Keyboard accessible (Tab + Enter/Space)
- ✅ ARIA attributes for screen reader support
- ✅ Responsive design (hides text labels on small screens)

## Basic Usage

```tsx
import { useState } from "react";
import { ViewModeSelector } from "@/components/capacity/view-mode-selector";

function MyComponent() {
  const [viewMode, setViewMode] = useState<"list" | "grid" | "heatmap">("list");

  return (
    <div>
      <ViewModeSelector currentMode={viewMode} onModeChange={setViewMode} />

      {/* Render different views based on viewMode */}
      {viewMode === "list" && <ListView />}
      {viewMode === "grid" && <GridView />}
      {viewMode === "heatmap" && <HeatMapView />}
    </div>
  );
}
```

## Integration with HomeCollectionTab

Here's how to integrate the ViewModeSelector with the existing HomeCollectionTab:

```tsx
"use client";

import { useState, useEffect } from "react";
import { ViewModeSelector } from "@/components/capacity/view-mode-selector";
// ... other imports

export function HomeCollectionTab() {
  const [viewMode, setViewMode] = useState<"list" | "grid" | "heatmap">("list");
  const [slots, setSlots] = useState<HomeCollectionSlot[]>([]);
  // ... other state

  // Load view preference from localStorage on mount
  useEffect(() => {
    const savedMode = localStorage.getItem("homeCollectionView_preference");
    if (savedMode) {
      try {
        const preference = JSON.parse(savedMode);
        setViewMode(preference.mode);
      } catch (e) {
        console.error("Failed to parse view preference:", e);
      }
    }
  }, []);

  // Save view preference to localStorage when it changes
  const handleModeChange = (mode: "list" | "grid" | "heatmap") => {
    setViewMode(mode);
    localStorage.setItem(
      "homeCollectionView_preference",
      JSON.stringify({
        mode,
        lastUpdated: new Date().toISOString(),
      }),
    );
  };

  return (
    <div className="space-y-6">
      {/* Header with View Mode Selector */}
      <div className="flex items-center justify-between">
        <ViewModeSelector
          currentMode={viewMode}
          onModeChange={handleModeChange}
        />
        <CreateHomeCollectionSlotsDialog onSuccess={handleSuccess}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Create Slots
          </Button>
        </CreateHomeCollectionSlotsDialog>
      </div>

      {/* Render appropriate view based on mode */}
      {viewMode === "list" && <ListView slots={slots} />}
      {viewMode === "grid" && <GridView slots={slots} />}
      {viewMode === "heatmap" && <HeatMapView slots={slots} />}
    </div>
  );
}
```

## Accessibility

The component includes proper ARIA attributes:

- `role="group"` on the container with `aria-label="View mode selector"`
- `aria-label` on each button (e.g., "List view", "Grid view", "Heat map view")
- `aria-pressed` attribute to indicate the active button

## Keyboard Navigation

- **Tab**: Navigate between buttons
- **Enter** or **Space**: Activate the focused button
- Other keys are ignored

## Responsive Design

On small screens (< 640px), the text labels are hidden and only icons are shown to save space.

## Testing

The component includes comprehensive unit tests covering:

- Rendering all three buttons
- Active state highlighting
- Click handlers
- Keyboard navigation (Enter and Space keys)
- ARIA attributes
- Ignoring non-action keys

Run tests with:

```bash
npm test -- view-mode-selector.test.tsx
```

## Next Steps

To complete the multi-view feature, you'll need to:

1. ✅ Task 3.1: Create ViewModeSelector component (COMPLETED)
2. Task 3.2: Implement view preference persistence
3. Task 3.3: Create FilterPanel component
4. Task 3.4: Set up shared state management
5. Task 4.x: Implement ListView, GridView, and HeatMapView components

## Requirements Validated

This component validates the following requirements:

- **Requirement 1.1**: System provides three View_Modes (List, Grid, Heat Map)
- **Requirement 1.2**: User can switch between View_Modes by clicking toggle buttons
- **Requirement 10.1**: Keyboard navigation through all interactive elements
- **Requirement 10.2**: Enter/Space keys activate view mode toggles
- **Requirement 10.4**: Screen reader support with descriptive labels
