/**
 * Prescription Builder Component
 * Location: apps/hospital/components/opd/prescription/prescription-builder.tsx
 *
 * Main prescription form assembling drug search, dosage picker, interaction
 * warnings, drug schedule badges, and Rx template picker. Manages the
 * medication list state and handles prescription submission.
 *
 * @module PrescriptionBuilder
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
} from "@healthai/ui";
import { Pill, Save, Loader2, Plus } from "lucide-react";
import {
  useCreatePrescription,
  useCheckInteractions,
} from "@/lib/hooks/use-prescription";
import type {
  DrugSearchResult,
  InteractionCheckResult,
  MedicationItem,
} from "@/services/opd/prescription";
import type { RxMedication } from "@/services/opd/shared/templates.types";
import { DrugSearch } from "./drug-search";
import { DosagePicker, type DosageValues } from "./dosage-picker";
import { InteractionWarning } from "./interaction-warning";
import { RxTemplatePicker } from "./rx-template-picker";
import { MedicationList } from "./prescription-medication-list";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default dosage values for a newly selected medication */
const DEFAULT_DOSAGE: DosageValues = {
  dosage: "",
  dosageForm: "tablet",
  route: "oral",
  frequency: "Once daily",
  frequencyCode: "OD",
  duration: "5 days",
  durationDays: 5,
  quantity: 0,
  quantityUnit: "tablets",
  instructions: "",
  beforeFood: false,
  afterFood: false,
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the PrescriptionBuilder component */
interface PrescriptionBuilderProps {
  /** Appointment ID for the prescription */
  appointmentId: string;
  /** Patient ID for the prescription */
  patientId: string;
  /** Provider/doctor ID creating the prescription */
  providerId: string;
  /** Callback after successful prescription creation */
  onSuccess?: (prescriptionIds: string[]) => void;
}

/** Internal state for a medication being added */
interface MedicationDraft {
  drug: DrugSearchResult;
  dosage: DosageValues;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Main prescription form assembling all prescription sub-components
 *
 * Manages the full prescription workflow: drug search → dosage configuration →
 * interaction checking → medication list management → submission. Supports
 * Rx template application for one-tap prescription combos.
 *
 * @component
 * @param {PrescriptionBuilderProps} props - Component props
 * @param {string} props.appointmentId - Appointment ID
 * @param {string} props.patientId - Patient ID
 * @param {string} props.providerId - Provider ID
 * @param {Function} [props.onSuccess] - Success callback with prescription IDs
 *
 * @example
 * ```tsx
 * <PrescriptionBuilder
 *   appointmentId="apt_123"
 *   patientId="pat_456"
 *   providerId="doc_789"
 *   onSuccess={(ids) => console.log('Created:', ids)}
 * />
 * ```
 */
export function PrescriptionBuilder({
  appointmentId,
  patientId,
  providerId,
  onSuccess,
}: PrescriptionBuilderProps): React.ReactNode {
  const [medications, setMedications] = useState<MedicationItem[]>([]);
  const [draft, setDraft] = useState<MedicationDraft | null>(null);
  const [interactionResult, setInteractionResult] =
    useState<InteractionCheckResult | null>(null);

  const { trigger: createPrescription, isMutating: isSaving } =
    useCreatePrescription();
  const { trigger: checkInteractions, isMutating: isChecking } =
    useCheckInteractions();

  const handleDrugSelect = useCallback((drug: DrugSearchResult) => {
    setDraft({
      drug,
      dosage: buildDosageFromDrug(drug),
    });
  }, []);

  const handleDosageChange = useCallback((dosage: DosageValues) => {
    setDraft((prev) => (prev ? { ...prev, dosage } : null));
  }, []);

  const handleAddMedication = useCallback(() => {
    if (!draft) return;
    const item = buildMedicationItem(draft);
    setMedications((prev) => [...prev, item]);
    setDraft(null);
  }, [draft]);

  const handleRemoveMedication = useCallback((index: number) => {
    setMedications((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleApplyTemplate = useCallback((rxMeds: RxMedication[]) => {
    const items = rxMeds.map(buildMedicationFromTemplate);
    setMedications((prev) => [...prev, ...items]);
  }, []);

  const handleCheckInteractions = useCallback(async () => {
    if (medications.length < 2) return;
    const ids = medications.map((m) => m.medicationName);
    const result = await checkInteractions({ medicationIds: ids });
    setInteractionResult(result ?? null);
  }, [medications, checkInteractions]);

  const handleSubmit = useCallback(async () => {
    if (medications.length === 0) return;
    const result = await createPrescription({
      appointmentId,
      patientId,
      medications,
    });
    if (result) {
      const ids = result.map((r) => r.id);
      onSuccess?.(ids);
      setMedications([]);
      setInteractionResult(null);
    }
  }, [medications, appointmentId, patientId, createPrescription, onSuccess]);

  return (
    <div className="space-y-4">
      <PrescriptionHeader medicationCount={medications.length} />
      <RxTemplatePicker providerId={providerId} onApply={handleApplyTemplate} />
      <DrugSearch providerId={providerId} onSelect={handleDrugSelect} />
      {draft && (
        <DraftEditor
          draft={draft}
          onDosageChange={handleDosageChange}
          onAdd={handleAddMedication}
        />
      )}
      <MedicationList
        medications={medications}
        onRemove={handleRemoveMedication}
      />
      <InteractionWarning result={interactionResult} isLoading={isChecking} />
      <SubmitBar
        medicationCount={medications.length}
        isSaving={isSaving}
        onCheckInteractions={handleCheckInteractions}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the PrescriptionHeader component */
interface PrescriptionHeaderProps {
  /** Number of medications in the current prescription */
  medicationCount: number;
}

/**
 * Prescription builder header with medication count badge
 *
 * @component
 * @param {PrescriptionHeaderProps} props - Component props
 */
function PrescriptionHeader({
  medicationCount,
}: PrescriptionHeaderProps): React.ReactNode {
  return (
    <div className="flex items-center gap-2">
      <Pill className="h-5 w-5 text-muted-foreground" />
      <h2 className="text-lg font-semibold">Prescription Builder</h2>
      {medicationCount > 0 && (
        <Badge variant="secondary">
          {medicationCount} med{medicationCount > 1 ? "s" : ""}
        </Badge>
      )}
    </div>
  );
}

/** Props for the DraftEditor component */
interface DraftEditorProps {
  /** Current medication draft being configured */
  draft: MedicationDraft;
  /** Callback when dosage values change */
  onDosageChange: (dosage: DosageValues) => void;
  /** Callback to add the draft to the medication list */
  onAdd: () => void;
}

/**
 * Draft medication editor with dosage picker and add button
 *
 * @component
 * @param {DraftEditorProps} props - Component props
 */
function DraftEditor({
  draft,
  onDosageChange,
  onAdd,
}: DraftEditorProps): React.ReactNode {
  return (
    <div className="space-y-3">
      <Card className="border-primary/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            Configuring: {draft.drug.medicationName}
            {draft.drug.drugSchedule &&
              draft.drug.drugSchedule !== "GENERAL" && (
                <Badge variant="destructive" className="ml-2 text-[10px]">
                  Sch. {draft.drug.drugSchedule}
                </Badge>
              )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DosagePicker values={draft.dosage} onChange={onDosageChange} />
        </CardContent>
      </Card>
      <Button onClick={onAdd} className="w-full">
        <Plus className="h-4 w-4 mr-1.5" />
        Add to Prescription
      </Button>
    </div>
  );
}

/** Props for the SubmitBar component */
interface SubmitBarProps {
  /** Number of medications in the prescription */
  medicationCount: number;
  /** Whether the prescription is being saved */
  isSaving: boolean;
  /** Callback to check drug interactions */
  onCheckInteractions: () => void;
  /** Callback to submit the prescription */
  onSubmit: () => void;
}

/**
 * Bottom action bar with interaction check and save buttons
 *
 * @component
 * @param {SubmitBarProps} props - Component props
 */
function SubmitBar({
  medicationCount,
  isSaving,
  onCheckInteractions,
  onSubmit,
}: SubmitBarProps): React.ReactNode {
  if (medicationCount === 0) return null;

  return (
    <div className="flex gap-3">
      {medicationCount >= 2 && (
        <Button variant="outline" onClick={onCheckInteractions}>
          Check Interactions
        </Button>
      )}
      <Button onClick={onSubmit} disabled={isSaving} className="flex-1">
        {isSaving ? (
          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-1.5" />
        )}
        Save Prescription ({medicationCount} med{medicationCount > 1 ? "s" : ""}
        )
      </Button>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds initial DosageValues from a DrugSearchResult's defaults
 *
 * @param drug - Selected drug with default dosage info
 * @returns DosageValues pre-filled from drug defaults
 */
function buildDosageFromDrug(drug: DrugSearchResult): DosageValues {
  return {
    ...DEFAULT_DOSAGE,
    dosage: drug.defaultDosage ?? "",
    dosageForm: (drug.dosageForm as DosageValues["dosageForm"]) || "tablet",
    route: (drug.defaultRoute as DosageValues["route"]) || "oral",
    frequency: drug.defaultFrequency ?? "Once daily",
  };
}

/**
 * Converts a MedicationDraft to a MedicationItem for the prescription
 *
 * @param draft - Draft medication with drug and dosage
 * @returns MedicationItem ready for prescription submission
 */
function buildMedicationItem(draft: MedicationDraft): MedicationItem {
  return {
    medicationName: draft.drug.medicationName,
    genericName: draft.drug.genericName ?? undefined,
    brandName: draft.drug.brandName ?? undefined,
    dosage: draft.dosage.dosage,
    dosageForm: draft.dosage.dosageForm as MedicationItem["dosageForm"],
    route: draft.dosage.route as MedicationItem["route"],
    frequency: draft.dosage.frequency,
    frequencyCode: draft.dosage
      .frequencyCode as MedicationItem["frequencyCode"],
    duration: draft.dosage.duration,
    durationDays: draft.dosage.durationDays,
    quantity: draft.dosage.quantity,
    quantityUnit: draft.dosage.quantityUnit,
    instructions: draft.dosage.instructions,
    beforeFood: draft.dosage.beforeFood || undefined,
    afterFood: draft.dosage.afterFood || undefined,
    substitutionAllowed: true,
  };
}

/**
 * Converts an RxMedication template entry to a MedicationItem
 *
 * @param rxMed - Medication from an Rx template
 * @returns MedicationItem with template defaults
 */
function buildMedicationFromTemplate(rxMed: RxMedication): MedicationItem {
  return {
    medicationName: rxMed.name,
    dosage: rxMed.dosage,
    dosageForm: "tablet",
    route: (rxMed.route as MedicationItem["route"]) || "oral",
    frequency: rxMed.frequency,
    duration: rxMed.duration,
    quantity: 0,
    quantityUnit: "tablets",
    instructions: "",
    substitutionAllowed: true,
  };
}
