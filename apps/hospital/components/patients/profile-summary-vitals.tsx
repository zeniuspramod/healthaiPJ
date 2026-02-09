/**
 * Profile Summary: Vitals Card
 * Location: apps/hospital/components/patients/profile-summary-vitals.tsx
 *
 * Displays the latest vital signs with range-based color coding
 * (normal/warning/critical). Shows a prompt when no vitals are recorded.
 *
 * @module ProfileSummaryVitals
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui";
import { Activity, Thermometer, Heart, Wind } from "lucide-react";
import type { VitalReading } from "@/services/patient-profile/profile.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maps alert status to badge variant and color */
const STATUS_STYLES: Record<
  string,
  { variant: "default" | "secondary" | "destructive"; className: string }
> = {
  normal: {
    variant: "secondary",
    className:
      "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  },
  warning: {
    variant: "secondary",
    className:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300",
  },
  critical: { variant: "destructive", className: "" },
};

// =============================================================================
// TYPES
// =============================================================================

interface VitalsCardProps {
  vitals: VitalReading | null;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Vitals card showing latest readings with range alerts
 *
 * @component
 * @param {VitalsCardProps} props - Latest vital reading or null
 *
 * @example
 * ```tsx
 * <VitalsCard vitals={profileSummary.latestVitals} />
 * ```
 */
export function VitalsCard({ vitals }: VitalsCardProps) {
  if (!vitals) return <EmptyVitalsCard />;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Latest Vitals</CardTitle>
          {vitals.isAbnormal && (
            <Badge variant="destructive" className="ml-auto text-xs">
              Abnormal
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <VitalItem
            icon={<Thermometer className="h-4 w-4" />}
            label="Temperature"
            value={vitals.temperature}
            unit="°F"
            alerts={vitals.alerts}
            alertKey="temperature"
          />
          <VitalItem
            icon={<Heart className="h-4 w-4" />}
            label="Heart Rate"
            value={vitals.heartRate}
            unit="bpm"
            alerts={vitals.alerts}
            alertKey="heart_rate"
          />
          <VitalItem
            label="Blood Pressure"
            value={formatBP(
              vitals.bloodPressureSystolic,
              vitals.bloodPressureDiastolic,
            )}
            unit="mmHg"
            alerts={vitals.alerts}
            alertKey="blood_pressure"
          />
          <VitalItem
            icon={<Wind className="h-4 w-4" />}
            label="SpO2"
            value={vitals.oxygenSaturation}
            unit="%"
            alerts={vitals.alerts}
            alertKey="spo2"
          />
        </div>
        <VitalsFooter vitals={vitals} />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats systolic/diastolic blood pressure as a display string
 *
 * @param systolic - Systolic BP value or null
 * @param diastolic - Diastolic BP value or null
 * @returns Formatted BP string or null if both values missing
 */
function formatBP(
  systolic: number | null,
  diastolic: number | null,
): string | null {
  if (systolic == null && diastolic == null) return null;
  return `${systolic ?? "—"}/${diastolic ?? "—"}`;
}

/**
 * Resolves the alert status for a given vital key from the alerts array
 *
 * @param alerts - Array of alert strings (e.g. "temperature_critical")
 * @param key - Vital key to look up
 * @returns Status string: 'critical', 'warning', or 'normal'
 */
function resolveStatus(alerts: string[], key: string): string {
  if (alerts.some((a) => a.includes(key) && a.includes("critical")))
    return "critical";
  if (alerts.some((a) => a.includes(key) && a.includes("warning")))
    return "warning";
  return "normal";
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single vital sign display with optional icon and range badge
 *
 * @component
 * @param props - Vital label, value, unit, icon, and alert info
 */
function VitalItem({
  icon,
  label,
  value,
  unit,
  alerts,
  alertKey,
}: {
  icon?: React.ReactNode;
  label: string;
  value: number | string | null;
  unit: string;
  alerts: string[];
  alertKey: string;
}) {
  const status = resolveStatus(alerts, alertKey);
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.normal;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          {value != null ? `${value} ${unit}` : "—"}
        </span>
        {value != null && status !== "normal" && (
          <Badge
            variant={style.variant}
            className={`text-[10px] px-1.5 py-0 ${style.className}`}
          >
            {status}
          </Badge>
        )}
      </div>
    </div>
  );
}

/**
 * Footer row showing weight, height, BMI, and measurement timestamp
 *
 * @component
 * @param props - Vital reading data
 */
function VitalsFooter({ vitals }: { vitals: VitalReading }) {
  const measuredDate = new Date(vitals.measuredAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex items-center justify-between pt-3 mt-3 border-t text-xs text-muted-foreground">
      <div className="flex gap-4">
        {vitals.weight != null && <span>Weight: {vitals.weight} kg</span>}
        {vitals.height != null && <span>Height: {vitals.height} cm</span>}
        {vitals.bmi != null && <span>BMI: {vitals.bmi.toFixed(1)}</span>}
      </div>
      <span>Measured: {measuredDate}</span>
    </div>
  );
}

/**
 * Empty state when no vitals have been recorded
 *
 * @component
 */
function EmptyVitalsCard() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Latest Vitals</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground text-center py-4">
          No vitals recorded. Record vitals during the next appointment.
        </p>
      </CardContent>
    </Card>
  );
}
