/**
 * Referral List Component
 * Location: apps/hospital/components/opd/referral/referral-list.tsx
 *
 * Displays a paginated list of outgoing referrals with status badges,
 * patient name, referral type, urgency, reason, and target details.
 * Supports filtering by status.
 *
 * @module ReferralList
 *
 * Requirements: 8.4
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
import {
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Building2,
  User,
} from "lucide-react";
import { usePendingReferrals } from "@/lib/hooks/use-referrals";
import type { QueryReferrals, ReferralResponse } from "@/services/opd/referral";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Available status filter options */
const STATUS_FILTERS = [
  { label: "All", value: undefined },
  { label: "Pending", value: "pending" as const },
  { label: "Accepted", value: "accepted" as const },
  { label: "Completed", value: "completed" as const },
  { label: "Cancelled", value: "cancelled" as const },
] as const;

/** Maps referral status to badge variant and label */
const STATUS_BADGE_MAP: Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    label: string;
  }
> = {
  pending: { variant: "default", label: "Pending" },
  accepted: { variant: "secondary", label: "Accepted" },
  completed: { variant: "outline", label: "Completed" },
  cancelled: { variant: "destructive", label: "Cancelled" },
};

/** Maps urgency level to badge variant */
const URGENCY_BADGE_MAP: Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    label: string;
  }
> = {
  routine: { variant: "outline", label: "Routine" },
  urgent: { variant: "secondary", label: "Urgent" },
  emergency: { variant: "destructive", label: "Emergency" },
};

/** Default items per page */
const DEFAULT_PAGE_SIZE = 20;

// =============================================================================
// TYPES
// =============================================================================

/** Valid status filter values */
type StatusFilter =
  | "pending"
  | "accepted"
  | "completed"
  | "cancelled"
  | undefined;

/** Props for the ReferralList component */
interface ReferralListProps {
  /** Optional initial query filters */
  initialQuery?: Partial<QueryReferrals>;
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
  activeStatus: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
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
 * Renders the referral target info (department/specialty or external facility)
 *
 * @component
 * @param props - Target info props
 * @param props.item - Referral response data
 */
function ReferralTarget({ item }: { item: ReferralResponse }): React.ReactNode {
  if (item.referralType === "external") {
    return (
      <span className="flex items-center gap-1">
        <Building2 className="h-3 w-3" />
        {item.referredToFacility ?? "External Facility"}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1">
      <User className="h-3 w-3" />
      {item.referredToSpecialty ?? "Department"}
    </span>
  );
}

/**
 * Renders a single referral row with patient info, target, urgency, and status
 *
 * @component
 * @param props - Row props
 * @param props.item - Referral response data
 */
function ReferralRow({ item }: { item: ReferralResponse }): React.ReactNode {
  const statusBadge = STATUS_BADGE_MAP[item.status] ?? {
    variant: "outline" as const,
    label: item.status,
  };
  const urgencyBadge = URGENCY_BADGE_MAP[item.urgency] ?? {
    variant: "outline" as const,
    label: item.urgency,
  };
  const formattedDate = formatReferralDate(item.referralDate);

  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{item.patientName}</p>
          <Badge
            variant={item.referralType === "internal" ? "secondary" : "outline"}
          >
            {item.referralType === "internal" ? "Internal" : "External"}
          </Badge>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <ReferralTarget item={item} />
          <span>{formattedDate}</span>
        </div>
        {item.referralReason && (
          <p className="text-xs text-muted-foreground line-clamp-1">
            Reason: {item.referralReason}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Badge variant={urgencyBadge.variant}>{urgencyBadge.label}</Badge>
        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
      </div>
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
 * Formats a referral date for display (DD/MM/YYYY — India format)
 *
 * @param date - Date to format
 * @returns Formatted date string
 */
function formatReferralDate(date: Date | string): string {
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
 * Referral tracking list with status filtering and pagination
 *
 * Displays outgoing referrals in a list with patient name, referral type
 * (internal/external), target department or facility, urgency badge,
 * reason, and status badge. Supports filtering by status and paginated
 * navigation.
 *
 * @component
 * @param {ReferralListProps} props - Component props
 * @param {Partial<QueryReferrals>} [props.initialQuery] - Optional initial query filters
 *
 * @example
 * ```tsx
 * <ReferralList initialQuery={{ status: 'pending' }} />
 * ```
 */
export function ReferralList({
  initialQuery,
}: ReferralListProps): React.ReactNode {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    initialQuery?.status as StatusFilter,
  );
  const [page, setPage] = useState(1);

  const query: QueryReferrals = {
    ...initialQuery,
    status: statusFilter,
    page,
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { data, isLoading, error } = usePendingReferrals(query);

  const handleStatusChange = useCallback((status: StatusFilter) => {
    setStatusFilter(status);
    setPage(1);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ArrowRightLeft className="h-5 w-5" />
          Referrals
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <StatusFilterBar
          activeStatus={statusFilter}
          onStatusChange={handleStatusChange}
        />

        {isLoading && (
          <p className="text-sm text-muted-foreground">Loading referrals…</p>
        )}

        {error && (
          <p className="text-sm text-destructive">
            Failed to load referrals. Please try again.
          </p>
        )}

        {data && data.items.length === 0 && (
          <p className="text-sm text-muted-foreground">No referrals found.</p>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-3">
            {data.items.map((item) => (
              <ReferralRow key={item.id} item={item} />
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
