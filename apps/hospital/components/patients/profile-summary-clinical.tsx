/**
 * Profile Summary: Clinical Overview Card
 * Location: apps/hospital/components/patients/profile-summary-clinical.tsx
 *
 * Displays recent diagnoses, prescriptions, risk factors from social history,
 * and document counts by category. Provides a quick clinical snapshot
 * within the 360-degree patient profile view.
 *
 * @module ProfileSummaryClinical
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui";
import { Stethoscope, Pill, AlertTriangle, FileText } from "lucide-react";
import type {
  DiagnosisSummary,
  PrescriptionSummary,
} from "@/services/patient-profile/profile.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Human-readable labels for risk factor codes */
const RISK_FACTOR_LABELS: Record<string, string> = {
  current_smoker: "Current Smoker",
  heavy_alcohol: "Heavy Alcohol Use",
  current_tobacco: "Current Tobacco Use",
  current_substance: "Current Substance Use",
  sedentary: "Sedentary Lifestyle",
  poor_sleep: "Poor Sleep (<5h)",
  financial_instability: "Financial Instability",
  homeless: "Homeless",
};

/** Date formatter for clinical dates */
const CLINICAL_DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

// =============================================================================
// TYPES
// =============================================================================

interface ClinicalOverviewProps {
  diagnoses: DiagnosisSummary[];
  prescriptions: PrescriptionSummary[];
  riskFactors: string[];
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Clinical overview card aggregating diagnoses, prescriptions, and risk factors
 *
 * @component
 * @param {ClinicalOverviewProps} props - Clinical data arrays
 *
 * @example
 * ```tsx
 * <ClinicalOverviewCard
 *   diagnoses={summary.recentDiagnoses}
 *   prescriptions={summary.recentPrescriptions}
 *   riskFactors={summary.socialHistoryRiskFactors}
 * />
 * ```
 */
export function ClinicalOverviewCard({
  diagnoses,
  prescriptions,
  riskFactors,
}: ClinicalOverviewProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Clinical Overview</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <RiskFactorsList factors={riskFactors} />
        <DiagnosesList diagnoses={diagnoses} />
        <PrescriptionsList prescriptions={prescriptions} />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Risk factors badges from social history
 *
 * @component
 * @param props - Array of risk factor code strings
 */
function RiskFactorsList({ factors }: { factors: string[] }) {
  if (factors.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 text-yellow-600" />
        <span>Risk Factors</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {factors.map((f) => (
          <Badge
            key={f}
            variant="secondary"
            className="text-[10px] bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
          >
            {RISK_FACTOR_LABELS[f] ?? f.replace(/_/g, " ")}
          </Badge>
        ))}
      </div>
    </div>
  );
}

/**
 * Recent diagnoses list
 *
 * @component
 * @param props - Array of diagnosis summaries
 */
function DiagnosesList({ diagnoses }: { diagnoses: DiagnosisSummary[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Stethoscope className="h-3.5 w-3.5" />
        <span>Recent Diagnoses</span>
        <Badge variant="secondary" className="ml-auto text-[10px]">
          {diagnoses.length}
        </Badge>
      </div>
      {diagnoses.length === 0 ? (
        <p className="text-xs text-muted-foreground pl-5">
          No diagnoses recorded
        </p>
      ) : (
        <ul className="space-y-1.5 pl-5">
          {diagnoses.slice(0, 5).map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between text-sm"
            >
              <span>
                {d.diagnosisName}{" "}
                <span className="text-xs text-muted-foreground">
                  ({d.icd10Code})
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                {CLINICAL_DATE_FMT.format(new Date(d.diagnosedAt))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Recent prescriptions list
 *
 * @component
 * @param props - Array of prescription summaries
 */
function PrescriptionsList({
  prescriptions,
}: {
  prescriptions: PrescriptionSummary[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Pill className="h-3.5 w-3.5" />
        <span>Recent Prescriptions</span>
        <Badge variant="secondary" className="ml-auto text-[10px]">
          {prescriptions.length}
        </Badge>
      </div>
      {prescriptions.length === 0 ? (
        <p className="text-xs text-muted-foreground pl-5">
          No prescriptions recorded
        </p>
      ) : (
        <ul className="space-y-1.5 pl-5">
          {prescriptions.slice(0, 5).map((p) => (
            <li key={p.id} className="text-sm">
              <span className="font-medium">{p.medicationName}</span>
              <span className="text-xs text-muted-foreground ml-1">
                {p.dosage} · {p.frequency} · {p.duration}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Document count badges by category
 *
 * @component
 * @param props - Record mapping category names to document counts
 *
 * @example
 * ```tsx
 * <DocumentCountBadges counts={{ identity: 2, medical: 5, insurance: 1 }} />
 * ```
 */
export function DocumentCountBadges({
  counts,
}: {
  counts: Record<string, number>;
}) {
  const entries = Object.entries(counts).filter(([, v]) => v > 0);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <FileText className="h-3.5 w-3.5" />
        <span>Documents</span>
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground pl-5">
          No documents uploaded
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 pl-5">
          {entries.map(([cat, count]) => (
            <Badge
              key={cat}
              variant="outline"
              className="text-[10px] capitalize"
            >
              {cat}: {count}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
