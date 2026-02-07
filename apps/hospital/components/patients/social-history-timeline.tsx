/**
 * Social History Timeline
 * Location: apps/hospital/components/patients/social-history-timeline.tsx
 *
 * Displays historical social history records as a timeline view.
 * Each entry shows what changed, when, and by whom.
 *
 * @module SocialHistoryTimeline
 */

"use client";

import useSWR from "swr";
import { Badge } from "@healthai/ui";
import { Clock, User } from "lucide-react";
import type { SocialHistoryRecordListResponse } from "@/services/social-history/social-history.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** API base path for social history */
const HISTORY_API_PATH = "/api/v1/patients";

/** Date formatter for history timestamps */
const HISTORY_DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Fields to display in the history diff */
const DISPLAY_FIELDS = [
  "smokingStatus",
  "alcoholUse",
  "tobaccoUse",
  "substanceUse",
  "dietType",
  "exerciseFrequency",
  "sleepDuration",
  "occupation",
  "educationLevel",
  "housingStatus",
  "financialStability",
] as const;

/** Human-readable labels for field names */
const FIELD_LABELS: Record<string, string> = {
  smokingStatus: "Smoking",
  alcoholUse: "Alcohol",
  tobaccoUse: "Tobacco",
  substanceUse: "Substance Use",
  dietType: "Diet",
  exerciseFrequency: "Exercise",
  sleepDuration: "Sleep",
  occupation: "Occupation",
  educationLevel: "Education",
  housingStatus: "Housing",
  financialStability: "Financial",
};

// =============================================================================
// TYPES
// =============================================================================

interface SocialHistoryTimelineProps {
  patientId: string;
}

// =============================================================================
// FETCHER
// =============================================================================

/**
 * Fetches social history records from the API
 *
 * @param url - API endpoint URL
 * @returns Parsed response data
 */
async function historyFetcher(
  url: string,
): Promise<SocialHistoryRecordListResponse> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load history");
  const json = await res.json();
  return json.data ?? json;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Timeline view of social history changes
 *
 * Shows each historical snapshot with recorded date, user, change note,
 * and the field values at that point in time.
 *
 * @component
 * @param {SocialHistoryTimelineProps} props - Patient ID
 *
 * @example
 * ```tsx
 * <SocialHistoryTimeline patientId="clx123abc" />
 * ```
 */
export function SocialHistoryTimeline({
  patientId,
}: SocialHistoryTimelineProps) {
  const { data, isLoading, error } = useSWR(
    `${HISTORY_API_PATH}/${patientId}/social-history/history`,
    historyFetcher,
    { revalidateOnFocus: false },
  );

  if (isLoading)
    return (
      <p className="text-xs text-muted-foreground py-2">Loading history...</p>
    );
  if (error)
    return <p className="text-xs text-destructive py-2">{error.message}</p>;
  if (!data?.data?.length) {
    return (
      <p className="text-xs text-muted-foreground py-4 text-center">
        No change history yet
      </p>
    );
  }

  return (
    <div className="mt-4 pt-4 border-t space-y-3">
      <h4 className="text-sm font-medium text-muted-foreground">
        Change History
      </h4>
      <div className="relative pl-4 border-l-2 border-muted space-y-4">
        {data.data.map((record) => (
          <HistoryEntry key={record.id} record={record} />
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single history entry showing snapshot metadata and field values
 *
 * @component
 * @param props - Social history record data
 */
function HistoryEntry({
  record,
}: {
  record: SocialHistoryRecordListResponse["data"][number];
}) {
  const recordedDate = HISTORY_DATE_FMT.format(new Date(record.recordedAt));
  const filledFields = DISPLAY_FIELDS.filter(
    (f) => record[f as keyof typeof record] != null,
  );

  return (
    <div className="relative">
      <div className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{recordedDate}</span>
          <User className="h-3 w-3 ml-2" />
          <span>{record.recordedBy}</span>
        </div>
        {record.changeNote && (
          <p className="text-xs italic text-muted-foreground">
            {record.changeNote}
          </p>
        )}
        <div className="flex flex-wrap gap-1">
          {filledFields.map((field) => (
            <Badge key={field} variant="outline" className="text-[10px]">
              {FIELD_LABELS[field]}:{" "}
              {formatValue(record[field as keyof typeof record] as string)}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Formats an enum value for display (replaces underscores with spaces)
 *
 * @param value - Raw enum value string
 * @returns Human-readable display string
 */
function formatValue(value: string): string {
  return value.replace(/_/g, " ");
}
