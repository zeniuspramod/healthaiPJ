/**
 * Appointment Check-In Form
 * Location: apps/hospital/components/appointments/check-in-form.tsx
 *
 * Multi-section form for patient check-in: patient lookup by phone,
 * department/doctor selection, consultation type, and token display.
 *
 * @module AppointmentCheckInForm
 */

"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { UserCheck, Ticket, Loader2 } from "lucide-react";
import { useCheckIn } from "@/lib/hooks/use-appointments";
import { usePatientSearch } from "@/lib/hooks/use-patients";
import { useDepartmentList } from "@/lib/hooks/use-department";
import { useStaffMemberList } from "@/lib/hooks/use-staff-member";
import { PatientLookup } from "@/components/shared/patient-lookup";
import { ProviderLookup } from "@/components/shared/provider-lookup";
import type { ProviderLookupData } from "@/components/shared/provider-lookup";
import {
  createAppointmentCheckInSchema,
  CONSULTATION_TYPES,
  PRIORITY_LEVELS,
  type CreateAppointmentCheckIn,
  type AppointmentResponse,
} from "@/services/appointments";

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

/** Display labels for priority levels */
const PRIORITY_LABELS: Record<string, string> = {
  normal: "Normal",
  urgent: "Urgent",
  emergency: "Emergency",
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Maps StaffMemberResponse to ProviderLookupData format
 *
 * @param staff - Staff member data from API
 * @returns Provider lookup data with required fields
 */
function mapStaffToProvider(staff: {
  id: string;
  firstName: string;
  lastName: string;
  specialization: string | null;
  registrationNo: string | null;
}): ProviderLookupData {
  return {
    id: staff.id,
    firstName: staff.firstName,
    lastName: staff.lastName,
    specialty: staff.specialization,
    registrationNumber: staff.registrationNo,
  };
}

// =============================================================================
// TYPES
// =============================================================================

interface CheckInFormProps {
  onSuccess?: (appointment: AppointmentResponse) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Appointment check-in form with patient lookup and token generation
 *
 * Provides phone-based patient search, department/doctor selection,
 * consultation type picker, and displays the generated queue token.
 *
 * @component
 * @param {CheckInFormProps} props - Optional success callback
 *
 * @example
 * ```tsx
 * <AppointmentCheckInForm onSuccess={(apt) => console.log(apt.displayToken)} />
 * ```
 */
export function AppointmentCheckInForm({ onSuccess }: CheckInFormProps) {
  const [phoneQuery, setPhoneQuery] = useState("");
  const [providerQuery, setProviderQuery] = useState("");
  const [createdAppointment, setCreatedAppointment] =
    useState<AppointmentResponse | null>(null);

  const { data: searchResults } = usePatientSearch(phoneQuery);
  const { data: departments } = useDepartmentList({
    isActive: true,
    pageSize: 100,
  });
  const { data: staffResults } = useStaffMemberList({ search: providerQuery });
  const { trigger: checkIn, isMutating } = useCheckIn();

  const form = useForm<CreateAppointmentCheckIn>({
    resolver: zodResolver(createAppointmentCheckInSchema) as never,
    defaultValues: { consultationType: "opd", priority: "normal" },
  });

  const selectedPatientId = form.watch("patientId");
  const selectedProviderId = form.watch("providerId");

  const handleSubmit = useCallback(
    async (data: CreateAppointmentCheckIn) => {
      try {
        const result = await checkIn(data);
        if (result) {
          setCreatedAppointment(result);
          onSuccess?.(result);
        }
      } catch {
        // Error handled by SWR — isMutating resets
      }
    },
    [checkIn, onSuccess],
  );

  // Map staff members to provider lookup format
  const providers: ProviderLookupData[] =
    staffResults?.data?.map(mapStaffToProvider) ?? [];

  if (createdAppointment) {
    return (
      <TokenDisplay
        appointment={createdAppointment}
        onReset={() => {
          setCreatedAppointment(null);
          form.reset();
          setPhoneQuery("");
        }}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Patient Check-In</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <PatientLookup
            phoneQuery={phoneQuery}
            onPhoneChange={setPhoneQuery}
            patients={searchResults?.data ?? []}
            selectedId={selectedPatientId}
            onSelect={(id) => form.setValue("patientId", id)}
          />
          <ProviderLookup
            searchQuery={providerQuery}
            onSearchChange={setProviderQuery}
            providers={providers}
            selectedId={selectedProviderId}
            onSelect={(id) => form.setValue("providerId", id)}
          />
          <ConsultationFields
            form={form}
            departments={departments?.data ?? []}
          />
          <Button
            type="submit"
            disabled={isMutating || !selectedPatientId}
            className="w-full"
          >
            {isMutating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Ticket className="h-4 w-4 mr-2" />
            )}
            {isMutating ? "Checking in..." : "Check In & Generate Token"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Consultation type, department, priority, and reason fields
 *
 * @component
 * @param props - Form instance and department list
 */
function ConsultationFields({
  form,
  departments,
}: {
  form: ReturnType<typeof useForm<CreateAppointmentCheckIn>>;
  departments: Array<{ id: string; name: string }>;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label>Consultation Type</Label>
        <Select
          value={form.watch("consultationType")}
          onValueChange={(v) =>
            form.setValue(
              "consultationType",
              v as CreateAppointmentCheckIn["consultationType"],
            )
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONSULTATION_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {CONSULTATION_LABELS[t] ?? t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Priority</Label>
        <Select
          value={form.watch("priority")}
          onValueChange={(v) =>
            form.setValue("priority", v as CreateAppointmentCheckIn["priority"])
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRIORITY_LEVELS.map((p) => (
              <SelectItem key={p} value={p}>
                {PRIORITY_LABELS[p] ?? p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Department</Label>
        <Select onValueChange={(v) => form.setValue("departmentId", v)}>
          <SelectTrigger>
            <SelectValue placeholder="Select department" />
          </SelectTrigger>
          <SelectContent>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Reason for Visit</Label>
        <Input
          placeholder="Brief reason..."
          {...form.register("reasonForVisit")}
        />
      </div>
    </div>
  );
}

/**
 * Token display card shown after successful check-in
 *
 * @component
 * @param props - Created appointment and reset handler
 */
function TokenDisplay({
  appointment,
  onReset,
}: {
  appointment: AppointmentResponse;
  onReset: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
        <Ticket className="h-12 w-12 text-primary" />
        <p className="text-sm text-muted-foreground">Queue Token Generated</p>
        <p className="text-5xl font-bold tracking-wider text-primary">
          {appointment.displayToken ?? appointment.tokenNumber ?? "-"}
        </p>
        <div className="text-sm text-muted-foreground text-center space-y-1">
          <p>
            Consultation:{" "}
            {CONSULTATION_LABELS[appointment.consultationType] ??
              appointment.consultationType}
          </p>
          <p>
            Status: <Badge variant="outline">{appointment.status}</Badge>
          </p>
        </div>
        <Button onClick={onReset} variant="outline" className="mt-4">
          Check In Another Patient
        </Button>
      </CardContent>
    </Card>
  );
}
