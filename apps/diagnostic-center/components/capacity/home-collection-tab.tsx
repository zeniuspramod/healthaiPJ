/**
 * HomeCollectionTab Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Purpose: Main container for home collection slots management with multi-view interface
 *
 * Features:
 * - Multi-view interface (List, Grid, Heat Map)
 * - Advanced filtering capabilities
 * - View preference persistence
 * - Data caching to minimize API calls
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, Button } from "@healthai/ui";
import { Plus, RefreshCw, Loader2, Download } from "lucide-react";

// Import multi-view components
import { ViewModeSelector } from "@/components/capacity/view-mode-selector";
import {
  FilterPanel,
  type FilterState,
  type ServiceableArea,
} from "@/components/capacity/filter-panel";
import { ListView } from "@/components/capacity/list-view";
import { GridView } from "@/components/capacity/grid-view";
import { HeatMapView } from "@/components/capacity/heat-map-view";

// Import slot detail modal
import { SlotDetailModal } from "@/components/capacity/slot-detail-modal";

// Import hooks
import { useViewState, type HomeCollectionSlot } from "@/hooks/use-view-state";

// Import existing dialog
import { CreateHomeCollectionSlotsDialog } from "@/components/capacity/create-home-collection-slots-dialog";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

// No hardcoded time windows - will be extracted from actual slot data

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * HomeCollectionTab Component
 *
 * Purpose: Main container for home collection slots management
 *
 * Features:
 * - Multi-view interface (List, Grid, Heat Map)
 * - Advanced filtering
 * - View preference persistence
 * - Data caching
 *
 * Usage:
 * ```tsx
 * <HomeCollectionTab />
 * ```
 */
export function HomeCollectionTab() {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Serviceable areas for filter dropdown
  const [areas, setAreas] = useState<ServiceableArea[]>([]);
  const [areasLoading, setAreasLoading] = useState(true);

  // Slot detail modal state (matches SlotData interface from SlotDetailModal)
  const [selectedSlotForDetail, setSelectedSlotForDetail] = useState<{
    id: string;
    date: Date;
    timeWindow: string;
    areaName: string;
    areaCode: string;
    maxCollections: number;
    bookedCount: number;
    routeId: string | null;
    phlebotomistId: string | null;
    routeStatus: string | null;
    estimatedStartTime?: Date;
    estimatedEndTime?: Date;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  } | null>(null);
  const [slotDetailModalOpen, setSlotDetailModalOpen] = useState(false);

  // Error state
  const [error, setError] = useState<string | null>(null);

  // Initialize view state with data refresh callback
  const { state, actions } = useViewState(fetchSlots);

  // ==========================================================================
  // SECTION 4: DATA FETCHING (Required)
  // ==========================================================================

  /**
   * Fetch serviceable areas for filter dropdown
   */
  async function fetchAreas() {
    try {
      setAreasLoading(true);
      const res = await fetch("/api/serviceable-areas");

      if (!res.ok) {
        throw new Error(`Failed to fetch areas: ${res.statusText}`);
      }

      const data = await res.json();
      setAreas(data.filter((a: any) => a.isActive));
    } catch (error) {
      console.error("Error fetching areas:", error);
      setError("Failed to load serviceable areas");
    } finally {
      setAreasLoading(false);
    }
  }

  /**
   * Fetch home collection slots based on current filters
   *
   * CRITICAL: This function is called by useViewState hook
   * It should ONLY be called when:
   * 1. Initial page load
   * 2. Filters change
   * 3. Manual refresh
   *
   * It should NOT be called when switching views (data is cached)
   */
  async function fetchSlots(
    filters: FilterState,
  ): Promise<HomeCollectionSlot[]> {
    try {
      setError(null);

      // Build query parameters from filters
      const params = new URLSearchParams();

      // Date filter (required)
      if (filters.date) {
        params.append("date", filters.date);
      }

      // Area IDs filter
      if (filters.areas && filters.areas.length > 0) {
        params.append("areaIds", filters.areas.join(","));
      }

      // Pincode filter
      if (filters.pincodes && filters.pincodes.length > 0) {
        params.append("pincodes", filters.pincodes.join(","));
      }

      // Start time filter
      if (filters.startTime) {
        params.append("startTime", filters.startTime);
      }

      // End time filter
      if (filters.endTime) {
        params.append("endTime", filters.endTime);
      }

      // Status filter
      if (filters.statuses && filters.statuses.length > 0) {
        params.append("statuses", filters.statuses.join(","));
      }

      // Capacity threshold filter
      if (filters.capacityThreshold) {
        const { operator, value } = filters.capacityThreshold;
        params.append("capacityThreshold", `${operator}:${value}`);
      }

      const res = await fetch(
        `/api/home-collection/slots?${params.toString()}`,
      );

      if (!res.ok) {
        throw new Error(`Failed to fetch slots: ${res.statusText}`);
      }

      const data = await res.json();

      // Transform API response to match HomeCollectionSlot interface
      return data.map((slot: any) => ({
        id: slot.id,
        tenantId: slot.tenantId,
        areaCode: slot.areaCode,
        areaName: slot.areaName,
        date: new Date(slot.date),
        timeWindow: slot.timeWindow,
        maxCollections: slot.maxCollections,
        bookedCount: slot.bookedCount,
        routeId: slot.routeId,
        phlebotomistId: slot.phlebotomistId,
        routeStatus: slot.routeStatus,
        estimatedStartTime: slot.estimatedStartTime
          ? new Date(slot.estimatedStartTime)
          : undefined,
        estimatedEndTime: slot.estimatedEndTime
          ? new Date(slot.estimatedEndTime)
          : undefined,
        isActive: slot.isActive,
        createdAt: new Date(slot.createdAt),
        updatedAt: new Date(slot.updatedAt),
      }));
    } catch (error) {
      console.error("Error fetching slots:", error);
      setError(error instanceof Error ? error.message : "Failed to load slots");
      throw error;
    }
  }

  // ==========================================================================
  // SECTION 5: SIDE EFFECTS (Required)
  // ==========================================================================

  /**
   * Effect: Load serviceable areas on mount
   */
  useEffect(() => {
    fetchAreas();
  }, []);

  /**
   * Effect: Fetch slots on initial mount and when filters change
   *
   * CRITICAL: This ensures data is refreshed when filters change,
   * but NOT when view mode changes (data is cached)
   */
  useEffect(() => {
    // Only fetch if we have a date filter (required)
    if (state.filters.date) {
      actions.refreshData().catch((error) => {
        console.error("Failed to fetch slots:", error);
        // Error is already set in fetchSlots function
      });
    }
  }, [
    state.filters.date,
    state.filters.areas,
    state.filters.pincodes,
    state.filters.startTime,
    state.filters.endTime,
    state.filters.statuses,
    state.filters.capacityThreshold,
  ]);

  // ==========================================================================
  // SECTION 6: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle successful slot creation
   * Refresh data to show new slots
   */
  const handleSlotCreated = useCallback(() => {
    actions.refreshData();
  }, [actions]);

  /**
   * Handle manual refresh
   */
  const handleRefresh = useCallback(() => {
    actions.refreshData();
  }, [actions]);

  /**
   * Handle slot click from ListView (simplified slot interface)
   */
  const handleListViewSlotClick = useCallback(
    (slot: {
      id: string;
      date: string;
      timeWindow: string;
      areaName: string;
      areaCode: string;
      maxCollections: number;
      bookedCount: number;
      isActive: boolean;
    }) => {
      // Find the full slot data from state.data
      const fullSlot = state.data.find((s) => s.id === slot.id);
      if (fullSlot) {
        // Convert undefined to null for modal compatibility
        setSelectedSlotForDetail({
          ...fullSlot,
          routeId: fullSlot.routeId ?? null,
          phlebotomistId: fullSlot.phlebotomistId ?? null,
          routeStatus: fullSlot.routeStatus ?? null,
        });
        setSlotDetailModalOpen(true);
      }
    },
    [state.data],
  );

  /**
   * Handle slot click from GridView (simplified slot interface)
   */
  const handleGridViewSlotClick = useCallback(
    (
      slot: {
        id: string;
        date: string;
        timeWindow: string;
        areaName: string;
        areaCode: string;
        maxCollections: number;
        bookedCount: number;
        isActive: boolean;
      } | null,
    ) => {
      if (slot) {
        // Find the full slot data from state.data
        const fullSlot = state.data.find((s) => s.id === slot.id);
        if (fullSlot) {
          // Convert undefined to null for modal compatibility
          setSelectedSlotForDetail({
            ...fullSlot,
            routeId: fullSlot.routeId ?? null,
            phlebotomistId: fullSlot.phlebotomistId ?? null,
            routeStatus: fullSlot.routeStatus ?? null,
          });
          setSlotDetailModalOpen(true);
        }
      }
    },
    [state.data],
  );

  /**
   * Handle Export button click
   * CRITICAL: Generate CSV from client-side cached data (NO API call)
   * Exports all visible slots based on current filters
   */
  const handleExport = useCallback(() => {
    if (state.data.length === 0) {
      return;
    }

    try {
      // Generate CSV from visible slots
      const headers = [
        "Date",
        "Time Window",
        "Area Name",
        "Pincode",
        "Max Capacity",
        "Booked Count",
        "Booking Percentage",
        "Status",
      ];
      const rows = state.data.map((slot) => {
        const percentage =
          slot.maxCollections > 0
            ? Math.round((slot.bookedCount / slot.maxCollections) * 100)
            : 0;

        const status = !slot.isActive
          ? "Inactive"
          : percentage >= 100
            ? "Full"
            : percentage > 0
              ? "Partial"
              : "Available";

        return [
          slot.date.toISOString().split("T")[0],
          slot.timeWindow,
          slot.areaName,
          slot.areaCode,
          slot.maxCollections.toString(),
          slot.bookedCount.toString(),
          `${percentage}%`,
          status,
        ];
      });

      // Create CSV content
      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
      ].join("\n");

      // Create blob and download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `home-collection-slots-${new Date().toISOString().split("T")[0]}.csv`,
      );
      link.style.visibility = "hidden";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error exporting slots:", error);
      setError("Failed to export slots");
    }
  }, [state.data]);

  // ==========================================================================
  // SECTION 7: COMPUTED VALUES (Required)
  // ==========================================================================

  /**
   * Extract unique areas from slots for grid view
   */
  const uniqueAreas = useMemo(() => {
    const areaSet = new Set<string>();
    state.data.forEach((slot) => {
      areaSet.add(`${slot.areaName}-${slot.areaCode}`);
    });
    return Array.from(areaSet).sort();
  }, [state.data]);

  /**
   * Extract unique time windows from slots for grid view
   */
  const uniqueTimeWindows = useMemo(() => {
    const timeWindowSet = new Set<string>();
    state.data.forEach((slot) => {
      timeWindowSet.add(slot.timeWindow);
    });
    return Array.from(timeWindowSet).sort();
  }, [state.data]);

  /**
   * Transform slots for ListView (needs different interface)
   */
  const slotsForListView = useMemo(() => {
    return state.data.map((slot) => ({
      id: slot.id,
      date: slot.date.toISOString().split("T")[0],
      timeWindow: slot.timeWindow,
      areaName: slot.areaName,
      areaCode: slot.areaCode,
      maxCollections: slot.maxCollections,
      bookedCount: slot.bookedCount,
      isActive: slot.isActive,
    }));
  }, [state.data]);

  /**
   * Transform slots for GridView (needs different interface)
   */
  const slotsForGridView = useMemo(() => {
    return state.data.map((slot) => ({
      id: slot.id,
      date: slot.date.toISOString().split("T")[0],
      timeWindow: slot.timeWindow,
      areaName: slot.areaName,
      areaCode: slot.areaCode,
      maxCollections: slot.maxCollections,
      bookedCount: slot.bookedCount,
      isActive: slot.isActive,
    }));
  }, [state.data]);

  // ==========================================================================
  // SECTION 8: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Home Collection Slots</h2>

          {/* View Mode Selector */}
          <ViewModeSelector
            currentMode={state.mode}
            onModeChange={actions.setMode}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={state.loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${state.loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>

          {/* Export CSV Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={state.loading || state.data.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>

          {/* Create Slots Button */}
          <CreateHomeCollectionSlotsDialog onSuccess={handleSlotCreated}>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Slots
            </Button>
          </CreateHomeCollectionSlotsDialog>
        </div>
      </div>

      {/* Filter Panel */}
      <FilterPanel
        filters={state.filters}
        onFilterChange={actions.setFilters}
        areas={areas}
      />

      {/* Error State */}
      {error && (
        <Card className="p-4 border-destructive">
          <div className="flex items-center gap-2 text-destructive">
            <p className="font-semibold">Error:</p>
            <p>{error}</p>
          </div>
        </Card>
      )}

      {/* Loading State */}
      {state.loading && (
        <Card className="p-8">
          <div className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading slots...</p>
          </div>
        </Card>
      )}

      {/* View Container */}
      {!state.loading && (
        <>
          {/* List View */}
          {state.mode === "list" && (
            <ListView
              slots={slotsForListView}
              onSlotClick={handleListViewSlotClick}
            />
          )}

          {/* Grid View */}
          {state.mode === "grid" && (
            <GridView
              slots={slotsForGridView}
              areas={uniqueAreas}
              timeWindows={uniqueTimeWindows}
              compactMode={false}
              onCellClick={handleGridViewSlotClick}
            />
          )}

          {/* Heat Map View */}
          {state.mode === "heatmap" && (
            <HeatMapView
              slots={slotsForGridView}
              onCellClick={(period, areaName, slots) => {
                console.log("Heat map cell clicked:", period, areaName, slots);
              }}
            />
          )}
        </>
      )}

      {/* Slot Detail Modal */}
      <SlotDetailModal
        open={slotDetailModalOpen}
        onOpenChange={setSlotDetailModalOpen}
        slot={selectedSlotForDetail}
        onSuccess={handleSlotCreated}
      />
    </div>
  );
}

// ============================================================================
// SECTION 9: EXPORT (Required)
// ============================================================================

export default HomeCollectionTab;
