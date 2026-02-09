/**
 * Consultation Workspace Sub-Components
 * Location: apps/hospital/components/opd/consultation/consultation-workspace-parts.tsx
 *
 * Extracted sub-components for the consultation workspace to keep the
 * main file under the 300-line limit. Includes patient context header,
 * IPD admission dialog, and loading/error states.
 *
 * @module ConsultationWorkspaceParts
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  Badge,
  Button,
  Label,
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@healthai/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Skeleton } from "@healthai/ui";
import { User, AlertTriangle, BedDouble, Loader2 } from "lucide-react";
import { useInitiateAdmission } from "@/lib/hooks/use-consultation";
import { BED_TYPES, type InitiateAdmission } from "@/services/opd/consultation";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for bed types */
const BED_TYPE_LABELS: Record<string, string> = {
  general: "General Ward",
  semi_private: "Semi-Private",
  private: "Private Room",
  icu: "ICU",
  nicu: "NICU",
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the PatientContextHeader component */
interface PatientContextHeaderProps {
  /** Patient display information */
  patient: {
    name: string;
    age?: number;
    gender?: string;
  };
  /** Appointment type label */
  appointmentType?: string;
}

/** Props for the AdmitDialog component */
interface AdmitDialogProps {
  /** Appointment ID for the admission request */
  appointmentId: string;
  /** Whether the dialog is open */
  isOpen: boolean;
  /** Callback to close the dialog */
  onClose: () => void;
  /** Callback after successful admission initiation */
  onComplete: () => void;
}

// =============================================================================
// COMPONENTS
// =============================================================================

/**
 * Patient context header with name, age, gender, and appointment type
 *
 * Displays a compact header bar with patient demographics and the
 * current appointment type for quick reference during consultation.
 *
 * @component
 * @param {PatientContextHeaderProps} props - Component props
 *
 * @example
 * ```tsx
 * <PatientContextHeader
 *   patient={{ name: "John Doe", age: 45, gender: "Male" }}
 *   appointmentType="OPD"
 * />
 * ```
 */
export function PatientContextHeader({
  patient,
  appointmentType,
}: PatientContextHeaderProps): React.ReactNode {
  return (
    <Card>
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{patient.name}</span>
            {patient.age != null && (
              <Badge variant="outline" className="text-xs">
                {patient.age} yrs
              </Badge>
            )}
            {patient.gender && (
              <Badge variant="outline" className="text-xs">
                {patient.gender}
              </Badge>
            )}
            {appointmentType && (
              <Badge variant="secondary" className="text-xs">
                {appointmentType}
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * IPD admission dialog with bed type selection
 *
 * Opens a dialog for the doctor to select ward preference and bed type
 * when admitting a patient from OPD to IPD. Uses useInitiateAdmission
 * hook to submit the admission request.
 *
 * @component
 * @param {AdmitDialogProps} props - Component props
 *
 * @example
 * ```tsx
 * <AdmitDialog
 *   appointmentId="apt_123"
 *   isOpen={showDialog}
 *   onClose={() => setShowDialog(false)}
 *   onComplete={handleAdmitComplete}
 * />
 * ```
 */
export function AdmitDialog({
  appointmentId,
  isOpen,
  onClose,
  onComplete,
}: AdmitDialogProps): React.ReactNode {
  const { trigger: initiateAdmission, isMutating } =
    useInitiateAdmission(appointmentId);
  const [bedType, setBedType] = useState<string>("");
  const [wardPreference, setWardPreference] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(async () => {
    setError(null);
    try {
      const data: InitiateAdmission = {
        ...(bedType
          ? { bedType: bedType as InitiateAdmission["bedType"] }
          : {}),
        ...(wardPreference ? { wardPreference } : {}),
        ...(reason ? { admissionReason: reason } : {}),
      };
      await initiateAdmission(data);
      onComplete();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to initiate admission";
      setError(message);
    }
  }, [bedType, wardPreference, reason, initiateAdmission, onComplete]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BedDouble className="h-5 w-5" />
            Admit to IPD
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm">Bed Type</Label>
            <Select value={bedType} onValueChange={setBedType}>
              <SelectTrigger>
                <SelectValue placeholder="Select bed type" />
              </SelectTrigger>
              <SelectContent>
                {BED_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {BED_TYPE_LABELS[type] ?? type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">Ward Preference</Label>
            <Textarea
              value={wardPreference}
              onChange={(e) => setWardPreference(e.target.value)}
              placeholder="Optional ward preference..."
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">Admission Reason</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for admission..."
              rows={2}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isMutating}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isMutating}>
              {isMutating ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <BedDouble className="h-4 w-4 mr-1.5" />
              )}
              {isMutating ? "Admitting..." : "Initiate Admission"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Loading skeleton for the consultation workspace
 *
 * @component
 */
export function WorkspaceLoading(): React.ReactNode {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-12 w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Error state display for the consultation workspace
 *
 * @component
 * @param {{ message: string }} props - Error message to display
 */
export function WorkspaceError({
  message,
}: {
  message: string;
}): React.ReactNode {
  return (
    <Card>
      <CardContent className="py-8 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
        <p className="text-sm text-destructive">{message}</p>
      </CardContent>
    </Card>
  );
}
