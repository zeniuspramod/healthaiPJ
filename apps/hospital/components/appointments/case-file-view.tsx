/**
 * Case File View
 * Location: apps/hospital/components/appointments/case-file-view.tsx
 *
 * Displays the auto-generated case file (ConsultationNote) for an appointment.
 * Shows pre-populated patient demographics, social history, and all clinical
 * documentation sections. Supports PDF export and draft/finalized status.
 *
 * @module CaseFileView
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Skeleton,
} from "@healthai/ui";
import {
  FileText,
  Download,
  Loader2,
  AlertCircle,
  ClipboardList,
  Stethoscope,
  Pill,
  CalendarCheck,
} from "lucide-react";
import {
  useCaseFile,
  useExportCaseFilePdf,
} from "@/lib/hooks/use-appointments";
import type { CaseFileResponse } from "@/services/appointments/case-file.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Labels for case file clinical sections */
const CLINICAL_SECTIONS: ReadonlyArray<{
  key: keyof CaseFileResponse;
  label: string;
  icon: typeof FileText;
}> = [
  { key: "chiefComplaint", label: "Chief Complaint", icon: ClipboardList },
  {
    key: "historyOfPresentIllness",
    label: "History of Present Illness",
    icon: FileText,
  },
  { key: "pastMedicalHistory", label: "Past Medical History", icon: FileText },
  { key: "familyHistory", label: "Family History", icon: FileText },
  { key: "socialHistory", label: "Social History", icon: FileText },
  { key: "allergies", label: "Allergies", icon: AlertCircle },
  { key: "currentMedications", label: "Current Medications", icon: Pill },
  {
    key: "generalExamination",
    label: "General Examination",
    icon: Stethoscope,
  },
  {
    key: "provisionalDiagnosis",
    label: "Provisional Diagnosis",
    icon: Stethoscope,
  },
  { key: "treatmentPlan", label: "Treatment Plan", icon: ClipboardList },
  { key: "prescriptions", label: "Prescriptions", icon: Pill },
  { key: "followUpAdvice", label: "Follow-up Advice", icon: CalendarCheck },
] as const;

// =============================================================================
// TYPES
// =============================================================================

interface CaseFileViewProps {
  appointmentId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Case file viewer for an appointment
 *
 * Fetches and displays the auto-generated case file with all clinical sections.
 * Supports PDF export and shows draft/finalized status badge.
 *
 * @component
 * @param {CaseFileViewProps} props - Appointment ID to load case file for
 *
 * @example
 * ```tsx
 * <CaseFileView appointmentId="apt_123" />
 * ```
 */
export function CaseFileView({ appointmentId }: CaseFileViewProps) {
  const { data: caseFile, error, isLoading } = useCaseFile(appointmentId);

  if (isLoading) return <CaseFileSkeleton />;
  if (error || !caseFile) {
    return <CaseFileError message={error?.message} />;
  }

  return (
    <div className="space-y-4">
      <CaseFileHeader caseFile={caseFile} appointmentId={appointmentId} />
      <CaseFileSections caseFile={caseFile} />
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Header with case file status badge and PDF export button
 *
 * @component
 * @param props - Case file data and appointment ID for export
 */
function CaseFileHeader({
  caseFile,
  appointmentId,
}: {
  caseFile: CaseFileResponse;
  appointmentId: string;
}) {
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const { trigger: exportPdf, isMutating: isExporting } =
    useExportCaseFilePdf(appointmentId);

  const handleExport = useCallback(async () => {
    try {
      const blobUrl = await exportPdf();
      if (blobUrl) {
        setExportUrl(blobUrl);
        window.open(blobUrl, "_blank");
      }
    } catch {
      // Error handled by SWR
    }
  }, [exportPdf]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Case File</CardTitle>
            <StatusBadge
              isDraft={caseFile.isDraft}
              isFinalized={caseFile.isFinalized}
            />
          </div>
          <div className="flex items-center gap-2">
            {exportUrl && (
              <a
                href={exportUrl}
                download
                className="text-xs text-muted-foreground underline"
              >
                Re-download
              </a>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-1" />
              )}
              {isExporting ? "Exporting..." : "Export PDF"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <MetaField label="Note Type" value={caseFile.noteType} />
          <MetaField
            label="Provider"
            value={caseFile.providerId ?? "Unassigned"}
          />
          <MetaField label="Created" value={formatDate(caseFile.createdAt)} />
          <MetaField label="Updated" value={formatDate(caseFile.updatedAt)} />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Renders all clinical sections of the case file
 *
 * @component
 * @param props - Case file data with clinical fields
 */
function CaseFileSections({ caseFile }: { caseFile: CaseFileResponse }) {
  const populatedSections = CLINICAL_SECTIONS.filter(
    (s) => caseFile[s.key] !== null && caseFile[s.key] !== undefined,
  );
  const emptySections = CLINICAL_SECTIONS.filter(
    (s) => caseFile[s.key] === null || caseFile[s.key] === undefined,
  );

  return (
    <div className="space-y-3">
      {populatedSections.map((section) => (
        <SectionCard
          key={section.key}
          label={section.label}
          icon={section.icon}
          content={String(caseFile[section.key])}
        />
      ))}
      {emptySections.length > 0 && (
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">
              Not yet documented: {emptySections.map((s) => s.label).join(", ")}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/**
 * Individual clinical section card
 *
 * @component
 * @param props - Section label, icon, and text content
 */
function SectionCard({
  label,
  icon: Icon,
  content,
}: {
  label: string;
  icon: typeof FileText;
  content: string;
}) {
  return (
    <Card>
      <CardHeader className="py-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">{label}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm whitespace-pre-wrap">{content}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Draft/finalized status badge
 *
 * @component
 * @param props - Draft and finalized flags
 */
function StatusBadge({
  isDraft,
  isFinalized,
}: {
  isDraft: boolean;
  isFinalized: boolean;
}) {
  if (isFinalized) return <Badge variant="default">Finalized</Badge>;
  if (isDraft) return <Badge variant="secondary">Draft</Badge>;
  return <Badge variant="outline">In Progress</Badge>;
}

/**
 * Metadata field with label and value
 *
 * @component
 * @param props - Label and display value
 */
function MetaField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium truncate">{value}</p>
    </div>
  );
}

// =============================================================================
// STATE COMPONENTS
// =============================================================================

/**
 * Error state when case file cannot be loaded
 *
 * @component
 * @param props - Optional error message
 */
function CaseFileError({ message }: { message?: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-8 space-y-3">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <p className="text-sm text-muted-foreground">
          {message || "Case file not found"}
        </p>
      </CardContent>
    </Card>
  );
}

/** Loading skeleton for case file view */
export function CaseFileSkeleton() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a date value for display
 *
 * @param date - Date string or Date object
 * @returns Formatted date string in en-IN locale
 */
function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
