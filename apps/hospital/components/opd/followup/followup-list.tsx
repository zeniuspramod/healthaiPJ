/**
 * Follow-Up List Component
 * Location: apps/hospital/components/opd/followup/followup-list.tsx
 *
 * Displays a paginated list of follow-up appointments with status badges,
 * patient/provider names, dates, and reasons. Supports filtering by status.
 *
 * @module FollowUpList
 *
 * Requirements: 7.5
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
} from "@healthai/ui";
import { Calendar, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { useFollowUps } from "@/lib/hooks/use-followups";
import type { QueryFollowUps, FollowUpResponse } from "@/services/opd/followup";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Available status filter options */
const STATUS_FILTERS = [
  { label: "All", value: undefined },
  { label: "Scheduled", value: "SCHEDULED" as const },
  { label: "Completed", value: "COMPLETED" as const },
  { label: "No Show", value: "NO_SHOW" as const },
  { label: "Cancelled", value: "CANCELLED" as const },
];

/** Maps follow-up status to badge variant and label */
const STATUS_BADGE_MAP: Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    label: string;
  }
> = {
  SCHEDULED: { variant: "default", label: "Scheduled" },
  COMPLETED: { variant: "secondary", label: "Completed" },
  NO_SHOW: { variant: "destructive", label: "No Show" },
  CANCELLED: { variant: "outline", label: "Cancelled" },
};

/** Default items per page */
const DEFAULT_PAGE_SIZE = 20;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the FollowUpList component */
interface FollowUpListProps {
  /** Optional initial query filters */
  initialQuery?: Partial<QueryFollowUps>;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Status filter bar with selectable status chips
 *
 * @component
 * @param props - Filter bar props
 * @param props.activeStatus - Currently selected status filter
 * @param props.onStatusChange - Callback when a status filter is selected
 */
function StatusFilterBar({
  activeStatus,
  onStatusChange,
}: {
  activeStatus: string | undefined;
  onStatusChange: (
    status: "SCHEDULED" | "COMPLETED" | "NO_SHOW" | "CANCELLED" | undefined,
  ) => void;
}): React.ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {STATUS_FILTERS.map((filter) => (
        <Button
          key={filter.label}
          variant={activeStatus === filter.value ? "default" : "outline"}
          size="sm"
          onClick={() => onStatusChange(filter.value)}
        >
          {filter.label}
        </Button>
      ))}
    </div>
  );
}

/**
 * Renders a single follow-up row with patient info, date, reason, and status badge
 *
 * @component
 * @param props - Row props
 * @param props.item - Follow-up response data
 */
function FollowUpRow({ item }: { item: FollowUpResponse }): React.ReactNode {
  const badge = STATUS_BADGE_MAP[item.status] ?? {
    variant: "outline" as const,
    label: item.status,
  };
  const formattedDate = formatFollowUpDate(item.followUpDate);

  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div className="flex-1 space-y-1">
        <p className="text-sm font-medium">
          {item.patientName ?? "Unknown Patient"}
        </p>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formattedDate}
          </span>
          {item.providerName && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Dr. {item.providerName}
            </span>
          )}
        </div>
        {item.followUpReason && (
          <p className="text-xs text-muted-foreground">
            Reason: {item.followUpReason}
          </p>
        )}
      </div>
      <Badge variant={badge.variant}>{badge.label}</Badge>
    </div>
  );
}

/**
 * Pagination controls with previous/next buttons and page info
 *
 * @component
 * @param props - Pagination props
 * @param props.page - Current page number
 * @param props.pageSize - Items per page
 * @param props.total - Total number of items
 * @param props.onPageChange - Callback when page changes
 */
function PaginationControls({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}): React.ReactNode {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-4">
      <p className="text-xs text-muted-foreground">
        Page {page} of {totalPages} · {total} total
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a follow-up date for display (DD/MM/YYYY — India format)
 *
 * @param date - Date to format
 * @returns Formatted date string
 */
function formatFollowUpDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Follow-up tracking list with status filtering and pagination
 *
 * Displays follow-up appointments in a list grouped by status with
 * patient name, provider name, follow-up date, reason, and status badge.
 * Supports filtering by status and paginated navigation.
 *
 * @component
 * @param {FollowUpListProps} props - Component props
 * @param {Partial<QueryFollowUps>} [props.initialQuery] - Optional initial query filters
 *
 * @example
 * ```tsx
 * <FollowUpList initialQuery={{ status: 'SCHEDULED' }} />
 * ```
 */
export function FollowUpList({
  initialQuery,
}: FollowUpListProps): React.ReactNode {
  const [statusFilter, setStatusFilter] = useState<
    "SCHEDULED" | "COMPLETED" | "NO_SHOW" | "CANCELLED" | undefined
  >(initialQuery?.status);
  const [page, setPage] = useState(1);

  const query: QueryFollowUps = {
    ...initialQuery,
    status: statusFilter,
    page,
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { data, isLoading, error } = useFollowUps(query);

  const handleStatusChange = useCallback(
    (
      status: "SCHEDULED" | "COMPLETED" | "NO_SHOW" | "CANCELLED" | undefined,
    ) => {
      setStatusFilter(status);
      setPage(1);
    },
    [],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="h-5 w-5" />
          Follow-Up Appointments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <StatusFilterBar
          activeStatus={statusFilter}
          onStatusChange={handleStatusChange}
        />

        {isLoading && (
          <p className="text-sm text-muted-foreground">Loading follow-ups…</p>
        )}

        {error && (
          <p className="text-sm text-destructive">
            Failed to load follow-ups. Please try again.
          </p>
        )}

        {data && data.items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No follow-up appointments found.
          </p>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-3">
            {data.items.map((item) => (
              <FollowUpRow key={item.id} item={item} />
            ))}
          </div>
        )}

        {data && (
          <PaginationControls
            page={page}
            pageSize={DEFAULT_PAGE_SIZE}
            total={data.total}
            onPageChange={setPage}
          />
        )}
      </CardContent>
    </Card>
  );
}
