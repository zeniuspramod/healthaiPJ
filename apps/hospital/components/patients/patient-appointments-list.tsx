/**
 * Patient Appointments List Component
 * Location: apps/hospital/components/patients/patient-appointments-list.tsx
 *
 * Patient-centric appointment view. Users search for a patient,
 * then see their appointment history. Links to OPD module for
 * full appointment management.
 *
 * @module PatientAppointmentsList
 */

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Skeleton,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import {
  Calendar,
  Search,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { usePatientSearch } from "@/lib/hooks/use-patients";
import { usePatientAppointments } from "@/lib/hooks/use-appointments";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { PatientResponse } from "@/services/patients";
import type { AppointmentResponse } from "@/services/appointments";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Status badge variant mapping */
const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  SCHEDULED: "outline",
  CHECKED_IN: "default",
  IN_CONSULTATION: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Patient appointments hub — search patient, view their appointments
 *
 * @component
 * @example
 * ```tsx
 * <PatientAppointmentsList />
 * ```
 */
export function PatientAppointmentsList() {
  const [query, setQuery] = useState("");
  const [selectedPatient, setSelectedPatient] =
    useState<PatientResponse | null>(null);
  const debouncedQuery = useDebounce(query, 300);

  const handleSelectPatient = useCallback((patient: PatientResponse) => {
    setSelectedPatient(patient);
    setQuery("");
  }, []);

  return (
    <div className="space-y-6">
      <PatientLookup
        query={query}
        debouncedQuery={debouncedQuery}
        selectedPatient={selectedPatient}
        onQueryChange={setQuery}
        onSelect={handleSelectPatient}
        onClear={() => setSelectedPatient(null)}
      />
      {selectedPatient && <AppointmentHistory patientId={selectedPatient.id} />}
      {!selectedPatient && <AppointmentsPlaceholder />}
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Patient lookup with search and selection
 *
 * @component
 * @param props - Search state and handlers
 */
function PatientLookup({
  query,
  debouncedQuery,
  selectedPatient,
  onQueryChange,
  onSelect,
  onClear,
}: {
  query: string;
  debouncedQuery: string;
  selectedPatient: PatientResponse | null;
  onQueryChange: (v: string) => void;
  onSelect: (p: PatientResponse) => void;
  onClear: () => void;
}) {
  const { data: searchResults } = usePatientSearch(
    debouncedQuery,
    !selectedPatient,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Patient Appointments</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {selectedPatient ? (
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div>
              <p className="font-medium">
                {selectedPatient.firstName} {selectedPatient.lastName}
              </p>
              <p className="text-sm text-muted-foreground">
                {selectedPatient.registrationNumber} · +91{" "}
                {selectedPatient.phone}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onClear}>
              Change Patient
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patient by name or phone..."
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                className="pl-9"
              />
            </div>
            {searchResults?.data && searchResults.data.length > 0 && (
              <PatientDropdown items={searchResults.data} onSelect={onSelect} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Dropdown list of patient search results
 *
 * @component
 * @param props - Patient items and selection handler
 */
function PatientDropdown({
  items,
  onSelect,
}: {
  items: PatientResponse[];
  onSelect: (p: PatientResponse) => void;
}) {
  return (
    <Card className="border shadow-md">
      <CardContent className="p-1">
        {items.map((p) => (
          <button
            key={p.id}
            type="button"
            className="w-full text-left px-3 py-2 rounded hover:bg-muted transition-colors"
            onClick={() => onSelect(p)}
          >
            <p className="text-sm font-medium">
              {p.firstName} {p.lastName}
            </p>
            <p className="text-xs text-muted-foreground">
              {p.registrationNumber} · +91 {p.phone}
            </p>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * Appointment history table for a selected patient
 *
 * @component
 * @param props - Patient ID to fetch appointments for
 */
function AppointmentHistory({ patientId }: { patientId: string }) {
  const router = useRouter();
  const { data, error, isLoading, mutate } = usePatientAppointments(patientId);

  if (isLoading) return <PatientAppointmentsSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">
            Failed to load appointments
          </p>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const items = data?.data ?? [];

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">
            No appointments found for this patient
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            {items.length} Appointment{items.length !== 1 ? "s" : ""}
          </CardTitle>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <AppointmentTable
          items={items}
          onRowClick={(id) => router.push(`/dashboard/appointments/${id}`)}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Appointment data table
 *
 * @component
 * @param props - Appointment items and row click handler
 */
function AppointmentTable({
  items,
  onRowClick,
}: {
  items: AppointmentResponse[];
  onRowClick: (id: string) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Token</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((apt) => (
          <TableRow
            key={apt.id}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => onRowClick(apt.id)}
          >
            <TableCell className="font-mono text-sm">
              {apt.displayToken ?? "-"}
            </TableCell>
            <TableCell className="capitalize">{apt.consultationType}</TableCell>
            <TableCell className="text-sm">
              {new Date(apt.appointmentDate).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
              {apt.reasonForVisit ?? "-"}
            </TableCell>
            <TableCell>
              <Badge
                variant={STATUS_VARIANTS[apt.status] ?? "outline"}
                className="text-xs"
              >
                {apt.status.replace("_", " ")}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Placeholder shown when no patient is selected
 *
 * @component
 */
function AppointmentsPlaceholder() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-12">
        <Calendar className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">
          Search for a patient above to view their appointments
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          For full appointment management, visit the{" "}
          <a
            href="/dashboard/opd"
            className="text-primary underline inline-flex items-center gap-1"
          >
            OPD module <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SKELETON
// =============================================================================

/**
 * Loading skeleton for the patient appointments page
 *
 * @component
 */
export function PatientAppointmentsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
