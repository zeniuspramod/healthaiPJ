"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Button, Badge } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import {
  Calendar,
  CalendarIcon,
  CheckCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui";
import { Calendar as CalendarComponent } from "@healthai/ui";
import { cn } from "@/lib/utils";
import { RegistrationModal } from "../front-desk/registration-modal";
import { RescheduleAppointmentDialog } from "../appointments/reschedule-appointment-dialog";
import { CancelAppointmentDialog } from "../appointments/cancel-appointment-dialog";
import { useDashboard } from "./dashboard-context";

interface ScheduledAppointment {
  id: string;
  appointmentNumber: string;
  appointmentDate: Date;
  appointmentTime: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
    gender?: string | null;
    mrn: string;
  };
  totalAmount?: number;
  status: string;
  createdAt: Date;
}

export function ScheduledAppointmentsWidget() {
  const [appointments, setAppointments] = useState<ScheduledAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<ScheduledAppointment | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Parse tests from appointment chiefComplaint field
  const parseTests = useMemo(() => {
    return (appointment: ScheduledAppointment) => {
      try {
        const parsed = JSON.parse((appointment as any).chiefComplaint || "{}");
        return parsed.tests || [];
      } catch (e) {
        console.warn("Could not parse appointment tests:", e);
        return [];
      }
    };
  }, []);

  const fetchScheduledAppointments = async () => {
    setLoading(true);
    try {
      const dateParam = format(selectedDate, "yyyy-MM-dd");
      console.log(
        "[ScheduledAppointmentsWidget] Fetching appointments for date:",
        dateParam,
      );
      console.log(
        "[ScheduledAppointmentsWidget] Selected date object:",
        selectedDate,
      );

      // Filter by bookingType=scheduled and exclude cancelled appointments
      const url = `/api/appointments?date=${dateParam}&bookingType=scheduled&status=scheduled,confirmed&limit=20`;
      console.log("[ScheduledAppointmentsWidget] API URL:", url);

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        console.log(
          "[ScheduledAppointmentsWidget] Received appointments:",
          data,
        );
        console.log(
          "[ScheduledAppointmentsWidget] Number of appointments:",
          data.length,
        );
        setAppointments(data);
      } else {
        console.error(
          "[ScheduledAppointmentsWidget] API error:",
          res.status,
          await res.text(),
        );
      }
    } catch (error) {
      console.error("Error fetching scheduled appointments:", error);
      toast.error("Failed to load scheduled appointments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduledAppointments();
  }, [selectedDate]);

  // Listen for refresh events from dashboard context
  useEffect(() => {
    const handleRefresh = () => {
      console.log(
        "[ScheduledAppointmentsWidget] Received refresh event, calling fetchScheduledAppointments",
      );
      fetchScheduledAppointments();
    };

    window.addEventListener("refreshAppointments", handleRefresh);
    console.log(
      "[ScheduledAppointmentsWidget] Registered refreshAppointments event listener",
    );
    return () => {
      console.log(
        "[ScheduledAppointmentsWidget] Removing refreshAppointments event listener",
      );
      window.removeEventListener("refreshAppointments", handleRefresh);
    };
  }, [selectedDate]); // Re-subscribe when date changes

  const handleReschedule = (appointment: ScheduledAppointment) => {
    setSelectedAppointment(appointment);
    setRescheduleDialogOpen(true);
  };

  const handleCancel = (appointment: ScheduledAppointment) => {
    setSelectedAppointment(appointment);
    setCancelDialogOpen(true);
  };

  const handleSuccess = () => {
    console.log(
      "[ScheduledAppointmentsWidget] handleSuccess called - refreshing appointments",
    );
    setRescheduleDialogOpen(false);
    setCancelDialogOpen(false);
    fetchScheduledAppointments();
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Scheduled Appointments
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  console.log(
                    "[ScheduledAppointmentsWidget] Manual refresh button clicked",
                  );
                  fetchScheduledAppointments();
                }}
                title="Refresh"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? (
                      format(selectedDate, "PPP")
                    ) : (
                      <span>Pick a date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Badge variant="secondary">{appointments.length}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No scheduled appointments for {format(selectedDate, "PPP")}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Time</TableHead>
                    <TableHead>Patient Name</TableHead>
                    <TableHead>MRN</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-[140px] text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((appointment) => (
                    <TableRow key={appointment.id}>
                      <TableCell className="font-medium">
                        {appointment.appointmentTime}
                      </TableCell>
                      <TableCell>
                        {appointment.patient.firstName}{" "}
                        {appointment.patient.lastName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {appointment.patient.mrn}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {appointment.patient.phone}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ₹{appointment.totalAmount?.toLocaleString() || "0"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <RegistrationModal
                            initialData={{
                              patient: appointment.patient,
                              tests: parseTests(appointment),
                              appointmentId: appointment.id,
                              skipPatientStep: true,
                            }}
                            onSuccess={handleSuccess}
                          >
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              title="Check In"
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                          </RegistrationModal>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleReschedule(appointment)}
                            className="h-8 w-8 p-0"
                            title="Reschedule"
                          >
                            <RotateCcw className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCancel(appointment)}
                            className="h-8 w-8 p-0"
                            title="Cancel"
                          >
                            <XCircle className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedAppointment && (
        <>
          <RescheduleAppointmentDialog
            open={rescheduleDialogOpen}
            onOpenChange={setRescheduleDialogOpen}
            appointment={selectedAppointment}
            onSuccess={handleSuccess}
          />
          <CancelAppointmentDialog
            open={cancelDialogOpen}
            onOpenChange={setCancelDialogOpen}
            appointment={selectedAppointment}
            onSuccess={handleSuccess}
          />
        </>
      )}
    </>
  );
}
