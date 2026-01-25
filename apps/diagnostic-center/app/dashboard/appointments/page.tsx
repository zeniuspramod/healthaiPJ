"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Button, Badge, Input, Pagination } from "@healthai/ui";
import {
  Calendar,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  UserCheck,
  Ban,
  RotateCcw,
  Plus,
} from "lucide-react";
import { CancelAppointmentDialog } from "@/components/appointments/cancel-appointment-dialog";
import { RescheduleAppointmentDialog } from "@/components/appointments/reschedule-appointment-dialog";
import { AppointmentModal } from "@/components/front-desk/appointment-modal";
import { format } from "date-fns";
import { toast } from "sonner";

interface Appointment {
  id: string;
  appointmentNumber: string;
  appointmentDate: Date;
  appointmentTime: string;
  status: string;
  serviceType: string;
  bookingType: string;
  patient: {
    firstName: string;
    lastName: string;
    phone: string;
    mrn: string;
  };
}

const STATUS_CONFIG = {
  scheduled: {
    label: "Scheduled",
    variant: "secondary" as const,
    icon: Clock,
    color: "bg-blue-100 text-blue-800",
  },
  confirmed: {
    label: "Confirmed",
    variant: "default" as const,
    icon: CheckCircle,
    color: "bg-green-100 text-green-800",
  },
  in_progress: {
    label: "In Progress",
    variant: "default" as const,
    icon: UserCheck,
    color: "bg-purple-100 text-purple-800",
  },
  completed: {
    label: "Completed",
    variant: "outline" as const,
    icon: CheckCircle,
    color: "bg-gray-100 text-gray-800",
  },
  cancelled: {
    label: "Cancelled",
    variant: "destructive" as const,
    icon: XCircle,
    color: "bg-red-100 text-red-800",
  },
  no_show: {
    label: "No Show",
    variant: "destructive" as const,
    icon: Ban,
    color: "bg-orange-100 text-orange-800",
  },
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [bookingTypeFilter, setBookingTypeFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>(
    format(new Date(), "yyyy-MM-dd"),
  ); // Default to today
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pageSizeOptions] = useState([10, 25, 50, 100]);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);

  useEffect(() => {
    fetchAppointments();
  }, [statusFilter, bookingTypeFilter, dateFilter]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();

      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }

      if (bookingTypeFilter !== "all") {
        params.append("bookingType", bookingTypeFilter);
      }

      if (dateFilter) {
        params.append("date", dateFilter);
      }

      const queryString = params.toString();
      const url = `/api/appointments${queryString ? `?${queryString}` : ""}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setAppointments(
          data.map((a: any) => ({
            ...a,
            appointmentDate: new Date(a.appointmentDate),
          })),
        );
        setCurrentPage(1);
      } else {
        const errorText = await res.text();
        console.error("API Error:", res.status, errorText);
        toast.error(`Failed to load appointments: ${res.status}`);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Failed to load appointments");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (appointmentId: string) => {
    try {
      const res = await fetch(`/api/appointments/${appointmentId}/confirm`, {
        method: "POST",
      });
      if (res.ok) {
        toast.success("Appointment confirmed");
        fetchAppointments();
      } else {
        toast.error("Failed to confirm appointment");
      }
    } catch (error) {
      toast.error("Failed to confirm appointment");
    }
  };

  const handleCheckIn = async (appointmentId: string) => {
    try {
      const res = await fetch(`/api/appointments/${appointmentId}/check-in`, {
        method: "POST",
      });
      if (res.ok) {
        toast.success("Patient checked in");
        fetchAppointments();
      } else {
        toast.error("Failed to check in patient");
      }
    } catch (error) {
      toast.error("Failed to check in patient");
    }
  };

  const openCancelDialog = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setCancelDialogOpen(true);
  };

  const openRescheduleDialog = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleDialogOpen(true);
  };

  useEffect(() => {
    const handleUpdate = () => fetchAppointments();

    if (typeof window !== "undefined") {
      const socket = (window as any).socket;
      if (socket) {
        socket.on("appointment:confirmed", handleUpdate);
        socket.on("appointment:rescheduled", handleUpdate);
        socket.on("appointment:cancelled", handleUpdate);
        socket.on("appointment:checked-in", handleUpdate);
        socket.on("appointment:created", handleUpdate);

        return () => {
          socket.off("appointment:confirmed", handleUpdate);
          socket.off("appointment:rescheduled", handleUpdate);
          socket.off("appointment:cancelled", handleUpdate);
          socket.off("appointment:checked-in", handleUpdate);
          socket.off("appointment:created", handleUpdate);
        };
      }
    }
  }, []);

  const filteredAppointments = appointments.filter(
    (apt) =>
      apt.patient.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.patient.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.appointmentNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.patient.mrn?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Sort by appointment time
  const sortedAppointments = [...filteredAppointments].sort((a, b) => {
    const timeA = a.appointmentTime.toLowerCase();
    const timeB = b.appointmentTime.toLowerCase();
    return timeA.localeCompare(timeB);
  });

  const totalPages = Math.ceil(sortedAppointments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAppointments = sortedAppointments.slice(startIndex, endIndex);

  // Helper to check if appointment date is in the past
  const isAppointmentPast = (appointmentDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const aptDate = new Date(appointmentDate);
    aptDate.setHours(0, 0, 0, 0);
    return aptDate < today;
  };

  // Helper to check if appointment date is today or future
  const isAppointmentTodayOrFuture = (appointmentDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const aptDate = new Date(appointmentDate);
    aptDate.setHours(0, 0, 0, 0);
    return aptDate >= today;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setItemsPerPage(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  return (
    <div className="space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Appointments</h1>
          <p className="text-muted-foreground">Manage patient appointments</p>
        </div>
        <AppointmentModal>
          <Button className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Book Appointment
          </Button>
        </AppointmentModal>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, MRN, or #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full"
                placeholder="Filter by date"
              />
            </div>

            <select
              className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No Show</option>
            </select>

            <select
              className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={bookingTypeFilter}
              onChange={(e) => setBookingTypeFilter(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="scheduled">Scheduled</option>
              <option value="walk_in">Walk-in</option>
              <option value="home_collection">Home Collection</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing {startIndex + 1}-
          {Math.min(endIndex, sortedAppointments.length)} of{" "}
          {sortedAppointments.length} appointments
        </div>
        {dateFilter && dateFilter !== format(new Date(), "yyyy-MM-dd") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDateFilter(format(new Date(), "yyyy-MM-dd"))}
          >
            Back to today
          </Button>
        )}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Appointment #
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Patient
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">MRN</th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Time
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  Phone
                </th>
                <th className="px-4 py-3 text-right text-sm font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(5)
                  .fill(0)
                  .map((_, i) => (
                    <tr key={i} className="border-b">
                      <td colSpan={9} className="px-4 py-4">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
              ) : paginatedAppointments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      No appointments found
                    </p>
                    {(searchQuery ||
                      dateFilter ||
                      statusFilter !== "all" ||
                      bookingTypeFilter !== "all") && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Try adjusting your filters
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedAppointments.map((appointment) => {
                  const statusConfig =
                    STATUS_CONFIG[
                      appointment.status as keyof typeof STATUS_CONFIG
                    ];
                  const StatusIcon = statusConfig?.icon || Clock;

                  return (
                    <tr
                      key={appointment.id}
                      className="border-b hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-4 py-4 text-sm font-medium">
                        {appointment.appointmentNumber}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {appointment.patient.firstName}{" "}
                        {appointment.patient.lastName}
                      </td>
                      <td className="px-4 py-4 text-sm text-muted-foreground">
                        {appointment.patient.mrn || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {format(appointment.appointmentDate, "MMM d, yyyy")}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {appointment.appointmentTime}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <Badge variant="outline" className="text-xs">
                          {appointment.bookingType.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <Badge className={statusConfig?.color}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig?.label || appointment.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-sm text-muted-foreground">
                        {appointment.patient.phone}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <div className="flex gap-1 justify-end">
                          {isAppointmentPast(appointment.appointmentDate) ? (
                            // Past appointments: Only reschedule option
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openRescheduleDialog(appointment)}
                              title="Reschedule"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          ) : (
                            // Today or future appointments: Full actions based on status
                            <>
                              {appointment.status === "scheduled" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      handleConfirm(appointment.id)
                                    }
                                    title="Confirm"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      openRescheduleDialog(appointment)
                                    }
                                    title="Reschedule"
                                  >
                                    <RotateCcw className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      openCancelDialog(appointment)
                                    }
                                    title="Cancel"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}

                              {appointment.status === "confirmed" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      handleCheckIn(appointment.id)
                                    }
                                    title="Check In"
                                  >
                                    <UserCheck className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      openRescheduleDialog(appointment)
                                    }
                                    title="Reschedule"
                                  >
                                    <RotateCcw className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      openCancelDialog(appointment)
                                    }
                                    title="Cancel"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages || 1}
        pageSize={itemsPerPage}
        pageSizeOptions={pageSizeOptions}
        total={sortedAppointments.length}
        itemName="appointments"
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        isLoading={loading}
      />

      {selectedAppointment && (
        <>
          <CancelAppointmentDialog
            open={cancelDialogOpen}
            onOpenChange={setCancelDialogOpen}
            appointment={selectedAppointment}
            onSuccess={fetchAppointments}
          />

          <RescheduleAppointmentDialog
            open={rescheduleDialogOpen}
            onOpenChange={setRescheduleDialogOpen}
            appointment={selectedAppointment}
            onSuccess={fetchAppointments}
          />
        </>
      )}
    </div>
  );
}
