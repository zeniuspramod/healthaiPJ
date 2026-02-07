/**
 * Queue Filters
 * Location: apps/hospital/components/opd/queue/queue-filters.tsx
 *
 * Filter bar for the OPD queue dashboard. Allows filtering by
 * queue type, department, and provider. Emits filter changes
 * to the parent dashboard for SWR re-fetching.
 *
 * @module QueueFilters
 */

"use client";

import { useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Button,
} from "@healthai/ui";
import { RotateCcw } from "lucide-react";
import { QUEUE_TYPES, type QueryQueue } from "@/services/opd/queue";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for queue type filter options */
const QUEUE_TYPE_LABELS: Record<string, string> = {
  opd: "OPD",
  follow_up: "Follow-Up",
  emergency: "Emergency",
  teleconsult: "Teleconsult",
};

/** Placeholder value representing "all" (no filter) */
const ALL_VALUE = "__all__";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the QueueFilters component */
interface QueueFiltersProps {
  /** Current active filters */
  filters: QueryQueue;
  /** Callback when filters change */
  onFiltersChange: (filters: QueryQueue) => void;
  /** Available departments for the filter dropdown */
  departments?: Array<{ id: string; name: string }>;
  /** Available providers for the filter dropdown */
  providers?: Array<{ id: string; name: string }>;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Filter bar for OPD queue dashboard
 *
 * Provides dropdowns for queue type, department, and provider filtering.
 * Includes a reset button to clear all filters.
 *
 * @component
 * @param {QueueFiltersProps} props - Current filters, change handler, and options
 *
 * @example
 * ```tsx
 * <QueueFilters
 *   filters={currentFilters}
 *   onFiltersChange={setFilters}
 *   departments={departmentList}
 *   providers={providerList}
 * />
 * ```
 */
export function QueueFilters({
  filters,
  onFiltersChange,
  departments = [],
  providers = [],
}: QueueFiltersProps) {
  const handleReset = useCallback(() => {
    onFiltersChange({});
  }, [onFiltersChange]);

  const hasActiveFilters = Boolean(
    filters.queueType || filters.departmentId || filters.providerId,
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <QueueTypeSelect
        value={filters.queueType}
        onChange={(val) =>
          onFiltersChange({
            ...filters,
            queueType: val as QueryQueue["queueType"],
          })
        }
      />
      <DepartmentSelect
        value={filters.departmentId}
        departments={departments}
        onChange={(val) =>
          onFiltersChange({ ...filters, departmentId: val || undefined })
        }
      />
      <ProviderSelect
        value={filters.providerId}
        providers={providers}
        onChange={(val) =>
          onFiltersChange({ ...filters, providerId: val || undefined })
        }
      />
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={handleReset}>
          <RotateCcw className="h-4 w-4 mr-1" />
          Reset
        </Button>
      )}
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Queue type filter dropdown
 *
 * @component
 * @param props - Current value and change handler
 */
function QueueTypeSelect({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Select
      value={value ?? ALL_VALUE}
      onValueChange={(v) => onChange(v === ALL_VALUE ? undefined : v)}
    >
      <SelectTrigger className="w-[150px]">
        <SelectValue placeholder="Queue Type" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_VALUE}>All Types</SelectItem>
        {QUEUE_TYPES.map((type) => (
          <SelectItem key={type} value={type}>
            {QUEUE_TYPE_LABELS[type] ?? type}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Department filter dropdown
 *
 * @component
 * @param props - Current value, department list, and change handler
 */
function DepartmentSelect({
  value,
  departments,
  onChange,
}: {
  value?: string;
  departments: Array<{ id: string; name: string }>;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Select
      value={value ?? ALL_VALUE}
      onValueChange={(v) => onChange(v === ALL_VALUE ? undefined : v)}
    >
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Department" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_VALUE}>All Departments</SelectItem>
        {departments.map((dept) => (
          <SelectItem key={dept.id} value={dept.id}>
            {dept.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Provider filter dropdown
 *
 * @component
 * @param props - Current value, provider list, and change handler
 */
function ProviderSelect({
  value,
  providers,
  onChange,
}: {
  value?: string;
  providers: Array<{ id: string; name: string }>;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Select
      value={value ?? ALL_VALUE}
      onValueChange={(v) => onChange(v === ALL_VALUE ? undefined : v)}
    >
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Provider" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_VALUE}>All Providers</SelectItem>
        {providers.map((prov) => (
          <SelectItem key={prov.id} value={prov.id}>
            Dr. {prov.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
