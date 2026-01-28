/**
 * HeatMapView Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Purpose: Display home collection slots in a heat map format with time period grouping
 *
 * Features:
 * - Three columns: Morning, Afternoon, Evening
 * - Fixed left column for area names
 * - Virtual scrolling for rows using react-window
 * - Heat intensity based on average booking percentage
 * - Hover tooltips with detailed information
 */

"use client";

import { useMemo } from "react";
// MANDATORY: Import UI components from shared package
import {
  Card,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@healthai/ui";
// Virtual scrolling for performance
import { List } from "react-window";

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
 * Time period type
 */
type TimePeriod = "morning" | "afternoon" | "evening";

/**
 * Component props interface
 */
interface HeatMapViewProps {
  /** Array of home collection slots to display */
  slots: HomeCollectionSlot[];
  /** Callback when a cell is clicked */
  onCellClick?: (
    period: TimePeriod,
    areaName: string,
    slots: HomeCollectionSlot[],
  ) => void;
}

/**
 * Time period data interface
 */
interface TimePeriodData {
  period: TimePeriod;
  averagePercentage: number;
  slotCount: number;
  slots: HomeCollectionSlot[];
}

/**
 * Area row data interface
 */
interface AreaRowData {
  areaName: string;
  areaCode: string;
  morning: TimePeriodData;
  afternoon: TimePeriodData;
  evening: TimePeriodData;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * HeatMapView Component
 *
 * Purpose: Display home collection slots in a heat map format
 *
 * Features:
 * - Three columns: Morning, Afternoon, Evening
 * - Fixed left column for area names
 * - Virtual scrolling for rows
 * - Heat intensity based on booking percentage
 *
 * Usage:
 * ```tsx
 * <HeatMapView
 *   slots={slots}
 *   onCellClick={handleCellClick}
 * />
 * ```
 */
export function HeatMapView({ slots, onCellClick }: HeatMapViewProps) {
  // ==========================================================================
  // SECTION 3: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Determine time period from time window
   * Morning: 06:00-12:00
   * Afternoon: 12:00-17:00
   * Evening: 17:00-21:00
   */
  const getTimePeriod = (timeWindow: string): TimePeriod | null => {
    const startTime = timeWindow.split("-")[0];
    const hour = parseInt(startTime.split(":")[0], 10);

    if (hour >= 6 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 21) return "evening";

    return null;
  };

  /**
   * Calculate booking percentage for a slot
   */
  const calculateBookingPercentage = (slot: HomeCollectionSlot): number => {
    if (slot.maxCollections === 0) return 0;
    return Math.round((slot.bookedCount / slot.maxCollections) * 100);
  };

  /**
   * Calculate average booking percentage for a group of slots
   */
  const calculateAveragePercentage = (slots: HomeCollectionSlot[]): number => {
    if (slots.length === 0) return 0;

    const totalPercentage = slots.reduce((sum, slot) => {
      return sum + calculateBookingPercentage(slot);
    }, 0);

    return Math.round(totalPercentage / slots.length);
  };

  /**
   * Get background color class based on booking percentage
   * Uses Tailwind opacity classes for heat intensity
   */
  const getHeatColor = (percentage: number): string => {
    if (percentage === 0) return "bg-blue-500/0";
    if (percentage <= 10) return "bg-blue-500/10";
    if (percentage <= 20) return "bg-blue-500/20";
    if (percentage <= 30) return "bg-blue-500/30";
    if (percentage <= 40) return "bg-blue-500/40";
    if (percentage <= 50) return "bg-blue-500/50";
    if (percentage <= 60) return "bg-blue-500/60";
    if (percentage <= 70) return "bg-blue-500/70";
    if (percentage <= 80) return "bg-blue-500/80";
    if (percentage <= 90) return "bg-blue-500/90";
    return "bg-blue-500/100";
  };

  /**
   * Build heat map data structure with rows for each area
   */
  const heatMapData = useMemo((): AreaRowData[] => {
    // Group slots by area
    const areaMap = new Map<string, HomeCollectionSlot[]>();

    slots.forEach((slot) => {
      const key = `${slot.areaName}-${slot.areaCode}`;
      if (!areaMap.has(key)) {
        areaMap.set(key, []);
      }
      areaMap.get(key)!.push(slot);
    });

    // Build row data for each area
    const rows: AreaRowData[] = [];

    areaMap.forEach((areaSlots, key) => {
      const [areaName, areaCode] = key.split("-");

      // Group slots by time period
      const morningSlots = areaSlots.filter(
        (s) => getTimePeriod(s.timeWindow) === "morning",
      );
      const afternoonSlots = areaSlots.filter(
        (s) => getTimePeriod(s.timeWindow) === "afternoon",
      );
      const eveningSlots = areaSlots.filter(
        (s) => getTimePeriod(s.timeWindow) === "evening",
      );

      rows.push({
        areaName,
        areaCode,
        morning: {
          period: "morning",
          averagePercentage: calculateAveragePercentage(morningSlots),
          slotCount: morningSlots.length,
          slots: morningSlots,
        },
        afternoon: {
          period: "afternoon",
          averagePercentage: calculateAveragePercentage(afternoonSlots),
          slotCount: afternoonSlots.length,
          slots: afternoonSlots,
        },
        evening: {
          period: "evening",
          averagePercentage: calculateAveragePercentage(eveningSlots),
          slotCount: eveningSlots.length,
          slots: eveningSlots,
        },
      });
    });

    // Sort by area name
    return rows.sort((a, b) => a.areaName.localeCompare(b.areaName));
  }, [slots]);

  // ==========================================================================
  // SECTION 4: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle cell click
   */
  const handleCellClick = (
    period: TimePeriod,
    areaName: string,
    periodData: TimePeriodData,
  ) => {
    onCellClick?.(period, areaName, periodData.slots);
  };

  // ==========================================================================
  // SECTION 5: VIRTUAL LIST ROW RENDERER
  // ==========================================================================

  /**
   * Render a single row in the virtual list
   * Each row represents one area with cells for each time period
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
    const rowData = heatMapData[index];
    if (!rowData) return null;

    return (
      <div style={style} className="flex border-b" {...ariaAttributes}>
        {/* Fixed left column for area name */}
        <div className="sticky left-0 z-10 bg-white border-r flex items-center px-4 h-24 w-64 flex-shrink-0">
          <div className="flex flex-col">
            <span className="font-semibold text-sm truncate">
              {rowData.areaName}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              {rowData.areaCode}
            </span>
          </div>
        </div>

        {/* Time period cells */}
        <div className="flex flex-1">
          {/* Morning Cell */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`
                    flex-1 h-24 border-r border-gray-200
                    flex items-center justify-center
                    cursor-pointer
                    transition-all hover:opacity-80
                    ${getHeatColor(rowData.morning.averagePercentage)}
                  `}
                  onClick={() =>
                    handleCellClick(
                      "morning",
                      rowData.areaName,
                      rowData.morning,
                    )
                  }
                >
                  <div className="text-center">
                    <div className="font-semibold text-lg">
                      {rowData.morning.averagePercentage}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {rowData.morning.slotCount} slots
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="space-y-2">
                  <p className="font-semibold">{rowData.areaName} - Morning</p>
                  <p className="text-sm">Time: 06:00 - 12:00</p>
                  <p className="text-sm">
                    Average Booking: {rowData.morning.averagePercentage}%
                  </p>
                  <p className="text-sm">Slots: {rowData.morning.slotCount}</p>
                  {rowData.morning.slots.length > 0 && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs font-semibold mb-1">
                        Individual Slots:
                      </p>
                      {rowData.morning.slots.slice(0, 3).map((slot) => (
                        <p key={slot.id} className="text-xs">
                          {slot.timeWindow}: {slot.bookedCount}/
                          {slot.maxCollections} (
                          {calculateBookingPercentage(slot)}%)
                        </p>
                      ))}
                      {rowData.morning.slots.length > 3 && (
                        <p className="text-xs text-muted-foreground">
                          +{rowData.morning.slots.length - 3} more
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Afternoon Cell */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`
                    flex-1 h-24 border-r border-gray-200
                    flex items-center justify-center
                    cursor-pointer
                    transition-all hover:opacity-80
                    ${getHeatColor(rowData.afternoon.averagePercentage)}
                  `}
                  onClick={() =>
                    handleCellClick(
                      "afternoon",
                      rowData.areaName,
                      rowData.afternoon,
                    )
                  }
                >
                  <div className="text-center">
                    <div className="font-semibold text-lg">
                      {rowData.afternoon.averagePercentage}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {rowData.afternoon.slotCount} slots
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="space-y-2">
                  <p className="font-semibold">
                    {rowData.areaName} - Afternoon
                  </p>
                  <p className="text-sm">Time: 12:00 - 17:00</p>
                  <p className="text-sm">
                    Average Booking: {rowData.afternoon.averagePercentage}%
                  </p>
                  <p className="text-sm">
                    Slots: {rowData.afternoon.slotCount}
                  </p>
                  {rowData.afternoon.slots.length > 0 && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs font-semibold mb-1">
                        Individual Slots:
                      </p>
                      {rowData.afternoon.slots.slice(0, 3).map((slot) => (
                        <p key={slot.id} className="text-xs">
                          {slot.timeWindow}: {slot.bookedCount}/
                          {slot.maxCollections} (
                          {calculateBookingPercentage(slot)}%)
                        </p>
                      ))}
                      {rowData.afternoon.slots.length > 3 && (
                        <p className="text-xs text-muted-foreground">
                          +{rowData.afternoon.slots.length - 3} more
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Evening Cell */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`
                    flex-1 h-24
                    flex items-center justify-center
                    cursor-pointer
                    transition-all hover:opacity-80
                    ${getHeatColor(rowData.evening.averagePercentage)}
                  `}
                  onClick={() =>
                    handleCellClick(
                      "evening",
                      rowData.areaName,
                      rowData.evening,
                    )
                  }
                >
                  <div className="text-center">
                    <div className="font-semibold text-lg">
                      {rowData.evening.averagePercentage}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {rowData.evening.slotCount} slots
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="space-y-2">
                  <p className="font-semibold">{rowData.areaName} - Evening</p>
                  <p className="text-sm">Time: 17:00 - 21:00</p>
                  <p className="text-sm">
                    Average Booking: {rowData.evening.averagePercentage}%
                  </p>
                  <p className="text-sm">Slots: {rowData.evening.slotCount}</p>
                  {rowData.evening.slots.length > 0 && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs font-semibold mb-1">
                        Individual Slots:
                      </p>
                      {rowData.evening.slots.slice(0, 3).map((slot) => (
                        <p key={slot.id} className="text-xs">
                          {slot.timeWindow}: {slot.bookedCount}/
                          {slot.maxCollections} (
                          {calculateBookingPercentage(slot)}%)
                        </p>
                      ))}
                      {rowData.evening.slots.length > 3 && (
                        <p className="text-xs text-muted-foreground">
                          +{rowData.evening.slots.length - 3} more
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // SECTION 6: RENDER LOGIC (Required)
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

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        {/* Header Row */}
        <div className="flex border-b bg-muted/50">
          {/* Fixed left header for area column */}
          <div className="sticky left-0 z-20 bg-muted/50 border-r flex items-center justify-center px-4 h-12 w-64 flex-shrink-0">
            <span className="font-semibold text-sm">Area</span>
          </div>

          {/* Time period headers */}
          <div className="flex flex-1">
            <div className="flex-1 h-12 border-r border-gray-200 flex items-center justify-center bg-muted/50">
              <span className="font-semibold text-sm">
                Morning (06:00-12:00)
              </span>
            </div>
            <div className="flex-1 h-12 border-r border-gray-200 flex items-center justify-center bg-muted/50">
              <span className="font-semibold text-sm">
                Afternoon (12:00-17:00)
              </span>
            </div>
            <div className="flex-1 h-12 flex items-center justify-center bg-muted/50">
              <span className="font-semibold text-sm">
                Evening (17:00-21:00)
              </span>
            </div>
          </div>
        </div>

        {/* Virtual Scrolling Heat Map Body */}
        <List
          rowComponent={Row}
          rowCount={heatMapData.length}
          rowHeight={96} // 24 * 4 = 96px (h-24)
          rowProps={{}}
          style={{ height: 600 }}
          overscanCount={3}
        />
      </Card>

      {/* Legend */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Booking Intensity:</span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">0%</span>
            <div className="flex gap-1">
              {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(
                (percentage) => (
                  <div
                    key={percentage}
                    className={`w-8 h-6 ${getHeatColor(percentage)}`}
                    title={`${percentage}%`}
                  />
                ),
              )}
            </div>
            <span className="text-xs text-muted-foreground">100%</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ============================================================================
// SECTION 7: EXPORT (Required)
// ============================================================================

export default HeatMapView;
