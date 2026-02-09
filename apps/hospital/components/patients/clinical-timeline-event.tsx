/**
 * Clinical Timeline Event Card
 * Location: apps/hospital/components/patients/clinical-timeline-event.tsx
 *
 * Renders a single timeline event with type-specific icon, color badge,
 * metadata, and description. Extracted from clinical-timeline.tsx to
 * keep files under 300 lines.
 *
 * @module ClinicalTimelineEvent
 */

"use client";

import { Badge } from "@healthai/ui";
import {
  Stethoscope,
  BedDouble,
  Siren,
  Video,
  Home,
  FlaskConical,
  Pill,
  FileText,
  Activity,
} from "lucide-react";
import type { TimelineEvent } from "@/services/timeline/timeline.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for timeline event types */
export const EVENT_TYPE_LABELS: Record<string, string> = {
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

/** Icons for timeline event types */
const EVENT_TYPE_ICONS: Record<string, typeof Stethoscope> = {
  opd: Stethoscope,
  ipd: BedDouble,
  emergency: Siren,
  teleconsult: Video,
  home_visit: Home,
  lab_order: FlaskConical,
  prescription: Pill,
  diagnosis: Activity,
  document: FileText,
};

/** Badge color variants by event type */
const EVENT_TYPE_COLORS: Record<string, string> = {
  opd: "bg-blue-100 text-blue-800",
  ipd: "bg-purple-100 text-purple-800",
  emergency: "bg-red-100 text-red-800",
  teleconsult: "bg-cyan-100 text-cyan-800",
  home_visit: "bg-green-100 text-green-800",
  lab_order: "bg-amber-100 text-amber-800",
  prescription: "bg-indigo-100 text-indigo-800",
  diagnosis: "bg-orange-100 text-orange-800",
  document: "bg-gray-100 text-gray-800",
};

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Single timeline event card with type icon, title, and metadata
 *
 * @component
 * @param props - Timeline event data
 *
 * @example
 * ```tsx
 * <TimelineEventCard event={event} />
 * ```
 */
export function TimelineEventCard({ event }: { event: TimelineEvent }) {
  const Icon = EVENT_TYPE_ICONS[event.eventType] ?? FileText;
  const colorClass =
    EVENT_TYPE_COLORS[event.eventType] ?? EVENT_TYPE_COLORS.document;

  return (
    <div className="relative flex gap-3">
      <div className="absolute -left-[calc(0.75rem+1.5px)] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background border-2 border-muted">
        <Icon className="h-3 w-3 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <EventHeader
          eventType={event.eventType}
          status={event.status}
          eventDate={event.eventDate}
          colorClass={colorClass}
        />
        <p className="text-sm font-medium mt-1 truncate">{event.title}</p>
        {event.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
            {event.description}
          </p>
        )}
        {event.providerName && (
          <p className="text-xs text-muted-foreground mt-0.5">
            Dr. {event.providerName}
            {event.departmentId ? ` · ${event.departmentId}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Event header row with type badge, status, and date
 *
 * @component
 * @param props - Event type, status, date, and color class
 */
function EventHeader({
  eventType,
  status,
  eventDate,
  colorClass,
}: {
  eventType: string;
  status: string | null;
  eventDate: Date | string;
  colorClass: string;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}
      >
        {EVENT_TYPE_LABELS[eventType] ?? eventType}
      </span>
      {status && (
        <Badge variant="outline" className="text-xs">
          {status}
        </Badge>
      )}
      <span className="text-xs text-muted-foreground ml-auto">
        {formatEventDate(eventDate)}
      </span>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats an event date for timeline display
 *
 * @param date - Date string or Date object
 * @returns Formatted date string in en-IN locale (e.g., "07 Feb 2026, 10:30 AM")
 */
function formatEventDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
