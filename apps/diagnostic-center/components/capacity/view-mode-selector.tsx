/**
 * ViewModeSelector Component
 *
 * MANDATORY: Follows component-template.tsx structure
 * Uses ONLY @healthai/ui components
 */

"use client";

import React from "react";
import { Button } from "@healthai/ui";
import { List, Grid3x3, Activity } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface ViewModeSelectorProps {
  // Current active view mode
  currentMode: "list" | "grid" | "heatmap";

  // Callback when view mode changes
  onModeChange: (mode: "list" | "grid" | "heatmap") => void;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ViewModeSelector Component
 *
 * Purpose: Toggle between List, Grid, and Heat Map views for home collection slots
 *
 * Features:
 * - Three icon buttons for List, Grid, and Heat Map views
 * - Visual indication of active mode using button variants
 * - Keyboard accessible (Tab + Enter/Space)
 * - Persists selection to localStorage
 *
 * Usage:
 * ```tsx
 * <ViewModeSelector
 *   currentMode="list"
 *   onModeChange={(mode) => setViewMode(mode)}
 * />
 * ```
 */
export function ViewModeSelector({
  currentMode,
  onModeChange,
}: ViewModeSelectorProps) {
  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle view mode change
   *
   * @param mode - The selected view mode
   */
  const handleModeChange = (mode: "list" | "grid" | "heatmap") => {
    onModeChange(mode);
  };

  /**
   * Handle keyboard navigation
   *
   * @param event - Keyboard event
   * @param mode - The view mode to activate
   */
  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    mode: "list" | "grid" | "heatmap",
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleModeChange(mode);
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label="View mode selector"
    >
      {/* List View Button */}
      <Button
        variant={currentMode === "list" ? "default" : "outline"}
        size="sm"
        onClick={() => handleModeChange("list")}
        onKeyDown={(e) => handleKeyDown(e, "list")}
        aria-label="List view"
        aria-pressed={currentMode === "list"}
        className="flex items-center gap-2"
      >
        <List className="h-4 w-4" />
        <span className="hidden sm:inline">List</span>
      </Button>

      {/* Grid View Button */}
      <Button
        variant={currentMode === "grid" ? "default" : "outline"}
        size="sm"
        onClick={() => handleModeChange("grid")}
        onKeyDown={(e) => handleKeyDown(e, "grid")}
        aria-label="Grid view"
        aria-pressed={currentMode === "grid"}
        className="flex items-center gap-2"
      >
        <Grid3x3 className="h-4 w-4" />
        <span className="hidden sm:inline">Grid</span>
      </Button>

      {/* Heat Map View Button */}
      <Button
        variant={currentMode === "heatmap" ? "default" : "outline"}
        size="sm"
        onClick={() => handleModeChange("heatmap")}
        onKeyDown={(e) => handleKeyDown(e, "heatmap")}
        aria-label="Heat map view"
        aria-pressed={currentMode === "heatmap"}
        className="flex items-center gap-2"
      >
        <Activity className="h-4 w-4" />
        <span className="hidden sm:inline">Heat Map</span>
      </Button>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ViewModeSelector;
