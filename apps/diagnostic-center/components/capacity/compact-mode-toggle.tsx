/**
 * CompactModeToggle Component
 *
 * MANDATORY: Follows component-template.tsx structure
 * Uses ONLY @healthai/ui components
 *
 * Purpose: Toggle button for compact mode in Grid View
 *
 * Features:
 * - Switch component from @healthai/ui
 * - Reduces cell height by 40% when enabled
 * - Persists preference to localStorage via useCompactMode hook
 */

"use client";

import React from "react";
// MANDATORY: Import UI components from shared package
import { Label, Switch } from "@healthai/ui";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface CompactModeToggleProps {
  /** Current compact mode state */
  compactMode: boolean;

  /** Callback when compact mode changes */
  onToggle: () => void;

  /** Optional className for styling */
  className?: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * CompactModeToggle Component
 *
 * Purpose: Toggle button for enabling/disabling compact mode in Grid View
 *
 * Features:
 * - Switch component from @healthai/ui
 * - Label for accessibility
 * - Keyboard accessible
 *
 * Usage:
 * ```tsx
 * <CompactModeToggle
 *   compactMode={compactMode}
 *   onToggle={toggleCompactMode}
 * />
 * ```
 */
export function CompactModeToggle({
  compactMode,
  onToggle,
  className = "",
}: CompactModeToggleProps) {
  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle toggle change
   *
   * @param checked - New checked state
   */
  const handleToggle = (checked: boolean) => {
    onToggle();
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Switch
        id="compact-mode"
        checked={compactMode}
        onCheckedChange={handleToggle}
        aria-label="Toggle compact mode"
      />
      <Label
        htmlFor="compact-mode"
        className="text-sm font-medium cursor-pointer"
      >
        Compact Mode
      </Label>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default CompactModeToggle;
