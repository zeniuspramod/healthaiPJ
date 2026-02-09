/**
 * Consultations Page Content
 * Location: apps/hospital/app/dashboard/opd/consultations/consultations-page-content.tsx
 *
 * Client component displaying active OPD consultations with the ability
 * to open the full ConsultationWorkspace for any selected appointment.
 * Uses a state-based approach: shows the consultation list by default,
 * and switches to the workspace view when a consultation is selected.
 *
 * @module ConsultationsPageContent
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
import {
  Stethoscope,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { useActiveConsultations } from "@/lib/hooks/use-consultation";
import { ConsultationWorkspace } from "@/components/opd/consultation/consultation-workspace";

// =============================================================================
// TYPES
// =============================================================================

/** Shape of an active consultation record returned by the API */
interface ActiveConsultation {
  id: string;
  patientId: string;
  providerId: string | null;
  departmentId: string | null;
  appointmentDate: string;
  startTime: string | null;
  status: string;
  consultationType: string | null;
  vitalsRecorded: boolean;
}

/** Selected consultation state for workspace view */
interface SelectedConsultation {
  appointmentId: string;
  patientId: string;
  consultationType: string | null;
  providerId: string | null;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Consultations page content with list and workspace views
 *
 * Renders a list of active consultations (appointments with IN_CONSULTATION
 * status). Selecting a consultation switches to the full ConsultationWorkspace
 * view. A back button returns to the list.
 *
 * @component
 *
 * @example
 * ```tsx
 * <ConsultationsPageContent />
 * ```
 */
export function ConsultationsPageContent(): React.ReactNode {
  const [selected, setSelected] = useState<SelectedConsultation | null>(null);

  const handleSelect = useCallback((consultation: ActiveConsultation) => {
    setSelected({
      appointmentId: consultation.id,
      patientId: consultation.patientId,
      consultationType: consultation.consultationType,
      providerId: consultation.providerId,
    });
  }, []);

  const handleBack = useCallback(() => {
    setSelected(null);
  }, []);

  if (selected) {
    return <WorkspaceView selected={selected} onBack={handleBack} />;
  }

  return <ConsultationsList onSelect={handleSelect} />;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the ConsultationsList component */
interface ConsultationsListProps {
  /** Callback when a consultation is selected */
  onSelect: (consultation: ActiveConsultation) => void;
}

/**
 * Active consultations list with loading and empty states
 *
 * Fetches active consultations via SWR and renders them as cards.
 * Each card shows patient ID, appointment type, vitals status,
 * and an "Open" button to launch the workspace.
 *
 * @component
 * @param {ConsultationsListProps} props - Component props
 */
function ConsultationsList({
  onSelect,
}: ConsultationsListProps): React.ReactNode {
  const { data, error, isLoading } = useActiveConsultations();

  if (isLoading) {
    return <ListLoading />;
  }

  if (error) {
    return <ListError message={error.message} />;
  }

  const consultations = (data ?? []) as ActiveConsultation[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Active Consultations</h2>
          <Badge variant="secondary">{consultations.length}</Badge>
        </div>
      </div>

      {consultations.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-3">
          {consultations.map((consultation) => (
            <ConsultationCard
              key={consultation.id}
              consultation={consultation}
              onOpen={() => onSelect(consultation)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Props for the ConsultationCard component */
interface ConsultationCardProps {
  /** Active consultation record */
  consultation: ActiveConsultation;
  /** Callback to open the consultation workspace */
  onOpen: () => void;
}

/**
 * Individual consultation card showing appointment details
 *
 * Displays patient ID, consultation type, vitals status, and start time.
 * Provides an "Open" button to navigate to the full workspace.
 *
 * @component
 * @param {ConsultationCardProps} props - Component props
 */
function ConsultationCard({
  consultation,
  onOpen,
}: ConsultationCardProps): React.ReactNode {
  return (
    <Card className="hover:border-primary/50 transition-colors">
      <CardContent className="flex items-center justify-between py-4">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Stethoscope className="h-5 w-5 text-primary" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium leading-none">
              Patient: {consultation.patientId}
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {consultation.consultationType && (
                <Badge variant="outline" className="text-xs">
                  {formatConsultationType(consultation.consultationType)}
                </Badge>
              )}
              <VitalsStatusBadge recorded={consultation.vitalsRecorded} />
              {consultation.startTime && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {consultation.startTime}
                </span>
              )}
            </div>
          </div>
        </div>
        <Button size="sm" onClick={onOpen}>
          Open
          <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </CardContent>
    </Card>
  );
}

/** Props for the WorkspaceView component */
interface WorkspaceViewProps {
  /** Selected consultation details */
  selected: SelectedConsultation;
  /** Callback to return to the list view */
  onBack: () => void;
}

/**
 * Workspace view wrapping the ConsultationWorkspace with a back button
 *
 * @component
 * @param {WorkspaceViewProps} props - Component props
 */
function WorkspaceView({
  selected,
  onBack,
}: WorkspaceViewProps): React.ReactNode {
  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-1.5" />
        Back to Consultations
      </Button>
      <ConsultationWorkspace
        appointmentId={selected.appointmentId}
        appointmentType={selected.consultationType ?? undefined}
        providerId={selected.providerId ?? undefined}
      />
    </div>
  );
}

// =============================================================================
// PRESENTATIONAL HELPERS
// =============================================================================

/** Props for the VitalsStatusBadge component */
interface VitalsStatusBadgeProps {
  /** Whether vitals have been recorded */
  recorded: boolean;
}

/**
 * Badge indicating whether vitals have been recorded
 *
 * @component
 * @param {VitalsStatusBadgeProps} props - Component props
 */
function VitalsStatusBadge({
  recorded,
}: VitalsStatusBadgeProps): React.ReactNode {
  if (recorded) {
    return (
      <Badge variant="default" className="text-xs">
        Vitals ✓
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="text-xs">
      No Vitals
    </Badge>
  );
}

/**
 * Formats a consultation type string for display
 *
 * @param type - Raw consultation type (e.g., "opd", "follow_up")
 * @returns Formatted display string (e.g., "OPD", "Follow-up")
 */
function formatConsultationType(type: string): string {
  const typeMap: Record<string, string> = {
    opd: "OPD",
    follow_up: "Follow-up",
    emergency: "Emergency",
    teleconsult: "Teleconsult",
  };
  return typeMap[type] ?? type;
}

/**
 * Loading skeleton for the consultations list
 *
 * @component
 */
function ListLoading(): React.ReactNode {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Stethoscope className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Active Consultations</h2>
      </div>
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">
          Loading consultations...
        </span>
      </div>
    </div>
  );
}

/** Props for the ListError component */
interface ListErrorProps {
  /** Error message to display */
  message: string;
}

/**
 * Error state for the consultations list
 *
 * @component
 * @param {ListErrorProps} props - Component props
 */
function ListError({ message }: ListErrorProps): React.ReactNode {
  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <CardTitle className="text-destructive">
            Failed to Load Consultations
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Empty state when no active consultations exist
 *
 * @component
 */
function EmptyState(): React.ReactNode {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12">
        <Stethoscope className="h-10 w-10 text-muted-foreground/50 mb-3" />
        <p className="text-sm font-medium text-muted-foreground">
          No active consultations
        </p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          Consultations will appear here when patients are called in from the
          queue.
        </p>
      </CardContent>
    </Card>
  );
}
