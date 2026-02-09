/**
 * Patient Details: Profile Completeness Card
 * Location: apps/hospital/components/patients/patient-details-completeness.tsx
 *
 * Displays workflow-specific profile completeness percentages with
 * progress bars and missing field indicators. Helps staff understand
 * what data is still needed for each clinical workflow.
 *
 * @module PatientDetailsCompleteness
 */

"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Progress,
  Badge,
} from "@healthai/ui";
import { ClipboardCheck } from "lucide-react";
import { ALL_WORKFLOWS, WORKFLOW_REQUIRED_FIELDS } from "@/services/patients";
import type { WorkflowType } from "@/services/patients";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for each workflow type */
const WORKFLOW_LABELS: Record<WorkflowType, string> = {
  quick: "Quick Registration",
  opd: "OPD",
  ipd: "IPD Admission",
  emergency: "Emergency",
  billing: "Billing",
};

/** Color variants based on completeness percentage */
const COMPLETENESS_VARIANT: Record<string, string> = {
  complete: "text-green-600",
  partial: "text-yellow-600",
  low: "text-red-600",
};

// =============================================================================
// TYPES
// =============================================================================

interface CompletenessCardProps {
  completeness: Record<string, number>;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Profile completeness card showing per-workflow progress
 *
 * Renders a progress bar and percentage for each workflow type
 * (quick, OPD, IPD, emergency, billing). Color-coded by completion level.
 *
 * @component
 * @param {CompletenessCardProps} props - Completeness percentages by workflow
 *
 * @example
 * ```tsx
 * <CompletenessCard completeness={{ quick: 100, opd: 75, ipd: 50 }} />
 * ```
 */
export function CompletenessCard({ completeness }: CompletenessCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Profile Completeness</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {ALL_WORKFLOWS.map((workflow) => (
          <WorkflowRow
            key={workflow}
            workflow={workflow}
            percentage={completeness[workflow] ?? 0}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single workflow completeness row with label, progress bar, and percentage
 *
 * @component
 * @param props - Workflow type and completion percentage
 */
function WorkflowRow({
  workflow,
  percentage,
}: {
  workflow: WorkflowType;
  percentage: number;
}) {
  const colorClass = getColorClass(percentage);
  const fieldCount = WORKFLOW_REQUIRED_FIELDS[workflow]?.length ?? 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {WORKFLOW_LABELS[workflow]}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {fieldCount} fields
          </span>
          {percentage === 100 ? (
            <Badge
              variant="outline"
              className="text-xs text-green-600 border-green-200"
            >
              Complete
            </Badge>
          ) : (
            <span className={`text-xs font-medium ${colorClass}`}>
              {percentage}%
            </span>
          )}
        </div>
      </div>
      <Progress value={percentage} className="h-1.5" />
    </div>
  );
}

/**
 * Returns a Tailwind color class based on completeness percentage
 *
 * @param pct - Completeness percentage (0-100)
 * @returns Tailwind text color class
 */
function getColorClass(pct: number): string {
  if (pct >= 100) return COMPLETENESS_VARIANT.complete;
  if (pct >= 50) return COMPLETENESS_VARIANT.partial;
  return COMPLETENESS_VARIANT.low;
}
