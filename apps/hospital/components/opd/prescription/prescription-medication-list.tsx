/**
 * Prescription Medication List Component
 * Location: apps/hospital/components/opd/prescription/prescription-medication-list.tsx
 *
 * Displays the list of medications added to the current prescription
 * with dosage details, drug schedule badges, and remove buttons.
 * Extracted from prescription-builder.tsx to respect the 300-line limit.
 *
 * @module PrescriptionMedicationList
 */

"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
} from "@healthai/ui";
import { Trash2, Pill } from "lucide-react";
import type { MedicationItem } from "@/services/opd/prescription";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the MedicationList component */
interface MedicationListProps {
  /** Array of medications in the current prescription */
  medications: MedicationItem[];
  /** Callback to remove a medication by index */
  onRemove: (index: number) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * List of medications added to the current prescription
 *
 * Displays each medication with name, dosage, frequency, route, duration,
 * and quantity. Provides a remove button for each entry. Returns null
 * when the list is empty.
 *
 * @component
 * @param {MedicationListProps} props - Component props
 * @param {MedicationItem[]} props.medications - Current medications
 * @param {Function} props.onRemove - Remove callback with medication index
 *
 * @example
 * ```tsx
 * <MedicationList
 *   medications={medications}
 *   onRemove={(index) => removeMedication(index)}
 * />
 * ```
 */
export function MedicationList({
  medications,
  onRemove,
}: MedicationListProps): React.ReactNode {
  if (medications.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Pill className="h-5 w-5" />
          Medications ({medications.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {medications.map((med, index) => (
          <MedicationRow
            key={`${med.medicationName}-${index}`}
            medication={med}
            onRemove={() => onRemove(index)}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the MedicationRow component */
interface MedicationRowProps {
  /** Medication item to display */
  medication: MedicationItem;
  /** Callback to remove this medication */
  onRemove: () => void;
}

/**
 * Individual medication row with details and remove button
 *
 * @component
 * @param {MedicationRowProps} props - Component props
 */
function MedicationRow({
  medication,
  onRemove,
}: MedicationRowProps): React.ReactNode {
  return (
    <div className="flex items-start justify-between gap-3 p-3 border rounded-md">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium">
            {medication.medicationName}
          </span>
          <FrequencyBadge code={medication.frequencyCode} />
        </div>
        <MedicationDetails medication={medication} />
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onRemove}
        className="shrink-0 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** Props for the FrequencyBadge component */
interface FrequencyBadgeProps {
  /** Frequency code (OD, BD, TDS, etc.) */
  code: string | undefined;
}

/**
 * Frequency code badge (OD/BD/TDS/QID/SOS/HS/Stat)
 *
 * @component
 * @param {FrequencyBadgeProps} props - Component props
 */
function FrequencyBadge({ code }: FrequencyBadgeProps): React.ReactNode {
  if (!code) return null;

  return (
    <Badge variant="outline" className="text-[10px] px-1.5">
      {code}
    </Badge>
  );
}

/** Props for the MedicationDetails component */
interface MedicationDetailsProps {
  /** Medication item for detail display */
  medication: MedicationItem;
}

/**
 * Medication detail line showing dosage, form, route, duration, and quantity
 *
 * @component
 * @param {MedicationDetailsProps} props - Component props
 */
function MedicationDetails({
  medication,
}: MedicationDetailsProps): React.ReactNode {
  const parts = buildDetailParts(medication);

  return <p className="text-xs text-muted-foreground">{parts.join(" · ")}</p>;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds an array of detail strings for a medication
 *
 * @param med - Medication item to extract details from
 * @returns Array of non-empty detail strings
 */
function buildDetailParts(med: MedicationItem): string[] {
  const parts: string[] = [];
  if (med.dosage) parts.push(med.dosage);
  if (med.dosageForm) parts.push(med.dosageForm);
  if (med.route) parts.push(med.route);
  if (med.duration) parts.push(med.duration);
  if (med.quantity > 0) parts.push(`Qty: ${med.quantity} ${med.quantityUnit}`);
  return parts;
}
