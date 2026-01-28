/**
 * useFilterState Hook
 *
 * Custom hook for managing filter state with persistence across view switches
 *
 * Features:
 * - Manages all filter parameters (date, areas, pincodes, time windows, statuses, capacity threshold)
 * - Persists filter state in component state (NOT localStorage - session only)
 * - CRITICAL: Filter state is maintained when switching between views
 * - Provides helper functions for updating individual filters
 * - Provides clear all filters functionality
 */

"use client";

import { useState, useCallback } from "react";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Filter state interface
 *
 * This interface defines all possible filter parameters for home collection slots.
 * All filters are optional and can be combined to create complex queries.
 */
export interface FilterState {
  // Date filter (ISO date string)
  date: string;

  // Area filters
  areas: string[]; // area IDs
  pincodes: string[]; // area codes

  // Time range filter
  startTime?: string; // e.g., "09:00"
  endTime?: string; // e.g., "17:00"

  // Status filter
  statuses: ("available" | "partial" | "full")[];

  // Capacity threshold filter
  capacityThreshold?: {
    operator: "lt" | "lte" | "gt" | "gte";
    value: number; // percentage (0-100)
  };
}

/**
 * Filter state actions interface
 */
export interface FilterStateActions {
  // Set entire filter state
  setFilters: (filters: FilterState) => void;

  // Update a single filter
  updateFilter: <K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) => void;

  // Clear all filters (reset to defaults)
  clearFilters: () => void;

  // Check if any filters are active
  hasActiveFilters: () => boolean;
}

/**
 * Hook return type
 */
export interface UseFilterStateReturn extends FilterStateActions {
  filters: FilterState;
}

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default filter state
 *
 * Returns a fresh default filter state with today's date
 */
const getDefaultFilters = (): FilterState => ({
  date: new Date().toISOString().split("T")[0], // Today's date in YYYY-MM-DD format
  areas: [],
  pincodes: [],
  startTime: undefined,
  endTime: undefined,
  statuses: [],
  capacityThreshold: undefined,
});

// ============================================================================
// HOOK
// ============================================================================

/**
 * Custom hook for managing filter state with persistence across view switches
 *
 * This hook provides a centralized way to manage all filter parameters for
 * home collection slots. The filter state is maintained in component state
 * and persists across view mode switches, ensuring a consistent filtering
 * experience regardless of which view (List, Grid, or Heat Map) is active.
 *
 * CRITICAL: Filter state is NOT persisted to localStorage. It is session-only
 * and will reset when the page is refreshed. This is intentional to ensure
 * users always start with a clean slate when returning to the page.
 *
 * @returns Object containing filters and filter management actions
 *
 * @example
 * ```tsx
 * function FilterPanel() {
 *   const { filters, setFilters, updateFilter, clearFilters, hasActiveFilters } = useFilterState()
 *
 *   return (
 *     <div>
 *       <input
 *         type="date"
 *         value={filters.date}
 *         onChange={(e) => updateFilter('date', e.target.value)}
 *       />
 *       {hasActiveFilters() && (
 *         <button onClick={clearFilters}>Clear All</button>
 *       )}
 *     </div>
 *   )
 * }
 * ```
 */
export function useFilterState(): UseFilterStateReturn {
  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================

  // Filter state (session-only, not persisted to localStorage)
  const [filters, setFilters] = useState<FilterState>(getDefaultFilters());

  // ==========================================================================
  // FILTER ACTIONS
  // ==========================================================================

  /**
   * Update a single filter parameter
   *
   * This function allows updating individual filter parameters without
   * affecting other filters. It's useful for incremental filter updates
   * from individual UI controls.
   *
   * @param key - The filter parameter to update
   * @param value - The new value for the filter parameter
   *
   * @example
   * ```tsx
   * // Update just the date filter
   * updateFilter('date', '2024-01-15')
   *
   * // Update just the areas filter
   * updateFilter('areas', ['area-1', 'area-2'])
   * ```
   */
  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    [],
  );

  /**
   * Clear all filters and reset to defaults
   *
   * This function resets all filter parameters to their default values.
   * The date filter is reset to today's date, and all other filters are
   * cleared (empty arrays or undefined).
   *
   * @example
   * ```tsx
   * <button onClick={clearFilters}>Clear All Filters</button>
   * ```
   */
  const clearFilters = useCallback(() => {
    setFilters(getDefaultFilters());
  }, []);

  /**
   * Check if any filters are currently active
   *
   * This function returns true if any filter (other than date) has a non-default
   * value. It's useful for conditionally showing a "Clear All" button or
   * displaying filter status indicators.
   *
   * @returns true if any filters are active, false otherwise
   *
   * @example
   * ```tsx
   * {hasActiveFilters() && (
   *   <Badge>Filters Active</Badge>
   * )}
   * ```
   */
  const hasActiveFilters = useCallback((): boolean => {
    return (
      filters.areas.length > 0 ||
      filters.pincodes.length > 0 ||
      filters.startTime !== undefined ||
      filters.endTime !== undefined ||
      filters.statuses.length > 0 ||
      filters.capacityThreshold !== undefined
    );
  }, [filters]);

  // ==========================================================================
  // RETURN FILTERS AND ACTIONS
  // ==========================================================================

  return {
    filters,
    setFilters,
    updateFilter,
    clearFilters,
    hasActiveFilters,
  };
}
