/**
 * Appointments Table Component
 *
 * Purpose: Display patient's appointments in a table format with pagination and filters
 *
 * Features:
 * - Shows appointment details (date, time, doctor, status, type)
 * - Pagination controls (default 10 per page)
 * - Date range filtering
 * - Links to appointment details
 */

"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import { Badge } from "@healthai/ui";
import { Button } from "@healthai/ui";
import { Input } from "@healthai/ui";
import { Label } from "@healthai/ui";
import { Calendar, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface Appointment {
  id: string;
  appointmentNumber?: string;
  appointmentDate: string | Date;
  appointmentTime?: string;
  status: string;
  appointmentType?: string;
  doctorName?: string;
  doctor?: {
    firstName?: string;
    lastName?: string;
  };
}

interface AppointmentsTableProps {
  appointments: Appointment[];
  patientId: string;
}

// ============================================================================
// SECTION 2: HELPER FUNCTIONS
// ============================================================================

/**
 * Get badge variant based on appointment status
 */
const getStatusBadgeVariant = (
  status: string,
): "default" | "secondary" | "destructive" | "outline" => {
  switch (status.toLowerCase()) {
    case "completed":
    case "checked-in":
      return "default";
    case "scheduled":
    case "confirmed":
      return "secondary";
    case "cancelled":
    case "no-show":
      return "destructive";
    default:
      return "outline";
  }
};

/**
 * Get doctor name from appointment
 */
const getDoctorName = (appointment: Appointment): string => {
  if (appointment.doctorName) return appointment.doctorName;
  if (appointment.doctor) {
    const { firstName, lastName } = appointment.doctor;
    if (firstName && lastName) return `Dr. ${firstName} ${lastName}`;
    if (firstName) return `Dr. ${firstName}`;
  }
  return "Not assigned";
};

/**
 * Format appointment date and time
 */
const formatAppointmentDateTime = (
  date: string | Date,
  time?: string,
): string => {
  const dateStr = format(new Date(date), "PPP");
  if (time) {
    return `${dateStr} at ${time}`;
  }
  return dateStr;
};

// ============================================================================
// SECTION 3: COMPONENT DEFINITION
// ============================================================================

/**
 * AppointmentsTable Component
 *
 * Displays patient's appointments in a table format with pagination and date filters
 */
export function AppointmentsTable({
  appointments,
  patientId,
}: AppointmentsTableProps) {
  // ==========================================================================
  // SECTION 4: STATE MANAGEMENT
  // ==========================================================================

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // ==========================================================================
  // SECTION 5: COMPUTED VALUES
  // ==========================================================================

  /**
   * Filter appointments by date range
   */
  const filteredAppointments = useMemo(() => {
    if (!appointments) return [];

    return appointments.filter((appointment) => {
      const appointmentDate = new Date(appointment.appointmentDate);

      if (startDate && appointmentDate < new Date(startDate)) return false;
      if (endDate && appointmentDate > new Date(endDate)) return false;

      return true;
    });
  }, [appointments, startDate, endDate]);

  /**
   * Paginate filtered appointments
   */
  const paginatedAppointments = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredAppointments.slice(startIndex, endIndex);
  }, [filteredAppointments, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredAppointments.length / pageSize);

  // ==========================================================================
  // SECTION 6: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  /**
   * Handle filter reset
   */
  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  // Early return for empty state
  if (!appointments || appointments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Appointments</CardTitle>
        </CardHeader>
        <CardContent className="py-12 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No appointments found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appointments</CardTitle>
        <p className="text-sm text-muted-foreground">
          Showing {paginatedAppointments.length} of{" "}
          {filteredAppointments.length} appointment
          {filteredAppointments.length !== 1 ? "s" : ""}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Date Filters */}
        <div className="flex gap-4 items-end">
          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
          {(startDate || endDate) && (
            <Button variant="outline" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          )}
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Appointment #</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedAppointments.map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell className="font-medium">
                    {appointment.appointmentNumber ||
                      appointment.id.slice(0, 8)}
                  </TableCell>
                  <TableCell>
                    {formatAppointmentDateTime(
                      appointment.appointmentDate,
                      appointment.appointmentTime,
                    )}
                  </TableCell>
                  <TableCell>{getDoctorName(appointment)}</TableCell>
                  <TableCell>
                    {appointment.appointmentType || "General"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(appointment.status)}>
                      {appointment.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/appointments/${appointment.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Controls - Always displayed */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {Math.max(1, totalPages)}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default AppointmentsTable;
