# CompactModeToggle Component - Usage Example

## Overview

The `CompactModeToggle` component provides a switch interface for enabling/disabling compact mode in the Grid View. It follows the component-template.tsx structure and uses only @healthai/ui components (Switch).

## Features

- ✅ Switch component from @healthai/ui
- ✅ Reduces cell height by 40% when enabled (80px → 48px, 112px → 80px)
- ✅ Persists compact mode preference to localStorage via useCompactMode hook
- ✅ Keyboard accessible
- ✅ ARIA attributes for screen reader support

## Basic Usage

```tsx
import { CompactModeToggle } from "@/components/capacity/compact-mode-toggle";
import { useCompactMode } from "@/components/capacity/use-compact-mode";
import { GridView } from "@/components/capacity/grid-view";

function MyComponent() {
  const { compactMode, toggleCompactMode } = useCompactMode();

  return (
    <div>
      {/* Compact Mode Toggle */}
      <CompactModeToggle
        compactMode={compactMode}
        onToggle={toggleCompactMode}
      />

      {/* Grid View with compact mode */}
      <GridView
        slots={slots}
        areas={areas}
        timeWindows={timeWindows}
        compactMode={compactMode}
        onCellClick={handleCellClick}
      />
    </div>
  );
}
```

## Integration with GridView

Here's how to integrate the CompactModeToggle with the GridView:

```tsx
"use client";

import { useState } from "react";
import { GridView } from "@/components/capacity/grid-view";
import { CompactModeToggle } from "@/components/capacity/compact-mode-toggle";
import { useCompactMode } from "@/components/capacity/use-compact-mode";

export function GridViewContainer() {
  const [slots, setSlots] = useState<HomeCollectionSlot[]>([]);
  const { compactMode, toggleCompactMode } = useCompactMode();

  // Extract unique areas and time windows from slots
  const areas = Array.from(new Set(slots.map((s) => s.areaName)));
  const timeWindows = Array.from(new Set(slots.map((s) => s.timeWindow)));

  return (
    <div className="space-y-4">
      {/* Compact Mode Toggle */}
      <div className="flex justify-end">
        <CompactModeToggle
          compactMode={compactMode}
          onToggle={toggleCompactMode}
        />
      </div>

      {/* Grid View */}
      <GridView
        slots={slots}
        areas={areas}
        timeWindows={timeWindows}
        compactMode={compactMode}
        onCellClick={(slot) => console.log("Clicked slot:", slot)}
      />
    </div>
  );
}
```

## useCompactMode Hook

The `useCompactMode` hook manages the compact mode state with localStorage persistence:

```tsx
const { compactMode, toggleCompactMode } = useCompactMode();

// compactMode: boolean - Current compact mode state
// toggleCompactMode: () => void - Function to toggle compact mode
```

### LocalStorage Key

The hook uses the following localStorage key:

- **Key**: `homeCollectionView_compactMode`
- **Value**: `"true"` or `"false"` (string)

### Features

- Automatically loads preference from localStorage on mount
- Automatically saves preference to localStorage when changed
- Handles localStorage errors gracefully (falls back to default: false)
- Returns initialized state to prevent hydration mismatches

## Cell Size Changes

When compact mode is enabled:

| Element       | Normal Size     | Compact Size   | Reduction |
| ------------- | --------------- | -------------- | --------- |
| Row Height    | 80px            | 48px           | 40%       |
| Cell Width    | 112px (28 \* 4) | 80px (20 \* 4) | ~29%      |
| Header Height | 48px            | 48px           | 0%        |

## Accessibility

The component includes proper accessibility features:

- `Switch` component from @healthai/ui with built-in accessibility
- `aria-label="Toggle compact mode"` on the switch
- `Label` component properly associated with switch via `htmlFor`
- Keyboard accessible (Space/Enter to toggle)

## Requirements Validated

This component validates the following requirements:

- **Requirement 3.5**: User can enable compact mode to reduce cell size and display more areas simultaneously
- The compact mode preference is persisted to localStorage
- Cell height is reduced by 40% when compact mode is enabled

## Testing

To test the compact mode functionality:

1. Toggle compact mode on
2. Verify cell sizes are reduced
3. Reload the page
4. Verify compact mode preference is restored
5. Toggle compact mode off
6. Verify cell sizes return to normal

## Next Steps

To complete the Grid View feature:

1. ✅ Task 5.1: Create GridView component structure (COMPLETED)
2. ✅ Task 5.2: Implement grid cell rendering and color coding (COMPLETED)
3. ✅ Task 5.3: Add grid cell interaction (COMPLETED)
4. ✅ Task 5.4: Implement compact mode toggle (COMPLETED)
5. Task 5.5: Write property test for Grid View structure
6. Task 5.6: Write property test for color coding
