/**
 * Vitals History Panel
 * Location: apps/hospital/components/opd/vitals/vitals-history.tsx
 *
 * Displays the last 5 vitals readings as a compact reference panel.
 * Shows date, BP, HR, temperature, and SpO2 for each reading.
 * Highlights abnormal values with visual indicators.
 *
 * @module VitalsHistory
 */

"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Skeleton,
} from "@healthai/ui";
import { History, AlertTriangle } from "lucide-react";
import { useVitalsHistory } from "@/lib/hooks/use-vitals";
import type { VitalsResponse } from "@/services/opd/vitals";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Number of history readings to display */
const HISTORY_LIMIT = 5;

/** Column headers for the history table */
const TABLE_HEADERS = ["Date", "BP", "HR", "Temp", "SpO2"] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the VitalsHistory component */
interface VitalsHistoryProps {
  /** Patient ID to fetch vitals history for */
  patientId: string | undefined;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a date to a compact DD/MM HH:mm string
 *
 * @param date - Date to format
 * @returns Formatted date string
 */
function formatDate(date: Date | string): string {
  const d = new Date(date);
  const day = d.getDate().toString().padStart(2, "0");
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const hours = d.getHours().toString().padStart(2, "0");
  const minutes = d.getMinutes().toString().padStart(2, "0");
  return `${day}/${month} ${hours}:${minutes}`;
}

/**
 * Formats blood pressure as "systolic/diastolic" or "—"
 *
 * @param systolic - Systolic BP value
 * @param diastolic - Diastolic BP value
 * @returns Formatted BP string
 */
function formatBp(systolic: number | null, diastolic: number | null): string {
  if (systolic === null || diastolic === null) return "—";
  return `${systolic}/${diastolic}`;
}

/**
 * Formats a numeric vital value with unit suffix or "—"
 *
 * @param value - Vital sign value
 * @param unit - Unit suffix to append
 * @returns Formatted value string
 */
function formatVital(value: number | null, unit: string): string {
  if (value === null) return "—";
  return `${value}${unit}`;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Last 5 vitals readings reference panel
 *
 * Fetches and displays recent vitals history for a patient in a compact
 * table format. Highlights abnormal readings with a warning badge.
 * Shows a loading skeleton while data is being fetched.
 *
 * @component
 * @param {VitalsHistoryProps} props - Patient ID for history lookup
 *
 * @example
 * ```tsx
 * <VitalsHistory patientId="patient_123" />
 * ```
 */
export function VitalsHistory({
  patientId,
}: VitalsHistoryProps): React.ReactNode {
  const { data: history, isLoading } = useVitalsHistory(
    patientId,
    HISTORY_LIMIT,
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <History className="h-4 w-4" />
          Recent Vitals
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading && <HistorySkeleton />}
        {!isLoading && (!history || history.length === 0) && <EmptyState />}
        {!isLoading && history && history.length > 0 && (
          <HistoryTable readings={history} />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * History table displaying vitals readings in rows
 *
 * @component
 * @param props - Array of vitals readings
 */
function HistoryTable({
  readings,
}: {
  readings: VitalsResponse[];
}): React.ReactNode {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b">
            {TABLE_HEADERS.map((header) => (
              <th
                key={header}
                className="text-left py-1.5 px-1 font-medium text-muted-foreground"
              >
                {header}
              </th>
            ))}
            <th className="w-6" />
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <HistoryRow key={reading.id} reading={reading} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Single history row with vital values and abnormal indicator
 *
 * @component
 * @param props - Individual vitals reading
 */
function HistoryRow({ reading }: { reading: VitalsResponse }): React.ReactNode {
  return (
    <tr className="border-b last:border-0 hover:bg-muted/50">
      <td className="py-1.5 px-1 whitespace-nowrap">
        {formatDate(reading.measuredAt)}
      </td>
      <td className="py-1.5 px-1 font-mono">
        {formatBp(
          reading.bloodPressureSystolic,
          reading.bloodPressureDiastolic,
        )}
      </td>
      <td className="py-1.5 px-1 font-mono">
        {formatVital(reading.heartRate, "")}
      </td>
      <td className="py-1.5 px-1 font-mono">
        {formatVital(reading.temperature, "°")}
      </td>
      <td className="py-1.5 px-1 font-mono">
        {formatVital(reading.oxygenSaturation, "%")}
      </td>
      <td className="py-1.5 px-1">
        {reading.isAbnormal && (
          <Badge variant="destructive" className="text-[10px] px-1 py-0">
            <AlertTriangle className="h-2.5 w-2.5" />
          </Badge>
        )}
      </td>
    </tr>
  );
}

/**
 * Loading skeleton for the history panel
 *
 * @component
 */
function HistorySkeleton(): React.ReactNode {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-6 w-full" />
      ))}
    </div>
  );
}

/**
 * Empty state when no vitals history exists
 *
 * @component
 */
function EmptyState(): React.ReactNode {
  return (
    <p className="text-xs text-muted-foreground text-center py-3">
      No previous vitals recorded
    </p>
  );
}
