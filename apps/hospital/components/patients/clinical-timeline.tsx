/**
 * Clinical Timeline
 * Location: apps/hospital/components/patients/clinical-timeline.tsx
 *
 * Displays a chronological timeline of clinical events for a patient.
 * Supports filtering by event type, keyword search, and pagination.
 * Events are normalized from Appointments, MedicalRecords, Prescriptions,
 * Diagnoses, and Documents.
 *
 * @module ClinicalTimeline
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
  Input,
  Skeleton,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import {
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { usePatientTimeline } from "@/lib/hooks/use-patients";
import {
  TIMELINE_EVENT_TYPES,
  type TimelineEvent,
} from "@/services/timeline/timeline.contract";
import { TimelineEventCard } from "./clinical-timeline-event";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Sentinel value for "all types" filter */
const ALL_TYPES_VALUE = "all";

/** Display labels for event type filter dropdown */
const FILTER_LABELS: Record<string, string> = {
  opd: "OPD",
  ipd: "IPD",
  emergency: "Emergency",
  teleconsult: "Teleconsult",
  home_visit: "Home Visit",
  lab_order: "Lab Order",
  prescription: "Prescription",
  diagnosis: "Diagnosis",
  document: "Document",
};

// =============================================================================
// TYPES
// =============================================================================

interface ClinicalTimelineProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Clinical timeline with filtering, search, and pagination
 *
 * Displays chronological clinical events for a patient with type-based
 * icons and color coding. Supports filtering by event type and keyword search.
 *
 * @component
 * @param {ClinicalTimelineProps} props - Patient ID to load timeline for
 *
 * @example
 * ```tsx
 * <ClinicalTimeline patientId="patient_123" />
 * ```
 */
export function ClinicalTimeline({ patientId }: ClinicalTimelineProps) {
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

  const { data, error, isLoading } = usePatientTimeline(patientId, {
    type: typeFilter,
    keyword: keyword || undefined,
    page,
    pageSize: 20,
  });

  const handleTypeChange = useCallback((value: string) => {
    setTypeFilter(value === ALL_TYPES_VALUE ? undefined : value);
    setPage(1);
  }, []);

  const handleSearch = useCallback((value: string) => {
    setKeyword(value);
    setPage(1);
  }, []);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Clinical Timeline</CardTitle>
          {data?.pagination && (
            <Badge variant="secondary" className="ml-auto">
              {data.pagination.total} events
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <TimelineFilters
          typeFilter={typeFilter}
          keyword={keyword}
          onTypeChange={handleTypeChange}
          onKeywordChange={handleSearch}
        />
        <TimelineContent
          events={data?.data}
          error={error}
          isLoading={isLoading}
        />
        {data?.pagination && data.pagination.totalPages > 1 && (
          <TimelinePagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            hasNext={data.pagination.hasNext}
            hasPrevious={data.pagination.hasPrevious}
            onPageChange={setPage}
          />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Filter bar with event type dropdown and keyword search
 *
 * @component
 * @param props - Current filter values and change handlers
 */
function TimelineFilters({
  typeFilter,
  keyword,
  onTypeChange,
  onKeywordChange,
}: {
  typeFilter: string | undefined;
  keyword: string;
  onTypeChange: (value: string) => void;
  onKeywordChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <Select
        value={typeFilter ?? ALL_TYPES_VALUE}
        onValueChange={onTypeChange}
      >
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="All types" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TYPES_VALUE}>All types</SelectItem>
          {TIMELINE_EVENT_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {FILTER_LABELS[t] ?? t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search events..."
          value={keyword}
          onChange={(e) => onKeywordChange(e.target.value)}
          className="pl-9"
        />
      </div>
    </div>
  );
}

/**
 * Main content area — renders event list, loading, error, or empty state
 *
 * @component
 * @param props - Events array, error, and loading flag
 */
function TimelineContent({
  events,
  error,
  isLoading,
}: {
  events: TimelineEvent[] | undefined;
  error: Error | undefined;
  isLoading: boolean;
}) {
  if (isLoading) return <TimelineSkeleton />;
  if (error) {
    return (
      <div className="flex flex-col items-center py-8 space-y-2">
        <AlertCircle className="h-8 w-8 text-destructive" />
        <p className="text-sm text-muted-foreground">{error.message}</p>
      </div>
    );
  }
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 space-y-2">
        <Clock className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          No timeline events found
        </p>
      </div>
    );
  }

  return (
    <div className="relative pl-6 border-l-2 border-muted space-y-4">
      {events.map((event) => (
        <TimelineEventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

/**
 * Pagination controls for timeline
 *
 * @component
 * @param props - Current page, total pages, and navigation flags
 */
function TimelinePagination({
  page,
  totalPages,
  hasNext,
  hasPrevious,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between pt-2">
      <p className="text-xs text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!hasPrevious}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasNext}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// =============================================================================
// STATE COMPONENTS
// =============================================================================

/**
 * Loading skeleton for timeline events
 *
 * @component
 */
export function TimelineSkeleton() {
  return (
    <div className="space-y-4 pl-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="h-6 w-6 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-48" />
          </div>
        </div>
      ))}
    </div>
  );
}
