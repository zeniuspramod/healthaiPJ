/**
 * FilterPanel Component
 *
 * MANDATORY: Follows component-template.tsx structure
 * Uses ONLY @healthai/ui components
 *
 * Purpose: Provide comprehensive filtering controls for home collection slots
 *
 * Features:
 * - Collapsible panel (default collapsed)
 * - Date picker for selecting slot date
 * - Area search with autocomplete
 * - Pincode search
 * - Multi-select area filter
 * - Start time and end time dropdowns
 * - Status filter (Available, Partially Booked, Full)
 * - Capacity threshold filter
 */

"use client";

import { useState, useEffect, useMemo } from "react";
// MANDATORY: Import UI components from shared package
import {
  Button,
  Card,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import { X, ChevronDown, Filter } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Filter state interface
 */
export interface FilterState {
  date: string; // ISO date string
  areas: string[]; // area IDs
  pincodes: string[]; // area codes
  startTime?: string; // e.g., "09:00"
  endTime?: string; // e.g., "17:00"
  statuses: ("available" | "partial" | "full")[];
  capacityThreshold?: {
    operator: "lt" | "lte" | "gt" | "gte";
    value: number; // percentage
  };
}

/**
 * Serviceable area interface
 */
export interface ServiceableArea {
  id: string;
  areaName: string;
  pincode: string;
  isActive: boolean;
}

/**
 * Component props interface
 */
interface FilterPanelProps {
  // Current filter state
  filters: FilterState;

  // Callback when filters change
  onFilterChange: (filters: FilterState) => void;

  // Available serviceable areas
  areas: ServiceableArea[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * FilterPanel Component
 *
 * Purpose: Provide comprehensive filtering controls for home collection slots
 *
 * Features:
 * - Collapsible panel (default collapsed)
 * - Date picker for selecting slot date
 * - Area search with autocomplete
 * - Pincode search
 * - Multi-select area filter
 * - Start time and end time dropdowns
 * - Status filter (Available, Partially Booked, Full)
 * - Capacity threshold filter
 *
 * Usage:
 * ```tsx
 * <FilterPanel
 *   filters={filterState}
 *   onFilterChange={setFilterState}
 *   areas={serviceableAreas}
 * />
 * ```
 */
export function FilterPanel({
  filters,
  onFilterChange,
  areas,
}: FilterPanelProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Collapsible state (default collapsed)
  const [isOpen, setIsOpen] = useState(false);

  // Area search state
  const [areaSearchQuery, setAreaSearchQuery] = useState("");
  const [areaPopoverOpen, setAreaPopoverOpen] = useState(false);

  // Pincode search state
  const [pincodeSearch, setPincodeSearch] = useState("");

  // Capacity threshold state
  const [thresholdOperator, setThresholdOperator] = useState<
    "lt" | "lte" | "gt" | "gte"
  >(filters.capacityThreshold?.operator || "gte");
  const [thresholdValue, setThresholdValue] = useState<string>(
    filters.capacityThreshold?.value?.toString() || "",
  );

  // ==========================================================================
  // SECTION 4: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle filter change
   *
   * @param key - Filter key to update
   * @param value - New filter value
   */
  const handleFilterChange = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) => {
    onFilterChange({
      ...filters,
      [key]: value,
    });
  };

  /**
   * Handle date change
   */
  const handleDateChange = (date: string) => {
    handleFilterChange("date", date);
  };

  /**
   * Handle area selection toggle
   */
  const handleAreaToggle = (areaId: string) => {
    const currentAreas = filters.areas || [];
    const newAreas = currentAreas.includes(areaId)
      ? currentAreas.filter((id) => id !== areaId)
      : [...currentAreas, areaId];

    handleFilterChange("areas", newAreas);
  };

  /**
   * Handle status toggle
   */
  const handleStatusToggle = (status: "available" | "partial" | "full") => {
    const currentStatuses = filters.statuses || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter((s) => s !== status)
      : [...currentStatuses, status];

    handleFilterChange("statuses", newStatuses);
  };

  /**
   * Handle pincode search change
   */
  const handlePincodeSearchChange = (value: string) => {
    setPincodeSearch(value);
    if (value) {
      handleFilterChange("pincodes", [value]);
    } else {
      handleFilterChange("pincodes", []);
    }
  };

  /**
   * Handle threshold operator change
   */
  const handleThresholdOperatorChange = (
    operator: "lt" | "lte" | "gt" | "gte",
  ) => {
    setThresholdOperator(operator);
    if (thresholdValue && !isNaN(Number(thresholdValue))) {
      const value = Number(thresholdValue);
      if (value >= 0 && value <= 100) {
        handleFilterChange("capacityThreshold", {
          operator,
          value,
        });
      }
    }
  };

  /**
   * Handle threshold value change
   */
  const handleThresholdValueChange = (value: string) => {
    setThresholdValue(value);
    if (value && !isNaN(Number(value))) {
      const numValue = Number(value);
      if (numValue >= 0 && numValue <= 100) {
        handleFilterChange("capacityThreshold", {
          operator: thresholdOperator,
          value: numValue,
        });
      }
    } else if (value === "") {
      handleFilterChange("capacityThreshold", undefined);
    }
  };

  /**
   * Handle clear all filters
   */
  const handleClearAll = () => {
    const today = new Date().toISOString().split("T")[0];
    onFilterChange({
      date: today,
      areas: [],
      pincodes: [],
      startTime: undefined,
      endTime: undefined,
      statuses: [],
      capacityThreshold: undefined,
    });
    setAreaSearchQuery("");
    setPincodeSearch("");
    setThresholdValue("");
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Filter areas based on search query
   */
  const filteredAreas = useMemo(() => {
    if (!areaSearchQuery) return areas;

    const query = areaSearchQuery.toLowerCase();
    return areas.filter(
      (area) =>
        area.areaName.toLowerCase().includes(query) ||
        area.pincode.toLowerCase().includes(query),
    );
  }, [areas, areaSearchQuery]);

  /**
   * Get selected area names for display
   */
  const selectedAreaNames = useMemo(() => {
    if (!filters.areas || filters.areas.length === 0) return "All Areas";

    const names = filters.areas
      .map((id) => areas.find((a) => a.id === id)?.areaName)
      .filter(Boolean);

    if (names.length === 0) return "All Areas";
    if (names.length === 1) return names[0];
    return `${names.length} areas selected`;
  }, [filters.areas, areas]);

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = useMemo(() => {
    return (
      (filters.areas && filters.areas.length > 0) ||
      (filters.pincodes && filters.pincodes.length > 0) ||
      filters.startTime !== undefined ||
      filters.endTime !== undefined ||
      (filters.statuses && filters.statuses.length > 0) ||
      filters.capacityThreshold !== undefined
    );
  }, [filters]);

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Generate time options (00:00 to 23:00)
  const timeOptions = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, "0");
    return `${hour}:00`;
  });

  return (
    <Card className="p-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        {/* Header with Clear All button */}
        <div className="flex items-center justify-between">
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="p-0 h-auto hover:bg-transparent"
            >
              <Filter className="h-4 w-4 mr-2" />
              <h3 className="text-sm font-semibold">Filters</h3>
              <ChevronDown
                className={`h-4 w-4 ml-2 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </Button>
          </CollapsibleTrigger>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="h-8 px-2 text-xs"
            >
              <X className="h-3 w-3 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        <CollapsibleContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-4">
            {/* Date Picker */}
            <div className="space-y-2">
              <Label htmlFor="filter-date" className="text-xs font-medium">
                Date
              </Label>
              <Input
                id="filter-date"
                type="date"
                value={filters.date}
                onChange={(e) => handleDateChange(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {/* Area Multi-Select */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Areas</Label>
              <Popover open={areaPopoverOpen} onOpenChange={setAreaPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={areaPopoverOpen}
                    className="w-full justify-between h-9 text-sm font-normal"
                  >
                    <span className="truncate">{selectedAreaNames}</span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0" align="start">
                  <Command>
                    <CommandInput
                      placeholder="Search areas..."
                      value={areaSearchQuery}
                      onValueChange={setAreaSearchQuery}
                    />
                    <CommandList>
                      <CommandEmpty>No areas found.</CommandEmpty>
                      <CommandGroup>
                        {filteredAreas.map((area) => (
                          <CommandItem
                            key={area.id}
                            onSelect={() => handleAreaToggle(area.id)}
                            className="cursor-pointer"
                          >
                            <div className="flex items-center gap-2 flex-1">
                              <Checkbox
                                checked={filters.areas?.includes(area.id)}
                                onCheckedChange={() =>
                                  handleAreaToggle(area.id)
                                }
                                onClick={(e) => e.stopPropagation()}
                              />
                              <div className="flex-1">
                                <div className="text-sm font-medium">
                                  {area.areaName}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {area.pincode}
                                </div>
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Pincode Search */}
            <div className="space-y-2">
              <Label htmlFor="filter-pincode" className="text-xs font-medium">
                Pincode
              </Label>
              <Input
                id="filter-pincode"
                type="text"
                placeholder="Search by pincode..."
                value={pincodeSearch}
                onChange={(e) => handlePincodeSearchChange(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {/* Start Time */}
            <div className="space-y-2">
              <Label
                htmlFor="filter-start-time"
                className="text-xs font-medium"
              >
                Start Time
              </Label>
              <Select
                value={filters.startTime || "any"}
                onValueChange={(value) =>
                  handleFilterChange(
                    "startTime",
                    value === "any" ? undefined : value,
                  )
                }
              >
                <SelectTrigger id="filter-start-time" className="h-9 text-sm">
                  <SelectValue placeholder="Any time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any time</SelectItem>
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* End Time */}
            <div className="space-y-2">
              <Label htmlFor="filter-end-time" className="text-xs font-medium">
                End Time
              </Label>
              <Select
                value={filters.endTime || "any"}
                onValueChange={(value) =>
                  handleFilterChange(
                    "endTime",
                    value === "any" ? undefined : value,
                  )
                }
              >
                <SelectTrigger id="filter-end-time" className="h-9 text-sm">
                  <SelectValue placeholder="Any time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any time</SelectItem>
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Status</Label>
              <div className="space-y-2 border rounded-md p-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="status-available"
                    checked={filters.statuses?.includes("available")}
                    onCheckedChange={() => handleStatusToggle("available")}
                  />
                  <Label
                    htmlFor="status-available"
                    className="text-sm font-normal cursor-pointer"
                  >
                    Available (0-30%)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="status-partial"
                    checked={filters.statuses?.includes("partial")}
                    onCheckedChange={() => handleStatusToggle("partial")}
                  />
                  <Label
                    htmlFor="status-partial"
                    className="text-sm font-normal cursor-pointer"
                  >
                    Partially Booked (31-99%)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="status-full"
                    checked={filters.statuses?.includes("full")}
                    onCheckedChange={() => handleStatusToggle("full")}
                  />
                  <Label
                    htmlFor="status-full"
                    className="text-sm font-normal cursor-pointer"
                  >
                    Full (100%)
                  </Label>
                </div>
              </div>
            </div>

            {/* Capacity Threshold */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Capacity Threshold</Label>
              <div className="flex gap-2">
                <Select
                  value={thresholdOperator}
                  onValueChange={handleThresholdOperatorChange}
                >
                  <SelectTrigger className="w-[100px] h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gte">≥</SelectItem>
                    <SelectItem value="gt">&gt;</SelectItem>
                    <SelectItem value="lte">≤</SelectItem>
                    <SelectItem value="lt">&lt;</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0-100%"
                  value={thresholdValue}
                  onChange={(e) => handleThresholdValueChange(e.target.value)}
                  className="h-9 text-sm flex-1"
                />
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default FilterPanel;
