/**
 * Prescriptions Page Content
 * Location: apps/hospital/app/dashboard/opd/prescriptions/prescriptions-page-content.tsx
 *
 * Client component displaying OPD prescriptions with the ability to open
 * the PrescriptionBuilder for a selected appointment. Uses a state-based
 * approach: shows the active consultations list by default, and switches
 * to the builder view when a consultation is selected.
 *
 * @module PrescriptionsPageContent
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
  Pill,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Clock,
  Stethoscope,
} from "lucide-react";
import { useActiveConsultations } from "@/lib/hooks/use-consultation";
import { PrescriptionBuilder } from "@/components/opd/prescription/prescription-builder";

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

/** Selected consultation state for builder view */
interface SelectedConsultation {
  appointmentId: string;
  patientId: string;
  providerId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Prescriptions page content with consultation list and builder views
 *
 * Renders a list of active consultations (appointments with IN_CONSULTATION
 * status). Selecting a consultation switches to the PrescriptionBuilder
 * view. A back button returns to the list.
 *
 * @component
 *
 * @example
 * ```tsx
 * <PrescriptionsPageContent />
 * ```
 */
export function PrescriptionsPageContent(): React.ReactNode {
  const [selected, setSelected] = useState<SelectedConsultation | null>(null);

  const handleSelect = useCallback((consultation: ActiveConsultation) => {
    setSelected({
      appointmentId: consultation.id,
      patientId: consultation.patientId,
      providerId: consultation.providerId ?? "",
    });
  }, []);

  const handleBack = useCallback(() => {
    setSelected(null);
  }, []);

  if (selected) {
    return <BuilderView selected={selected} onBack={handleBack} />;
  }

  return <ConsultationsList onSelect={handleSelect} />;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the ConsultationsList component */
interface ConsultationsListProps {
  /** Callback when a consultation is selected for prescribing */
  onSelect: (consultation: ActiveConsultation) => void;
}

/**
 * Active consultations list for prescription creation
 *
 * Fetches active consultations via SWR and renders them as selectable
 * cards. Each card shows patient ID, consultation type, and an
 * "Write Rx" button to open the prescription builder.
 *
 * @component
 * @param {ConsultationsListProps} props - Component props
 */
function ConsultationsList({
  onSelect,
}: ConsultationsListProps): React.ReactNode {
  const { data, error, isLoading } = useActiveConsultations();

  if (isLoading) return <ListLoading />;
  if (error) return <ListError message={error.message} />;

  const consultations = (data ?? []) as ActiveConsultation[];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Pill className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Write Prescription</h2>
        <Badge variant="secondary">{consultations.length}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Select an active consultation to create a prescription.
      </p>
      {consultations.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-3">
          {consultations.map((c) => (
            <ConsultationCard
              key={c.id}
              consultation={c}
              onOpen={() => onSelect(c)}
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
  /** Callback to open the prescription builder */
  onOpen: () => void;
}

/**
 * Individual consultation card with "Write Rx" action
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
                  {consultation.consultationType.toUpperCase()}
                </Badge>
              )}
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
          Write Rx
          <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </CardContent>
    </Card>
  );
}

/** Props for the BuilderView component */
interface BuilderViewProps {
  /** Selected consultation details */
  selected: SelectedConsultation;
  /** Callback to return to the list view */
  onBack: () => void;
}

/**
 * Builder view wrapping the PrescriptionBuilder with a back button
 *
 * @component
 * @param {BuilderViewProps} props - Component props
 */
function BuilderView({ selected, onBack }: BuilderViewProps): React.ReactNode {
  const handleSuccess = useCallback(() => {
    onBack();
  }, [onBack]);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-1.5" />
        Back to Consultations
      </Button>
      <PrescriptionBuilder
        appointmentId={selected.appointmentId}
        patientId={selected.patientId}
        providerId={selected.providerId}
        onSuccess={handleSuccess}
      />
    </div>
  );
}

// =============================================================================
// PRESENTATIONAL HELPERS
// =============================================================================

/**
 * Loading skeleton for the consultations list
 *
 * @component
 */
function ListLoading(): React.ReactNode {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Pill className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Write Prescription</h2>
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
        <Pill className="h-10 w-10 text-muted-foreground/50 mb-3" />
        <p className="text-sm font-medium text-muted-foreground">
          No active consultations
        </p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          Prescriptions can be written when patients are in consultation.
        </p>
      </CardContent>
    </Card>
  );
}
