/**
 * Interaction Warning Component
 * Location: apps/hospital/components/opd/prescription/interaction-warning.tsx
 *
 * Displays drug interaction alerts with severity badges when interactions
 * are detected between prescribed medications or with the patient's
 * current medications. Shows severity-coded warnings (low/moderate/high/severe).
 *
 * @module InteractionWarning
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui";
import { AlertTriangle, ShieldAlert, Info } from "lucide-react";
import type {
  InteractionCheckResult,
  InteractionEntry,
} from "@/services/opd/prescription";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Severity badge variant mapping */
const SEVERITY_VARIANT: Record<
  string,
  "destructive" | "secondary" | "default" | "outline"
> = {
  severe: "destructive",
  high: "destructive",
  moderate: "default",
  low: "outline",
};

/** Severity display labels */
const SEVERITY_LABELS: Record<string, string> = {
  severe: "Severe",
  high: "High",
  moderate: "Moderate",
  low: "Low",
};

/** Severity icon color classes */
const SEVERITY_COLORS: Record<string, string> = {
  severe: "text-destructive",
  high: "text-destructive",
  moderate: "text-yellow-600",
  low: "text-muted-foreground",
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the InteractionWarning component */
interface InteractionWarningProps {
  /** Interaction check result from the API */
  result: InteractionCheckResult | null | undefined;
  /** Whether the interaction check is in progress */
  isLoading?: boolean;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Drug interaction alert panel with severity badges
 *
 * Displays a warning card when drug-drug interactions are detected.
 * Each interaction shows the two drugs involved, severity badge,
 * and a description. Severe interactions are highlighted prominently.
 * Returns null when no interactions are found.
 *
 * @component
 * @param {InteractionWarningProps} props - Component props
 * @param {InteractionCheckResult | null} props.result - Interaction check result
 * @param {boolean} [props.isLoading] - Whether check is in progress
 *
 * @example
 * ```tsx
 * <InteractionWarning result={interactionResult} isLoading={isChecking} />
 * ```
 */
export function InteractionWarning({
  result,
  isLoading,
}: InteractionWarningProps): React.ReactNode {
  if (isLoading) {
    return <LoadingState />;
  }

  if (!result || !result.hasInteractions || result.interactions.length === 0) {
    return null;
  }

  const hasSevere = result.interactions.some(
    (i) => i.severity === "severe" || i.severity === "high",
  );

  return (
    <Card
      className={hasSevere ? "border-destructive/50" : "border-yellow-500/50"}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          {hasSevere ? (
            <ShieldAlert className="h-4 w-4 text-destructive" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          )}
          Drug Interactions Detected ({result.interactions.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {result.interactions.map((interaction, index) => (
          <InteractionItem
            key={`${interaction.drug1}-${interaction.drug2}-${index}`}
            interaction={interaction}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the InteractionItem component */
interface InteractionItemProps {
  /** Single interaction entry to display */
  interaction: InteractionEntry;
}

/**
 * Individual interaction entry with drug names, severity badge, and description
 *
 * @component
 * @param {InteractionItemProps} props - Component props
 */
function InteractionItem({
  interaction,
}: InteractionItemProps): React.ReactNode {
  const variant = SEVERITY_VARIANT[interaction.severity] ?? "outline";
  const label = SEVERITY_LABELS[interaction.severity] ?? interaction.severity;
  const colorClass =
    SEVERITY_COLORS[interaction.severity] ?? "text-muted-foreground";

  return (
    <div className="flex items-start gap-2 p-2 rounded-md bg-muted/50">
      <Info className={`h-4 w-4 mt-0.5 shrink-0 ${colorClass}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium">
            {interaction.drug1} ↔ {interaction.drug2}
          </span>
          <Badge variant={variant} className="text-[10px] px-1.5">
            {label}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {interaction.description}
        </p>
      </div>
    </div>
  );
}

/**
 * Loading state while interaction check is in progress
 *
 * @component
 */
function LoadingState(): React.ReactNode {
  return (
    <Card className="border-muted">
      <CardContent className="flex items-center gap-2 py-3">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        <span className="text-xs text-muted-foreground">
          Checking drug interactions...
        </span>
      </CardContent>
    </Card>
  );
}
