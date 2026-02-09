/**
 * Triage Alert Banner
 * Location: apps/hospital/components/opd/vitals/triage-alert.tsx
 *
 * Displays a prominent alert banner when vitals are abnormal.
 * Lists all alert flags with severity badges and shows the
 * recommended priority escalation from the triage engine.
 *
 * @module TriageAlert
 */

"use client";

import { Badge, Card, CardContent } from "@healthai/ui";
import { AlertTriangle, ShieldAlert, ArrowUp } from "lucide-react";
import type { TriageResult, VitalAlert } from "@/services/opd/vitals";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Severity badge variant mapping */
const SEVERITY_VARIANTS: Record<string, "destructive" | "default"> = {
  critical: "destructive",
  warning: "default",
};

/** Human-readable labels for alert flag names */
const ALERT_FLAG_LABELS: Record<string, string> = {
  hypertension: "High BP (Systolic)",
  hypotension: "Low BP (Systolic)",
  hypertension_diastolic: "High BP (Diastolic)",
  hypotension_diastolic: "Low BP (Diastolic)",
  tachycardia: "High Heart Rate",
  bradycardia: "Low Heart Rate",
  fever: "Fever",
  hypothermia: "Low Temperature",
  low_spo2: "Low Oxygen Saturation",
  tachypnea: "High Respiratory Rate",
  bradypnea: "Low Respiratory Rate",
};

/** Priority escalation display labels */
const PRIORITY_LABELS: Record<string, string> = {
  normal: "Normal",
  urgent: "Urgent",
  emergency: "Emergency",
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the TriageAlert component */
interface TriageAlertProps {
  /** Triage evaluation result from the vitals service */
  triageResult: TriageResult;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Abnormal vitals alert banner with severity badges
 *
 * Renders a prominent red/amber alert card when the triage engine
 * detects abnormal vital signs. Lists each alert with its severity
 * and shows the recommended priority escalation.
 *
 * @component
 * @param {TriageAlertProps} props - Triage result data
 *
 * @example
 * ```tsx
 * <TriageAlert triageResult={{
 *   isAbnormal: true,
 *   alertFlags: ['hypertension', 'fever'],
 *   recommendedPriority: 'urgent',
 *   alerts: [...]
 * }} />
 * ```
 */
export function TriageAlert({
  triageResult,
}: TriageAlertProps): React.ReactNode {
  if (!triageResult.isAbnormal) return null;

  const hasCritical = triageResult.alerts.some(
    (a) => a.severity === "critical",
  );
  const borderColor = hasCritical ? "border-red-500" : "border-amber-500";
  const bgColor = hasCritical ? "bg-red-50" : "bg-amber-50";

  return (
    <Card className={`${borderColor} ${bgColor} border-2`}>
      <CardContent className="p-4">
        <AlertHeader hasCritical={hasCritical} />
        <AlertList alerts={triageResult.alerts} />
        <PriorityEscalation priority={triageResult.recommendedPriority} />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Alert banner header with icon and title
 *
 * @component
 * @param props - Whether any alert is critical severity
 */
function AlertHeader({
  hasCritical,
}: {
  hasCritical: boolean;
}): React.ReactNode {
  const Icon = hasCritical ? ShieldAlert : AlertTriangle;
  const title = hasCritical
    ? "Critical Vitals Detected"
    : "Abnormal Vitals Detected";
  const textColor = hasCritical ? "text-red-700" : "text-amber-700";

  return (
    <div className={`flex items-center gap-2 mb-3 ${textColor}`}>
      <Icon className="h-5 w-5" />
      <span className="font-semibold text-sm">{title}</span>
    </div>
  );
}

/**
 * List of individual vital sign alerts with severity badges
 *
 * @component
 * @param props - Array of vital alerts from triage evaluation
 */
function AlertList({ alerts }: { alerts: VitalAlert[] }): React.ReactNode {
  return (
    <div className="space-y-1.5 mb-3">
      {alerts.map((alert, index) => (
        <AlertItem key={`${alert.vitalName}-${index}`} alert={alert} />
      ))}
    </div>
  );
}

/**
 * Single alert item showing vital name, value, threshold, and severity
 *
 * @component
 * @param props - Individual vital alert data
 */
function AlertItem({ alert }: { alert: VitalAlert }): React.ReactNode {
  const label = ALERT_FLAG_LABELS[alert.vitalName] ?? alert.vitalName;
  const variant = SEVERITY_VARIANTS[alert.severity] ?? "default";

  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-700">
        {label}: <span className="font-medium">{alert.value}</span>{" "}
        <span className="text-gray-500">({alert.threshold})</span>
      </span>
      <Badge variant={variant} className="text-xs capitalize">
        {alert.severity}
      </Badge>
    </div>
  );
}

/**
 * Priority escalation recommendation display
 *
 * @component
 * @param props - Recommended priority level from triage
 */
function PriorityEscalation({
  priority,
}: {
  priority: string;
}): React.ReactNode {
  if (priority === "normal") return null;

  const label = PRIORITY_LABELS[priority] ?? priority;

  return (
    <div className="flex items-center gap-1.5 pt-2 border-t border-gray-200 text-sm">
      <ArrowUp className="h-4 w-4 text-red-600" />
      <span className="text-gray-600">Recommended priority:</span>
      <Badge variant="destructive" className="text-xs capitalize">
        {label}
      </Badge>
    </div>
  );
}
