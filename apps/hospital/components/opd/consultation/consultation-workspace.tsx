/**
 * Consultation Workspace
 * Location: apps/hospital/components/opd/consultation/consultation-workspace.tsx
 *
 * Main doctor-facing consultation view that assembles all sub-components:
 * SOAP editor, diagnosis picker, examination templates, investigation panel,
 * and consultation timer. Includes patient context header, finalize button,
 * and admit-to-IPD dialog.
 *
 * @module ConsultationWorkspace
 */

"use client";

import { useState, useCallback } from "react";
import { Button, Badge } from "@healthai/ui";
import { CheckCircle, BedDouble, AlertTriangle, Loader2 } from "lucide-react";
import {
  useConsultation,
  useFinalizeConsultation,
  useInitiateAdmission,
} from "@/lib/hooks/use-consultation";
import type { ConsultationResponse } from "@/services/opd/consultation";
import { ConsultationTimer } from "./consultation-timer";
import { SoapEditor } from "./soap-editor";
import { DiagnosisPicker } from "./diagnosis-picker";
import { ExaminationTemplates } from "./examination-templates";
import {
  InvestigationPanel,
  type SelectedInvestigation,
} from "./investigation-panel";
import {
  PatientContextHeader,
  AdmitDialog,
  WorkspaceLoading,
  WorkspaceError,
} from "./consultation-workspace-parts";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the ConsultationWorkspace component */
interface ConsultationWorkspaceProps {
  /** Appointment ID to load the consultation for */
  appointmentId: string;
  /** Patient display info for the context header */
  patient?: {
    name: string;
    age?: number;
    gender?: string;
  };
  /** Appointment type label (e.g., "OPD", "Follow-up") */
  appointmentType?: string;
  /** Provider ID for diagnosis favorites */
  providerId?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Main consultation workspace assembling all sub-components
 *
 * Loads the consultation note via useConsultation and renders a
 * two-column layout: left/main area with SOAP editor and examination
 * templates, right sidebar with diagnosis picker and investigation panel.
 * Top bar includes the consultation timer, finalize button, and admit button.
 *
 * @component
 * @param {ConsultationWorkspaceProps} props - Component props
 * @param {string} props.appointmentId - Appointment ID
 * @param {object} [props.patient] - Patient display info
 * @param {string} [props.appointmentType] - Appointment type label
 * @param {string} [props.providerId] - Provider ID for favorites
 *
 * @example
 * ```tsx
 * <ConsultationWorkspace
 *   appointmentId="apt_123"
 *   patient={{ name: "John Doe", age: 45, gender: "Male" }}
 *   appointmentType="OPD"
 *   providerId="doc_456"
 * />
 * ```
 */
export function ConsultationWorkspace({
  appointmentId,
  patient,
  appointmentType,
  providerId,
}: ConsultationWorkspaceProps): React.ReactNode {
  const {
    data: consultation,
    error,
    isLoading,
    mutate,
  } = useConsultation(appointmentId);
  const { trigger: finalize, isMutating: isFinalizing } =
    useFinalizeConsultation(appointmentId);
  const [showAdmitDialog, setShowAdmitDialog] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);

  const handleFinalize = useCallback(async () => {
    setFinalizeError(null);
    try {
      await finalize();
      await mutate();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to finalize consultation";
      setFinalizeError(message);
    }
  }, [finalize, mutate]);

  const handleAdmitComplete = useCallback(async () => {
    setShowAdmitDialog(false);
    await mutate();
  }, [mutate]);

  const handleDiagnosisAdded = useCallback(async () => {
    await mutate();
  }, [mutate]);

  const handleExaminationChange = useCallback(() => {
    // Examination findings are auto-saved via the SOAP editor's
    // onExaminationChange callback — no additional action needed here
  }, []);

  const handleInvestigationsChange = useCallback(
    (_investigations: SelectedInvestigation[]) => {
      // Investigation selections are tracked locally in the panel;
      // orders are created via the Order Service when finalized
    },
    [],
  );

  if (isLoading) return <WorkspaceLoading />;
  if (error) return <WorkspaceError message={error.message} />;
  if (!consultation) return <WorkspaceError message="Consultation not found" />;

  const isFinalized = consultation.isFinalized;

  return (
    <div className="space-y-4">
      <TopBar
        consultation={consultation}
        isFinalized={isFinalized}
        isFinalizing={isFinalizing}
        finalizeError={finalizeError}
        onFinalize={handleFinalize}
        onAdmit={() => setShowAdmitDialog(true)}
      />

      {patient && (
        <PatientContextHeader
          patient={patient}
          appointmentType={appointmentType}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <SoapEditor
            appointmentId={appointmentId}
            consultation={consultation}
            onExaminationChange={handleExaminationChange}
          />
          <ExaminationTemplates onFindingsChange={handleExaminationChange} />
        </div>

        <div className="space-y-4">
          <DiagnosisPicker
            appointmentId={appointmentId}
            providerId={providerId ?? consultation.providerId}
            diagnoses={consultation.diagnoses}
            onDiagnosisAdded={handleDiagnosisAdded}
          />
          <InvestigationPanel
            onInvestigationsChange={handleInvestigationsChange}
          />
        </div>
      </div>

      <AdmitDialog
        appointmentId={appointmentId}
        isOpen={showAdmitDialog}
        onClose={() => setShowAdmitDialog(false)}
        onComplete={handleAdmitComplete}
      />
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the TopBar component */
interface TopBarProps {
  /** Current consultation data */
  consultation: ConsultationResponse;
  /** Whether the consultation is already finalized */
  isFinalized: boolean;
  /** Whether finalization is in progress */
  isFinalizing: boolean;
  /** Error message from finalization attempt */
  finalizeError: string | null;
  /** Callback to finalize the consultation */
  onFinalize: () => void;
  /** Callback to open the admit dialog */
  onAdmit: () => void;
}

/**
 * Top action bar with timer, finalize, and admit buttons
 *
 * @component
 * @param {TopBarProps} props - Component props
 */
function TopBar({
  consultation,
  isFinalized,
  isFinalizing,
  finalizeError,
  onFinalize,
  onAdmit,
}: TopBarProps): React.ReactNode {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <ConsultationTimer startedAt={consultation.createdAt} />
        <div className="flex items-center gap-2">
          {isFinalized ? (
            <Badge variant="default" className="flex items-center gap-1">
              <CheckCircle className="h-3.5 w-3.5" />
              Finalized
            </Badge>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={onAdmit}>
                <BedDouble className="h-4 w-4 mr-1.5" />
                Admit to IPD
              </Button>
              <Button size="sm" onClick={onFinalize} disabled={isFinalizing}>
                {isFinalizing ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-1.5" />
                )}
                {isFinalizing ? "Finalizing..." : "Finalize"}
              </Button>
            </>
          )}
        </div>
      </div>
      {finalizeError && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {finalizeError}
        </div>
      )}
    </div>
  );
}
