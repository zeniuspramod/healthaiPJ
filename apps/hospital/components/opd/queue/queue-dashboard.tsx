/**
 * Queue Dashboard
 * Location: apps/hospital/components/opd/queue/queue-dashboard.tsx
 *
 * Main OPD queue dashboard with status lanes (waiting, called,
 * in-consultation, completed), summary stats, "Call Next" button,
 * and filter bar. Uses SWR polling for real-time updates.
 *
 * @module QueueDashboard
 */

"use client";

import { useState, useCallback } from "react";
import { useOpdQueue, useCallNext } from "@/lib/hooks/use-opd-queue";
import type { QueryQueue } from "@/services/opd/queue";
import { QueueFilters } from "./queue-filters";
import {
  DashboardHeader,
  SummaryStats,
  StatusLanes,
  LoadingSkeleton,
  ErrorState,
} from "./queue-dashboard-parts";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the QueueDashboard component */
interface QueueDashboardProps {
  /** Available departments for filter dropdown */
  departments?: Array<{ id: string; name: string }>;
  /** Available providers for filter dropdown */
  providers?: Array<{ id: string; name: string }>;
  /** Default provider ID for "Call Next" (e.g., logged-in doctor) */
  defaultProviderId?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Main OPD queue dashboard with real-time status lanes
 *
 * Displays today's queue tokens grouped by status with summary stats,
 * filter bar, and "Call Next" button. Polls every 5 seconds for updates.
 *
 * @component
 * @param {QueueDashboardProps} props - Filter options and default provider
 *
 * @example
 * ```tsx
 * <QueueDashboard
 *   departments={deptList}
 *   providers={providerList}
 *   defaultProviderId="doc_123"
 * />
 * ```
 */
export function QueueDashboard({
  departments,
  providers,
  defaultProviderId,
}: QueueDashboardProps) {
  const [filters, setFilters] = useState<QueryQueue>({});
  const { data, error, isLoading, mutate } = useOpdQueue(filters);
  const { trigger: callNext, isMutating: isCallingNext } = useCallNext();

  const handleCallNext = useCallback(async () => {
    const providerId = filters.providerId ?? defaultProviderId;
    if (!providerId) return;
    await callNext({ providerId });
    await mutate();
  }, [callNext, mutate, filters.providerId, defaultProviderId]);

  if (error) return <ErrorState message={error.message} />;

  return (
    <div className="space-y-4">
      <DashboardHeader
        onCallNext={handleCallNext}
        isCallingNext={isCallingNext}
        hasProvider={Boolean(filters.providerId ?? defaultProviderId)}
        waitingCount={data?.summary.waitingCount ?? 0}
      />
      <QueueFilters
        filters={filters}
        onFiltersChange={setFilters}
        departments={departments}
        providers={providers}
      />
      {isLoading ? <LoadingSkeleton /> : null}
      {data && <SummaryStats summary={data.summary} />}
      {data && <StatusLanes data={data} onMutate={mutate} />}
    </div>
  );
}
