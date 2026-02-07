/**
 * Diagnosis Picker Sub-Components
 * Location: apps/hospital/components/opd/consultation/diagnosis-picker-parts.tsx
 *
 * Extracted sub-components for the diagnosis picker to keep the main
 * file under the 300-line limit. Includes the search result item,
 * diagnosis add form (type/severity selection), and current diagnoses list.
 *
 * @module DiagnosisPickerParts
 */

"use client";

import { useState, useCallback } from "react";
import { Button, Badge, Label } from "@healthai/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Plus, Star, X } from "lucide-react";
import {
  DIAGNOSIS_TYPES,
  DIAGNOSIS_SEVERITIES,
  type Icd10SearchResult,
  type DiagnosisResponse,
  type AddDiagnosis,
} from "@/services/opd/consultation";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for diagnosis types */
const DIAGNOSIS_TYPE_LABELS: Record<string, string> = {
  primary: "Primary",
  secondary: "Secondary",
  differential: "Differential",
  provisional: "Provisional",
  confirmed: "Confirmed",
};

/** Display labels for diagnosis severities */
const SEVERITY_LABELS: Record<string, string> = {
  mild: "Mild",
  moderate: "Moderate",
  severe: "Severe",
  critical: "Critical",
};

/** Badge variant mapping for diagnosis types */
const DIAGNOSIS_TYPE_VARIANTS: Record<
  string,
  "default" | "secondary" | "outline" | "destructive"
> = {
  primary: "default",
  secondary: "secondary",
  differential: "outline",
  provisional: "outline",
  confirmed: "default",
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the SearchResultItem component */
interface SearchResultItemProps {
  /** ICD-10 search result to display */
  result: Icd10SearchResult;
  /** Callback when the result is selected for adding */
  onSelect: (result: Icd10SearchResult) => void;
}

/** Props for the DiagnosisAddForm component */
interface DiagnosisAddFormProps {
  /** Selected ICD-10 result to add as diagnosis */
  result: Icd10SearchResult;
  /** Appointment ID for the mutation */
  appointmentId: string;
  /** Callback after successful addition */
  onComplete: () => void;
  /** Callback to cancel and return to search */
  onCancel: () => void;
  /** Mutation trigger function from useAddDiagnosis */
  trigger: (data: AddDiagnosis) => Promise<DiagnosisResponse | undefined>;
  /** Whether the mutation is in progress */
  isAdding: boolean;
}

/** Props for the DiagnosisList component */
interface DiagnosisListProps {
  /** Current diagnoses added to the consultation */
  diagnoses: DiagnosisResponse[];
}

// =============================================================================
// COMPONENTS
// =============================================================================

/**
 * Individual ICD-10 search result row
 *
 * Displays the ICD-10 code, name, and a favorite star indicator.
 * Includes an "Add" button to select this result for diagnosis entry.
 *
 * @component
 * @param {SearchResultItemProps} props - Component props
 *
 * @example
 * ```tsx
 * <SearchResultItem result={icd10Result} onSelect={handleSelect} />
 * ```
 */
export function SearchResultItem({
  result,
  onSelect,
}: SearchResultItemProps): React.ReactNode {
  return (
    <div className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-sm">
      <div className="flex items-center gap-2 min-w-0">
        {result.isFavorite && (
          <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500 shrink-0" />
        )}
        <Badge variant="outline" className="shrink-0 text-xs font-mono">
          {result.code}
        </Badge>
        <span className="text-sm truncate">{result.name}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onSelect(result)}
        className="h-7 shrink-0 ml-2"
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

/**
 * Mini-form for selecting diagnosis type and severity before adding
 *
 * Shown after a search result is selected. Allows the doctor to
 * choose the diagnosis type (primary, secondary, etc.) and optional
 * severity before confirming the addition.
 *
 * @component
 * @param {DiagnosisAddFormProps} props - Component props
 *
 * @example
 * ```tsx
 * <DiagnosisAddForm
 *   result={selectedResult}
 *   appointmentId="apt_123"
 *   onComplete={handleComplete}
 *   onCancel={handleCancel}
 *   trigger={addDiagnosis}
 *   isAdding={false}
 * />
 * ```
 */
export function DiagnosisAddForm({
  result,
  onComplete,
  onCancel,
  trigger,
  isAdding,
}: DiagnosisAddFormProps): React.ReactNode {
  const [diagnosisType, setDiagnosisType] = useState<string>("primary");
  const [severity, setSeverity] = useState<string>("");

  const handleSubmit = useCallback(async () => {
    const data: AddDiagnosis = {
      icd10Code: result.code,
      diagnosisName: result.name,
      diagnosisType: diagnosisType as AddDiagnosis["diagnosisType"],
      ...(severity ? { severity: severity as AddDiagnosis["severity"] } : {}),
    };

    await trigger(data);
    onComplete();
  }, [result, diagnosisType, severity, trigger, onComplete]);

  return (
    <div className="space-y-3 p-3 border rounded-md bg-muted/30">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{result.name}</p>
          <p className="text-xs text-muted-foreground font-mono">
            {result.code}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-7"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Type</Label>
          <Select value={diagnosisType} onValueChange={setDiagnosisType}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIAGNOSIS_TYPES.map((type) => (
                <SelectItem key={type} value={type} className="text-xs">
                  {DIAGNOSIS_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Severity</Label>
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Optional" />
            </SelectTrigger>
            <SelectContent>
              {DIAGNOSIS_SEVERITIES.map((sev) => (
                <SelectItem key={sev} value={sev} className="text-xs">
                  {SEVERITY_LABELS[sev]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        type="button"
        size="sm"
        onClick={handleSubmit}
        disabled={isAdding}
        className="w-full"
      >
        {isAdding ? "Adding..." : "Add Diagnosis"}
      </Button>
    </div>
  );
}

/**
 * Current diagnoses list with type badges
 *
 * Displays all diagnoses already added to the consultation as
 * compact items with ICD-10 code and type badge.
 *
 * @component
 * @param {DiagnosisListProps} props - Component props
 *
 * @example
 * ```tsx
 * <DiagnosisList diagnoses={consultation.diagnoses} />
 * ```
 */
export function DiagnosisList({
  diagnoses,
}: DiagnosisListProps): React.ReactNode {
  if (diagnoses.length === 0) {
    return (
      <p className="text-xs text-muted-foreground italic">
        No diagnoses added yet
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      {diagnoses.map((dx) => (
        <div key={dx.id} className="flex items-center gap-2 text-sm">
          <Badge
            variant={DIAGNOSIS_TYPE_VARIANTS[dx.diagnosisType] ?? "outline"}
            className="text-xs shrink-0"
          >
            {DIAGNOSIS_TYPE_LABELS[dx.diagnosisType] ?? dx.diagnosisType}
          </Badge>
          <span className="font-mono text-xs text-muted-foreground shrink-0">
            {dx.icd10Code}
          </span>
          <span className="truncate">{dx.diagnosisName}</span>
        </div>
      ))}
    </div>
  );
}
