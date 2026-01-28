/**
 * GridView Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Purpose: Display home collection slots in a calendar-style matrix with areas as rows and time windows as columns
 *
 * Features:
 * - Fixed left column for area names (sticky positioning with Tailwind)
 * - Scrollable columns using ScrollArea from @healthai/ui
 * - Virtual scrolling for rows using react-window
 * - Color-coded cells based on booking percentage
 * - Click cells to view slot details
 */

"use client";

import { useState, useMemo, useRef, useCallback } from "react";
// MANDATORY: Import UI components from shared package
import {
  Card,
  ScrollArea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import { Loader2 } from "lucide-react";
// Virtual scrolling for performance
import { List, useListRef } from "react-window";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Home Collection Slot interface
 */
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

/**
 * Component props interface
 */
interface GridViewProps {
  /** Array of home collection slots to display */
  slots: HomeCollectionSlot[];
  /** Array of unique area names to display as rows */
  areas: string[];
  /** Array of unique time windows to display as columns */
  timeWindows: string[];
  /** Whether to use compact mode (smaller cells) */
  compactMode?: boolean;
  /** Callback when a cell is clicked */
  onCellClick?: (slot: HomeCollectionSlot | null) => void;
}

/**
 * Grid cell data interface
 */
interface GridCellData {
  slot: HomeCollectionSlot | null;
  bookingPercentage: number;
  color: "green" | "yellow" | "red" | "gray";
}

/**
 * Area row data interface
 */
interface AreaRowData {
  areaName: string;
  areaCode: string;
  cells: GridCellData[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * GridView Component
 *
 * Purpose: Display home collection slots in a calendar-style matrix
 *
 * Features:
 * - Fixed left column for area names (sticky positioning)
 * - Scrollable columns using ScrollArea
 * - Virtual scrolling for rows
 * - Color-coded cells based on booking percentage
 *
 * Usage:
 * ```tsx
 * <GridView
 *   slots={slots}
 *   areas={areas}
 *   timeWindows={timeWindows}
 *   compactMode={false}
 *   onCellClick={handleCellClick}
 * />
 * ```
 */
export function GridView({
  slots,
  areas,
  timeWindows,
  compactMode = false,
  onCellClick,
}: GridViewProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // No internal state needed - parent handles modal

  // ==========================================================================
  // SECTION 4: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Calculate booking percentage for a slot
   */
  const calculateBookingPercentage = (slot: HomeCollectionSlot): number => {
    if (slot.maxCollections === 0) return 0;
    return Math.round((slot.bookedCount / slot.maxCollections) * 100);
  };

  /**
   * Get color code based on booking percentage
   * Green: 0-30%, Yellow: 31-80%, Red: 81-100%, Gray: inactive
   */
  const getColorCode = (
    slot: HomeCollectionSlot | null,
  ): "green" | "yellow" | "red" | "gray" => {
    if (!slot || !slot.isActive) return "gray";

    const percentage = calculateBookingPercentage(slot);

    if (percentage <= 30) return "green";
    if (percentage <= 80) return "yellow";
    return "red";
  };

  /**
   * Get Tailwind background color class based on color code
   */
  const getBackgroundClass = (
    color: "green" | "yellow" | "red" | "gray",
  ): string => {
    switch (color) {
      case "green":
        return "bg-green-100 hover:bg-green-200";
      case "yellow":
        return "bg-yellow-100 hover:bg-yellow-200";
      case "red":
        return "bg-red-100 hover:bg-red-200";
      case "gray":
        return "bg-gray-100 hover:bg-gray-200";
    }
  };

  /**
   * Create a map of slots by area and time window for quick lookup
   */
  const slotMap = useMemo(() => {
    const map = new Map<string, HomeCollectionSlot>();

    slots.forEach((slot) => {
      const key = `${slot.areaName}-${slot.areaCode}|${slot.timeWindow}`;
      map.set(key, slot);
    });

    return map;
  }, [slots]);

  /**
   * Build grid data structure with rows for each area
   */
  const gridData = useMemo((): AreaRowData[] => {
    // Group slots by area to get unique areas with their codes
    const areaMap = new Map<string, { areaName: string; areaCode: string }>();

    slots.forEach((slot) => {
      const key = `${slot.areaName}-${slot.areaCode}`;
      if (!areaMap.has(key)) {
        areaMap.set(key, {
          areaName: slot.areaName,
          areaCode: slot.areaCode,
        });
      }
    });

    // Convert to array and sort by area name
    const sortedAreas = Array.from(areaMap.values()).sort((a, b) =>
      a.areaName.localeCompare(b.areaName),
    );

    // Build row data for each area
    return sortedAreas.map((area) => {
      const cells: GridCellData[] = timeWindows.map((timeWindow) => {
        const key = `${area.areaName}-${area.areaCode}|${timeWindow}`;
        const slot = slotMap.get(key) || null;

        return {
          slot,
          bookingPercentage: slot ? calculateBookingPercentage(slot) : 0,
          color: getColorCode(slot),
        };
      });

      return {
        areaName: area.areaName,
        areaCode: area.areaCode,
        cells,
      };
    });
  }, [slots, timeWindows, slotMap]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle cell click - delegate to parent
   */
  const handleCellClick = (cellData: GridCellData) => {
    if (cellData.slot) {
      onCellClick?.(cellData.slot);
    } else {
      onCellClick?.(null);
    }
  };

  // ==========================================================================
  // SECTION 6: VIRTUAL LIST ROW RENDERER
  // ==========================================================================

  /**
   * Render a single row in the virtual list
   * Each row represents one area with cells for each time window
   */
  const Row = ({
    index,
    style,
    ariaAttributes,
  }: {
    index: number;
    style: React.CSSProperties;
    ariaAttributes: {
      "aria-posinset": number;
      "aria-setsize": number;
      role: "listitem";
    };
  }) => {
    const rowData = gridData[index];
    if (!rowData) return null;

    const cellHeight = compactMode ? "h-12" : "h-20";
    const cellWidth = compactMode ? "w-20" : "w-28";

    return (
      <div style={style} className="flex border-b" {...ariaAttributes}>
        {/* Fixed left column for area name */}
        <div
          className={`sticky left-0 z-10 bg-white border-r flex items-center px-4 ${cellHeight} w-64 flex-shrink-0`}
        >
          <div className="flex flex-col">
            <span className="font-semibold text-sm truncate">
              {rowData.areaName}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              {rowData.areaCode}
            </span>
          </div>
        </div>

        {/* Scrollable cells for each time window */}
        <div className="flex">
          {rowData.cells.map((cellData, cellIndex) => {
            const timeWindow = timeWindows[cellIndex];

            return (
              <TooltipProvider key={cellIndex}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={`
                        ${cellWidth} ${cellHeight}
                        border-r border-gray-200
                        flex items-center justify-center
                        cursor-pointer
                        transition-colors
                        ${getBackgroundClass(cellData.color)}
                      `}
                      onClick={() => handleCellClick(cellData)}
                    >
                      {cellData.slot ? (
                        <div className="text-center">
                          <div className="font-semibold text-sm">
                            {cellData.slot.bookedCount}
                          </div>
                          {!compactMode && (
                            <div className="text-xs text-muted-foreground">
                              / {cellData.slot.maxCollections}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    {cellData.slot ? (
                      <div className="space-y-1">
                        <p className="font-semibold">{rowData.areaName}</p>
                        <p className="text-sm">{timeWindow}</p>
                        <p className="text-sm">
                          Booked: {cellData.slot.bookedCount} /{" "}
                          {cellData.slot.maxCollections}
                        </p>
                        <p className="text-sm">
                          {cellData.bookingPercentage}% capacity
                        </p>
                        <p className="text-sm">
                          Status:{" "}
                          {cellData.slot.isActive ? "Active" : "Inactive"}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm">No slot available</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      </div>
    );
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Empty state
  if (slots.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-muted-foreground">
          <p>No slots found</p>
          <p className="text-sm mt-2">Try adjusting your filters</p>
        </div>
      </Card>
    );
  }

  // No time windows
  if (timeWindows.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-muted-foreground">
          <p>No time windows available</p>
        </div>
      </Card>
    );
  }

  const rowHeight = compactMode ? 48 : 80;
  const cellWidth = compactMode ? 80 : 112;

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        {/* Header Row */}
        <div className="flex border-b bg-muted/50">
          {/* Fixed left header for area column */}
          <div className="sticky left-0 z-20 bg-muted/50 border-r flex items-center justify-center px-4 h-12 w-64 flex-shrink-0">
            <span className="font-semibold text-sm">Area</span>
          </div>

          {/* Scrollable headers for time windows */}
          <ScrollArea className="flex-1">
            <div className="flex">
              {timeWindows.map((timeWindow, index) => (
                <div
                  key={index}
                  className={`
                    ${compactMode ? "w-20" : "w-28"}
                    h-12
                    border-r border-gray-200
                    flex items-center justify-center
                    bg-muted/50
                    flex-shrink-0
                  `}
                >
                  <span className="font-semibold text-xs text-center px-1">
                    {timeWindow}
                  </span>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Virtual Scrolling Grid Body */}
        <ScrollArea className="h-[600px]">
          <div
            style={{ minWidth: `${256 + timeWindows.length * cellWidth}px` }}
          >
            <List
              rowComponent={Row}
              rowCount={gridData.length}
              rowHeight={rowHeight}
              rowProps={{}}
              style={{ height: 600 }}
              overscanCount={3}
            />
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default GridView;
