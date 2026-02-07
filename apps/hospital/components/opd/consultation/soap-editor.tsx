/**
 * SOAP Notes Editor
 * Location: apps/hospital/components/opd/consultation/soap-editor.tsx
 *
 * Tabbed interface for Subjective, Objective, Assessment, Plan sections
 * with debounced auto-save via useUpdateConsultation. Supports template
 * auto-fill when a complaint template is selected. Chief complaint field
 * is always visible at the top.
 *
 * @module SoapEditor
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Textarea,
  Label,
  Badge,
} from "@healthai/ui";
import { FileText, Save, Loader2 } from "lucide-react";
import { useUpdateConsultation } from "@/lib/hooks/use-consultation";
import { useClinicalTemplates } from "@/lib/hooks/use-clinical-templates";
import type {
  ConsultationResponse,
  UpdateConsultation,
} from "@/services/opd/consultation";
import type { ComplaintTemplate } from "@/services/opd/shared/templates.types";
import {
  SoapTabContent,
  ComplaintField,
  TemplateSelector,
} from "./soap-editor-parts";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Debounce delay for auto-save in milliseconds */
const AUTO_SAVE_DELAY_MS = 1500;

/** SOAP tab definitions with labels and field mappings */
const SOAP_TABS = [
  { key: "subjective", label: "Subjective", field: "historyOfPresentIllness" },
  { key: "objective", label: "Objective", field: "generalExamination" },
  { key: "assessment", label: "Assessment", field: "provisionalDiagnosis" },
  { key: "plan", label: "Plan", field: "treatmentPlan" },
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the SoapEditor component */
interface SoapEditorProps {
  /** Appointment ID for auto-save mutations */
  appointmentId: string;
  /** Current consultation data to pre-populate fields */
  consultation: ConsultationResponse;
  /** Callback when examination text changes (for examination-templates sync) */
  onExaminationChange?: (text: string) => void;
}

/** SOAP field key type derived from tab definitions */
type SoapFieldKey = (typeof SOAP_TABS)[number]["field"];

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * SOAP notes editor with auto-save and template auto-fill
 *
 * Provides a tabbed interface for the four SOAP sections with a
 * persistent chief complaint field at the top. Auto-saves changes
 * after a 1.5-second debounce. Supports template auto-fill from
 * complaint templates for rapid documentation.
 *
 * @component
 * @param {SoapEditorProps} props - Component props
 * @param {string} props.appointmentId - Appointment ID for auto-save
 * @param {ConsultationResponse} props.consultation - Current consultation data
 * @param {Function} [props.onExaminationChange] - Callback for exam text sync
 *
 * @example
 * ```tsx
 * <SoapEditor
 *   appointmentId="apt_123"
 *   consultation={consultationData}
 *   onExaminationChange={(text) => setExamText(text)}
 * />
 * ```
 */
export function SoapEditor({
  appointmentId,
  consultation,
  onExaminationChange,
}: SoapEditorProps): React.ReactNode {
  const { trigger: saveConsultation, isMutating } =
    useUpdateConsultation(appointmentId);
  const { data: templates } = useClinicalTemplates("complaint");

  const [chiefComplaint, setChiefComplaint] = useState(
    consultation.chiefComplaint ?? "",
  );
  const [soapFields, setSoapFields] = useState<Record<SoapFieldKey, string>>({
    historyOfPresentIllness: consultation.historyOfPresentIllness ?? "",
    generalExamination: consultation.generalExamination ?? "",
    provisionalDiagnosis: consultation.provisionalDiagnosis ?? "",
    treatmentPlan: consultation.treatmentPlan ?? "",
  });

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedSave = useCallback(
    (updates: UpdateConsultation) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        saveConsultation(updates);
      }, AUTO_SAVE_DELAY_MS);
    },
    [saveConsultation],
  );

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleChiefComplaintChange = useCallback(
    (value: string) => {
      setChiefComplaint(value);
      debouncedSave({ chiefComplaint: value });
    },
    [debouncedSave],
  );

  const handleSoapFieldChange = useCallback(
    (field: SoapFieldKey, value: string) => {
      setSoapFields((prev) => ({ ...prev, [field]: value }));
      debouncedSave({ [field]: value });
      if (field === "generalExamination") onExaminationChange?.(value);
    },
    [debouncedSave, onExaminationChange],
  );

  const handleTemplateSelect = useCallback(
    (template: ComplaintTemplate) => {
      const { content } = template;
      const updates: UpdateConsultation = {};
      const newFields = { ...soapFields };

      if (content.subjective) {
        newFields.historyOfPresentIllness = content.subjective;
        updates.historyOfPresentIllness = content.subjective;
      }
      if (content.objective) {
        newFields.generalExamination = content.objective;
        updates.generalExamination = content.objective;
        onExaminationChange?.(content.objective);
      }
      if (content.assessment) {
        newFields.provisionalDiagnosis = content.assessment;
        updates.provisionalDiagnosis = content.assessment;
      }
      if (content.plan) {
        newFields.treatmentPlan = content.plan;
        updates.treatmentPlan = content.plan;
      }

      setSoapFields(newFields);
      if (Object.keys(updates).length > 0) debouncedSave(updates);
    },
    [soapFields, debouncedSave, onExaminationChange],
  );

  const complaintTemplates = (templates ?? []) as ComplaintTemplate[];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-5 w-5" />
            SOAP Notes
          </CardTitle>
          <SaveIndicator isSaving={isMutating} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ComplaintField
          value={chiefComplaint}
          onChange={handleChiefComplaintChange}
          templates={complaintTemplates}
          onTemplateSelect={handleTemplateSelect}
        />
        <Tabs defaultValue="subjective">
          <TabsList className="grid w-full grid-cols-4">
            {SOAP_TABS.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {SOAP_TABS.map((tab) => (
            <TabsContent key={tab.key} value={tab.key}>
              <SoapTabContent
                label={tab.label}
                value={soapFields[tab.field]}
                onChange={(val) => handleSoapFieldChange(tab.field, val)}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Auto-save status indicator
 *
 * @component
 * @param {{ isSaving: boolean }} props - Saving state
 */
function SaveIndicator({ isSaving }: { isSaving: boolean }): React.ReactNode {
  if (!isSaving) return null;

  return (
    <Badge variant="secondary" className="flex items-center gap-1 text-xs">
      <Loader2 className="h-3 w-3 animate-spin" />
      Saving...
    </Badge>
  );
}
