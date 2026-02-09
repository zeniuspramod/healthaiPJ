/**
 * Appointment Detail Page
 * Location: apps/hospital/app/dashboard/appointments/[id]/page.tsx
 *
 * Client component that displays appointment details and the
 * associated case file. Uses SWR hooks for data fetching.
 *
 * @route /dashboard/appointments/:id
 * @access Requires authentication and appointment:read permission
 */

"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Skeleton,
} from "@healthai/ui";
import { ArrowLeft, AlertCircle, Calendar, User } from "lucide-react";
import { useAppointment } from "@/lib/hooks/use-appointments";
import {
  CaseFileView,
  CaseFileSkeleton,
} from "@/components/appointments/case-file-view";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Display labels for consultation types */
const CONSULTATION_LABELS: Record<string, string> = {
  opd: "OPD",
  follow_up: "Follow-up",
  emergency: "Emergency",
  teleconsult: "Teleconsult",
};

// =============================================================================
// TYPES
// =============================================================================

interface PageProps {
  params: Promise<{ id: string }>;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Appointment detail page — shows appointment info and case file
 *
 * @param props - Route params containing appointment ID
 * @returns Client-rendered appointment detail view
 */
export default function AppointmentDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { data: appointment, error, isLoading } = useAppointment(id);

  if (isLoading) return <AppointmentDetailSkeleton />;
  if (error || !appointment) {
    return (
      <div className="container py-6 max-w-3xl">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm text-muted-foreground">
              {error?.message || "Appointment not found"}
            </p>
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div>
          <h1 className="text-xl font-semibold">
            Appointment{" "}
            {appointment.displayToken ?? appointment.tokenNumber ?? ""}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline">
              {CONSULTATION_LABELS[appointment.consultationType] ??
                appointment.consultationType}
            </Badge>
            <Badge variant="secondary">{appointment.status}</Badge>
          </div>
        </div>
      </div>

      <AppointmentSummaryCard appointment={appointment} />
      <CaseFileView appointmentId={id} />
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Summary card showing appointment metadata
 *
 * @component
 * @param props - Appointment response data
 */
function AppointmentSummaryCard({
  appointment,
}: {
  appointment: {
    patientId: string;
    appointmentDate: Date | string;
    status: string;
    reasonForVisit: string | null;
  };
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">
          Appointment Details
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-start gap-2">
            <User className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Patient ID</p>
              <p className="font-mono text-xs">{appointment.patientId}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p>
                {new Date(appointment.appointmentDate).toLocaleDateString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  },
                )}
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <p className="font-medium">{appointment.status}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Reason</p>
            <p>{appointment.reasonForVisit ?? "Not specified"}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Loading skeleton for appointment detail page
 *
 * @component
 */
function AppointmentDetailSkeleton() {
  return (
    <div className="container py-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <div className="space-y-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
      <Skeleton className="h-32 w-full" />
      <CaseFileSkeleton />
    </div>
  );
}
