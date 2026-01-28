/**
 * ListView Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Purpose: Display home collection slots grouped by serviceable area with collapsible sections
 *
 * Features:
 * - Groups slots by serviceable area using Collapsible
 * - Shows area name, pincode, and slot count in header using Badge
 * - Expand/collapse all functionality using Button
 * - Uses ONLY @healthai/ui components
 */

"use client";

import { useState, useMemo } from "react";
// MANDATORY: Import UI components from shared package
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import {
  ChevronDown,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
} from "lucide-react";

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
interface ListViewProps {
  /** Array of home collection slots to display */
  slots: HomeCollectionSlot[];
  /** Callback when a slot is clicked */
  onSlotClick?: (slot: HomeCollectionSlot) => void;
}

/**
 * Grouped slots by area
 */
interface GroupedSlots {
  areaName: string;
  areaCode: string;
  slots: HomeCollectionSlot[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ListView Component
 *
 * Purpose: Display home collection slots grouped by serviceable area
 *
 * Features:
 * - Groups slots by serviceable area using Collapsible
 * - Shows area name, pincode, and slot count in header using Badge
 * - Expand/collapse all button using Button
 * - Click on slot row to view details
 *
 * Usage:
 * ```tsx
 * <ListView
 *   slots={slots}
 *   onSlotClick={handleSlotClick}
 * />
 * ```
 */
export function ListView({ slots, onSlotClick }: ListViewProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Track which area groups are expanded
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());

  // Track if all areas are expanded
  const [allExpanded, setAllExpanded] = useState(false);

  // ==========================================================================
  // SECTION 4: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Group slots by serviceable area
   */
  const groupedSlots = useMemo((): GroupedSlots[] => {
    const groups = new Map<string, GroupedSlots>();

    slots.forEach((slot) => {
      const key = `${slot.areaName}-${slot.areaCode}`;

      if (!groups.has(key)) {
        groups.set(key, {
          areaName: slot.areaName,
          areaCode: slot.areaCode,
          slots: [],
        });
      }

      groups.get(key)!.slots.push(slot);
    });

    // Sort groups by area name
    return Array.from(groups.values()).sort((a, b) =>
      a.areaName.localeCompare(b.areaName),
    );
  }, [slots]);

  /**
   * Calculate booking percentage for a slot
   */
  const calculateBookingPercentage = (slot: HomeCollectionSlot): number => {
    if (slot.maxCollections === 0) return 0;
    return Math.round((slot.bookedCount / slot.maxCollections) * 100);
  };

  /**
   * Get status badge variant based on booking percentage
   */
  const getStatusBadgeVariant = (
    slot: HomeCollectionSlot,
  ): "default" | "secondary" | "destructive" => {
    if (!slot.isActive) return "destructive";

    const percentage = calculateBookingPercentage(slot);
    if (percentage >= 100) return "secondary";
    return "default";
  };

  /**
   * Get status text for a slot
   */
  const getStatusText = (slot: HomeCollectionSlot): string => {
    if (!slot.isActive) return "Inactive";

    const percentage = calculateBookingPercentage(slot);
    if (percentage >= 100) return "Full";
    if (percentage > 0) return "Partial";
    return "Available";
  };

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle expand/collapse all areas
   */
  const handleToggleAll = () => {
    if (allExpanded) {
      // Collapse all
      setExpandedAreas(new Set());
      setAllExpanded(false);
    } else {
      // Expand all
      const allAreaKeys = groupedSlots.map(
        (g) => `${g.areaName}-${g.areaCode}`,
      );
      setExpandedAreas(new Set<string>(allAreaKeys));
      setAllExpanded(true);
    }
  };

  /**
   * Handle area group expand/collapse
   */
  const handleAreaToggle = (areaKey: string, isOpen: boolean) => {
    const newExpanded = new Set(expandedAreas);

    if (isOpen) {
      newExpanded.add(areaKey);
    } else {
      newExpanded.delete(areaKey);
    }

    setExpandedAreas(newExpanded);

    // Update allExpanded state
    setAllExpanded(newExpanded.size === groupedSlots.length);
  };

  /**
   * Handle slot row click
   */
  const handleSlotRowClick = (slot: HomeCollectionSlot) => {
    onSlotClick?.(slot);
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

  return (
    <div className="space-y-4">
      {/* Expand/Collapse All Button */}
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={handleToggleAll}>
          {allExpanded ? (
            <>
              <ChevronsUp className="mr-2 h-4 w-4" />
              Collapse All
            </>
          ) : (
            <>
              <ChevronsDown className="mr-2 h-4 w-4" />
              Expand All
            </>
          )}
        </Button>
      </div>

      {/* Grouped Slots List */}
      <div className="space-y-2">
        {groupedSlots.map((group) => {
          const areaKey = `${group.areaName}-${group.areaCode}`;
          const isExpanded = expandedAreas.has(areaKey);

          return (
            <Card key={areaKey}>
              <Collapsible
                open={isExpanded}
                onOpenChange={(open) => handleAreaToggle(areaKey, open)}
              >
                {/* Area Header */}
                <div className="flex items-center justify-between p-4 border-b">
                  <div className="flex items-center gap-3 flex-1">
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-0 h-auto hover:bg-transparent"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        )}
                      </Button>
                    </CollapsibleTrigger>

                    <div className="flex items-center gap-2 flex-1">
                      <h3 className="font-semibold text-base">
                        {group.areaName}
                      </h3>
                      <span className="text-sm text-muted-foreground font-mono">
                        ({group.areaCode})
                      </span>
                      <Badge variant="outline" className="ml-2">
                        {group.slots.length}{" "}
                        {group.slots.length === 1 ? "slot" : "slots"}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Slots Table */}
                <CollapsibleContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Time Window</TableHead>
                          <TableHead className="text-right">Capacity</TableHead>
                          <TableHead className="text-right">Booked</TableHead>
                          <TableHead className="text-right">
                            Available
                          </TableHead>
                          <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.slots.map((slot) => {
                          const percentage = calculateBookingPercentage(slot);
                          const available =
                            slot.maxCollections - slot.bookedCount;

                          return (
                            <TableRow
                              key={slot.id}
                              className="cursor-pointer hover:bg-muted/50"
                              onClick={() => handleSlotRowClick(slot)}
                            >
                              <TableCell className="font-medium">
                                {slot.timeWindow}
                              </TableCell>
                              <TableCell className="text-right">
                                {slot.maxCollections}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="font-semibold">
                                  {slot.bookedCount}
                                </span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({percentage}%)
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                {available}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant={getStatusBadgeVariant(slot)}>
                                  {getStatusText(slot)}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ListView;
