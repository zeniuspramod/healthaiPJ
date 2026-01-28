/**
 * GridView with CompactMode Integration Example
 *
 * This example demonstrates how to integrate the CompactModeToggle
 * with the GridView component.
 *
 * MANDATORY: Follows component-template.tsx structure
 * Uses ONLY @healthai/ui components
 */

"use client";

import { useState, useEffect } from "react";
// MANDATORY: Import UI components from shared package
import { Card } from "@healthai/ui";
// Import custom components
import { GridView } from "@/components/capacity/grid-view";
import { CompactModeToggle } from "@/components/capacity/compact-mode-toggle";
import { useCompactMode } from "@/components/capacity/use-compact-mode";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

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

interface GridViewWithCompactModeExampleProps {
  /** Array of home collection slots to display */
  slots: HomeCollectionSlot[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * GridViewWithCompactModeExample Component
 *
 * Purpose: Example integration of GridView with CompactModeToggle
 *
 * Features:
 * - Compact mode toggle using Switch from @healthai/ui
 * - Persists compact mode preference to localStorage
 * - Reduces cell height by 40% when enabled
 *
 * Usage:
 * ```tsx
 * <GridViewWithCompactModeExample slots={slots} />
 * ```
 */
export function GridViewWithCompactModeExample({
  slots,
}: GridViewWithCompactModeExampleProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Use compact mode hook for state management and persistence
  const { compactMode, toggleCompactMode } = useCompactMode();

  // Extract unique areas and time windows from slots
  const [areas, setAreas] = useState<string[]>([]);
  const [timeWindows, setTimeWindows] = useState<string[]>([]);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Extract unique areas and time windows from slots
   * Runs: When slots change
   */
  useEffect(() => {
    // Extract unique area names
    const uniqueAreas = Array.from(
      new Set(slots.map((slot) => slot.areaName)),
    ).sort();

    // Extract unique time windows
    const uniqueTimeWindows = Array.from(
      new Set(slots.map((slot) => slot.timeWindow)),
    ).sort();

    setAreas(uniqueAreas);
    setTimeWindows(uniqueTimeWindows);
  }, [slots]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle cell click
   *
   * @param slot - The clicked slot (or null if empty cell)
   */
  const handleCellClick = (slot: HomeCollectionSlot | null) => {
    if (slot) {
      console.log("Clicked slot:", slot);
      // You can open a modal or perform other actions here
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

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
        onCellClick={handleCellClick}
      />
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default GridViewWithCompactModeExample;
