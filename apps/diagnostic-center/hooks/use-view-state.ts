/**
 * useViewState Hook
 *
 * Custom hook for managing the complete view state for home collection slots
 *
 * Features:
 * - Manages current view mode (list, grid, heatmap)
 * - Manages filter state with persistence across view switches
 * - Manages selected slots for bulk operations
 * - Manages loading state
 * - Manages slot data with caching to avoid redundant API calls
 * - CRITICAL: Reuses cached data when switching views (NO API calls on view switch)
 */

"use client";

import { useState, useCallback } from "react";
import { useViewPreference, type ViewMode } from "./use-view-preference";
import { useFilterState, type FilterState } from "./use-filter-state";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Home collection slot interface
 */
export interface HomeCollectionSlot {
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

/**
 * Complete view state interface
 */
export interface ViewState {
  // Current view mode
  mode: ViewMode;

  // Filter state (persisted across view switches)
  filters: FilterState;

  // Loading state
  loading: boolean;

  // Cached slot data (reused across view switches)
  data: HomeCollectionSlot[];
}

/**
 * View state actions interface
 */
export interface ViewStateActions {
  // View mode actions
  setMode: (mode: ViewMode) => void;

  // Filter actions
  setFilters: (filters: FilterState) => void;
  updateFilter: <K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) => void;
  clearFilters: () => void;

  // Data actions
  setData: (data: HomeCollectionSlot[]) => void;
  setLoading: (loading: boolean) => void;

  // Refresh action (triggers API call)
  refreshData: () => Promise<void>;
}

/**
 * Hook return type
 */
export interface UseViewStateReturn {
  state: ViewState;
  actions: ViewStateActions;
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Custom hook for managing complete view state for home collection slots
 *
 * This hook combines view mode preference, filter state, and data management
 * into a single cohesive state management solution. It ensures that:
 *
 * 1. View mode preference is persisted to localStorage
 * 2. Filter state is maintained when switching between views
 * 3. Data is cached and reused across view switches (NO API calls on view switch)
 * 4. Loading state is managed consistently
 *
 * @param onDataRefresh - Optional callback to fetch fresh data (called when filters change)
 * @returns Object containing state and actions
 *
 * @example
 * ```tsx
 * function HomeCollectionTab() {
 *   const { state, actions } = useViewState(async (filters) => {
 *     const response = await fetch('/api/home-collection/slots?' + buildQueryString(filters))
 *     return response.json()
 *   })
 *
 *   return (
 *     <>
 *       <ViewModeSelector
 *         currentMode={state.mode}
 *         onModeChange={actions.setMode}
 *       />
 *       <FilterPanel
 *         filters={state.filters}
 *         onFilterChange={actions.setFilters}
 *       />
 *       {state.mode === 'list' && <ListView data={state.data} />}
 *       {state.mode === 'grid' && <GridView data={state.data} />}
 *       {state.mode === 'heatmap' && <HeatMapView data={state.data} />}
 *     </>
 *   )
 * }
 * ```
 */
export function useViewState(
  onDataRefresh?: (filters: FilterState) => Promise<HomeCollectionSlot[]>,
): UseViewStateReturn {
  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================

  // View mode with localStorage persistence
  const [mode, setMode] = useViewPreference();

  // Filter state with persistence across view switches
  const { filters, setFilters, updateFilter, clearFilters } = useFilterState();

  // Loading state
  const [loading, setLoading] = useState<boolean>(false);

  // Cached slot data (reused across view switches)
  const [data, setData] = useState<HomeCollectionSlot[]>([]);

  // ==========================================================================
  // DATA ACTIONS
  // ==========================================================================

  /**
   * Refresh data by calling the provided refresh callback
   *
   * CRITICAL: This should only be called when:
   * 1. Filters change
   * 2. Bulk operations complete
   * 3. Initial page load
   *
   * This should NOT be called when switching views (reuse cached data)
   */
  const refreshData = useCallback(async () => {
    if (!onDataRefresh) {
      console.warn("No data refresh callback provided to useViewState");
      return;
    }

    try {
      setLoading(true);
      const newData = await onDataRefresh(filters);
      setData(newData);
    } catch (error) {
      console.error("Failed to refresh data:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [filters, onDataRefresh]);

  // ==========================================================================
  // RETURN STATE AND ACTIONS
  // ==========================================================================

  const state: ViewState = {
    mode,
    filters,
    loading,
    data,
  };

  const actions: ViewStateActions = {
    // View mode actions
    setMode,

    // Filter actions
    setFilters,
    updateFilter,
    clearFilters,

    // Data actions
    setData,
    setLoading,
    refreshData,
  };

  return { state, actions };
}
