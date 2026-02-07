/**
 * Rx Template Picker Component
 * Location: apps/hospital/components/opd/prescription/rx-template-picker.tsx
 *
 * Saved prescription template selector for one-tap prescription combos.
 * Displays provider-specific and system Rx templates with medication
 * previews. Selecting a template triggers the onApply callback with
 * the template's pre-configured medications.
 *
 * @module RxTemplatePicker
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
import { FileText, ChevronDown, ChevronUp, Pill } from "lucide-react";
import { useRxTemplates } from "@/lib/hooks/use-prescription";
import type {
  RxTemplate,
  RxMedication,
} from "@/services/opd/shared/templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Maximum medications to preview before truncating */
const MAX_PREVIEW_MEDICATIONS = 3;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the RxTemplatePicker component */
interface RxTemplatePickerProps {
  /** Provider ID for fetching provider-specific templates */
  providerId: string;
  /** Callback when a template is applied with its medications */
  onApply: (medications: RxMedication[]) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Saved Rx template selector for one-tap prescription combos
 *
 * Fetches provider-specific and system Rx templates via SWR.
 * Each template card shows the template name, category, and a
 * preview of included medications. Clicking "Apply" triggers the
 * onApply callback with the full medications array.
 *
 * @component
 * @param {RxTemplatePickerProps} props - Component props
 * @param {string} props.providerId - Provider ID for templates
 * @param {Function} props.onApply - Callback with RxMedication array
 *
 * @example
 * ```tsx
 * <RxTemplatePicker
 *   providerId="doc_123"
 *   onApply={(meds) => addMedicationsFromTemplate(meds)}
 * />
 * ```
 */
export function RxTemplatePicker({
  providerId,
  onApply,
}: RxTemplatePickerProps): React.ReactNode {
  const { data: templates, isLoading } = useRxTemplates(providerId);

  if (isLoading) {
    return <LoadingState />;
  }

  if (!templates || templates.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Rx Templates
          <Badge variant="secondary" className="text-xs">
            {templates.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            onApply={onApply}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the TemplateCard component */
interface TemplateCardProps {
  /** Rx template to display */
  template: RxTemplate;
  /** Callback when this template is applied */
  onApply: (medications: RxMedication[]) => void;
}

/**
 * Individual Rx template card with expandable medication preview
 *
 * @component
 * @param {TemplateCardProps} props - Component props
 */
function TemplateCard({
  template,
  onApply,
}: TemplateCardProps): React.ReactNode {
  const [expanded, setExpanded] = useState(false);
  const medications = template.content.medications ?? [];

  const handleApply = useCallback(() => {
    onApply(medications);
  }, [onApply, medications]);

  const toggleExpand = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  return (
    <div className="border rounded-md p-3 space-y-2">
      <TemplateHeader
        template={template}
        medicationCount={medications.length}
        expanded={expanded}
        onToggle={toggleExpand}
      />
      {expanded && <MedicationPreview medications={medications} />}
      <Button
        size="sm"
        variant="outline"
        className="w-full"
        onClick={handleApply}
      >
        <Pill className="h-3.5 w-3.5 mr-1.5" />
        Apply Template ({medications.length} meds)
      </Button>
    </div>
  );
}

/** Props for the TemplateHeader component */
interface TemplateHeaderProps {
  /** Rx template for header display */
  template: RxTemplate;
  /** Number of medications in the template */
  medicationCount: number;
  /** Whether the medication preview is expanded */
  expanded: boolean;
  /** Callback to toggle expansion */
  onToggle: () => void;
}

/**
 * Template name, category badge, and expand toggle
 *
 * @component
 * @param {TemplateHeaderProps} props - Component props
 */
function TemplateHeader({
  template,
  medicationCount,
  expanded,
  onToggle,
}: TemplateHeaderProps): React.ReactNode {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm font-medium truncate">{template.name}</span>
        {template.category && (
          <Badge variant="secondary" className="text-[10px] shrink-0">
            {template.category}
          </Badge>
        )}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        {medicationCount} meds
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

/** Props for the MedicationPreview component */
interface MedicationPreviewProps {
  /** Medications to preview */
  medications: RxMedication[];
}

/**
 * Expandable medication list preview with truncation
 *
 * @component
 * @param {MedicationPreviewProps} props - Component props
 */
function MedicationPreview({
  medications,
}: MedicationPreviewProps): React.ReactNode {
  const visible = medications.slice(0, MAX_PREVIEW_MEDICATIONS);
  const remaining = medications.length - MAX_PREVIEW_MEDICATIONS;

  return (
    <div className="space-y-1 pl-2 border-l-2 border-muted">
      {visible.map((med, index) => (
        <p
          key={`${med.name}-${index}`}
          className="text-xs text-muted-foreground"
        >
          {med.name} — {med.dosage} {med.frequency} × {med.duration}
        </p>
      ))}
      {remaining > 0 && (
        <p className="text-xs text-muted-foreground/70">
          +{remaining} more medication{remaining > 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}

/**
 * Loading skeleton for Rx templates
 *
 * @component
 */
function LoadingState(): React.ReactNode {
  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          <span className="text-xs text-muted-foreground">
            Loading Rx templates...
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
