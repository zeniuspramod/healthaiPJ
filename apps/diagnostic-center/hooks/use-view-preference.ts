/**
 * useViewPreference Hook
 *
 * Custom hook for managing view mode preference with localStorage persistence
 *
 * Features:
 * - Saves view mode to localStorage on change
 * - Restores view mode from localStorage on mount
 * - Defaults to 'list' view if no preference exists
 * - Handles localStorage errors gracefully
 */

"use client";

import { useState, useEffect } from "react";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * View mode type
 */
export type ViewMode = "list" | "grid" | "heatmap";

/**
 * View preference structure stored in localStorage
 */
interface ViewPreference {
  mode: ViewMode;
  lastUpdated: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * LocalStorage key for view preference
 */
const STORAGE_KEY = "homeCollectionView_preference";

/**
 * Default view mode when no preference exists
 */
const DEFAULT_VIEW_MODE: ViewMode = "list";

// ============================================================================
// HOOK
// ============================================================================

/**
 * Custom hook for managing view mode preference with localStorage persistence
 *
 * @returns Tuple of [currentMode, setMode] where:
 *   - currentMode: The current view mode
 *   - setMode: Function to update the view mode (automatically persists to localStorage)
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const [viewMode, setViewMode] = useViewPreference()
 *
 *   return (
 *     <ViewModeSelector
 *       currentMode={viewMode}
 *       onModeChange={setViewMode}
 *     />
 *   )
 * }
 * ```
 */
export function useViewPreference(): [ViewMode, (mode: ViewMode) => void] {
  const [viewMode, setViewMode] = useState<ViewMode>(DEFAULT_VIEW_MODE);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load view preference from localStorage on mount
  useEffect(() => {
    try {
      const savedPreference = localStorage.getItem(STORAGE_KEY);

      if (savedPreference) {
        const preference: ViewPreference = JSON.parse(savedPreference);

        // Validate that the mode is one of the expected values
        if (
          preference.mode === "list" ||
          preference.mode === "grid" ||
          preference.mode === "heatmap"
        ) {
          setViewMode(preference.mode);
        } else {
          console.warn(
            `Invalid view mode in localStorage: ${preference.mode}. Using default.`,
          );
        }
      }
    } catch (error) {
      console.error("Failed to load view preference from localStorage:", error);
      // Fall back to default view mode
    } finally {
      setIsInitialized(true);
    }
  }, []);

  /**
   * Update view mode and persist to localStorage
   *
   * @param mode - The new view mode to set
   */
  const updateViewMode = (mode: ViewMode) => {
    setViewMode(mode);

    try {
      const preference: ViewPreference = {
        mode,
        lastUpdated: new Date().toISOString(),
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
    } catch (error) {
      console.error("Failed to save view preference to localStorage:", error);
      // Continue execution even if localStorage fails
      // This handles cases where localStorage is disabled or quota exceeded
    }
  };

  return [viewMode, updateViewMode];
}
