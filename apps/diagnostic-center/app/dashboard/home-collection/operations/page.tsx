"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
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
  MapPin,
  User,
  Search,
  UserPlus,
  Route as RouteIcon,
  Loader2,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { RouteManagementModal } from "@/components/home-collection/route-management-modal";
import { AssignPhlebotomistModal } from "@/components/home-collection/assign-phlebotomist-modal";

interface Appointment {
  id: string;
  appointmentNumber: string;
  appointmentDate: string;
  appointmentTime: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  collectionAddress: string;
  collectionPincode: string;
  collectionLandmark?: string;
  homeCollectionSlot: {
    id: string;
    areaCode: string;
    areaName: string;
    timeWindow: string;
    routeId?: string;
    phlebotomistId?: string;
    routeStatus?: string;
  };
  labOrder?: {
    id: string;
    orderNumber: string;
    barcodeNumber?: string;
    status: string;
    phlebotomistId?: string;
    routeId?: string;
    items: Array<{
      test: {
        name: string;
      };
    }>;
  };
  status: string;
}

interface ServiceableArea {
  id: string;
  pincode: string;
  areaName: string;
  isActive: boolean;
}

interface Phlebotomist {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role?: string; // Optional role field for display
}

export default function HomeCollectionOperationsPage() {
  // State for appointments
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointments, setSelectedAppointments] = useState<Set<string>>(
    new Set(),
  );

  // Filter state
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedPhlebotomist, setSelectedPhlebotomist] =
    useState<string>("all");
  const [patientSearch, setPatientSearch] = useState("");

  // Data for filters
  const [areas, setAreas] = useState<ServiceableArea[]>([]);
  const [phlebotomists, setPhlebotomists] = useState<Phlebotomist[]>([]);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Real-time updates (polling)
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Modal state
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  useEffect(() => {
    fetchAreas();
    fetchPhlebotomists();
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [
    startDate,
    endDate,
    selectedArea,
    selectedStatus,
    selectedPhlebotomist,
    patientSearch,
    page,
  ]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchAppointments(true); // Silent refresh
    }, 30000);

    return () => clearInterval(interval);
  }, [
    autoRefresh,
    startDate,
    endDate,
    selectedArea,
    selectedStatus,
    selectedPhlebotomist,
    patientSearch,
    page,
  ]);

  const fetchAreas = async () => {
    try {
      const res = await fetch("/api/serviceable-areas");
      if (res.ok) {
        const data = await res.json();
        setAreas(data.filter((a: ServiceableArea) => a.isActive));
      }
    } catch (error) {
      console.error("Error fetching areas:", error);
    }
  };

  const fetchPhlebotomists = async () => {
    try {
      const res = await fetch("/api/users?isActive=true");
      if (res.ok) {
        const data = await res.json();
        // Filter only active users (any role can collect samples)
        setPhlebotomists(data.filter((p: any) => p.isActive));
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const fetchAppointments = async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      // Validate date range
      if (new Date(startDate) > new Date(endDate)) {
        if (!silent) {
          toast.error("Start date cannot be after end date");
          setLoading(false);
        }
        return;
      }

      const params = new URLSearchParams();
      params.append("startDate", startDate);
      params.append("endDate", endDate);

      if (selectedArea && selectedArea !== "all") {
        const area = areas.find((a) => a.id === selectedArea);
        if (area) params.append("areaCode", area.pincode);
      }

      if (selectedStatus && selectedStatus !== "all") {
        params.append("status", selectedStatus);
      }

      if (selectedPhlebotomist && selectedPhlebotomist !== "all") {
        params.append("phlebotomistId", selectedPhlebotomist);
      }

      if (patientSearch.trim()) {
        params.append("patientSearch", patientSearch.trim());
      }

      params.append("page", page.toString());
      params.append("pageSize", "20");

      const res = await fetch(
        `/api/home-collection/appointments?${params.toString()}`,
      );

      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      } else {
        if (!silent) toast.error("Failed to fetch appointments");
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      if (!silent) toast.error("Failed to fetch appointments");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAppointments(new Set(appointments.map((a) => a.id)));
    } else {
      setSelectedAppointments(new Set());
    }
  };

  const handleSelectAppointment = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedAppointments);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedAppointments(newSelected);
  };

  const handleAssignPhlebotomist = () => {
    if (selectedAppointments.size === 0) {
      toast.error("Please select at least one appointment");
      return;
    }
    setAssignModalOpen(true);
  };

  const handleCreateRoute = () => {
    if (selectedAppointments.size === 0) {
      toast.error("Please select at least one appointment");
      return;
    }
    setRouteModalOpen(true);
  };

  const handleRouteCreated = () => {
    // Clear selection and refresh appointments
    setSelectedAppointments(new Set());
    fetchAppointments();
    toast.success("Route created successfully");
  };

  const handleAssignmentComplete = () => {
    // Clear selection and refresh appointments
    setSelectedAppointments(new Set());
    fetchAppointments();
  };

  // Get selected appointments for the modal
  const selectedAppointmentsList = appointments.filter((a) =>
    selectedAppointments.has(a.id),
  );

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<
      string,
      {
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: any;
      }
    > = {
      scheduled: { variant: "outline", icon: Clock },
      confirmed: { variant: "default", icon: CheckCircle },
      in_progress: { variant: "secondary", icon: AlertCircle },
      completed: { variant: "default", icon: CheckCircle },
      cancelled: { variant: "destructive", icon: XCircle },
    };

    const config = statusConfig[status] || {
      variant: "outline",
      icon: AlertCircle,
    };
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {status.replace("_", " ")}
      </Badge>
    );
  };

  const getPhlebotomistName = (appointment: Appointment) => {
    const phlebotomistId =
      appointment.homeCollectionSlot.phlebotomistId ||
      appointment.labOrder?.phlebotomistId;
    if (!phlebotomistId)
      return (
        <span className="text-muted-foreground text-sm">Not assigned</span>
      );

    const phlebotomist = phlebotomists.find((p) => p.id === phlebotomistId);
    if (!phlebotomist)
      return <span className="text-muted-foreground text-sm">Unknown</span>;

    return (
      <span className="text-sm">
        {phlebotomist.firstName} {phlebotomist.lastName}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Date Range */}
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* Area Filter */}
            <div className="space-y-2">
              <Label>Area</Label>
              <Select value={selectedArea} onValueChange={setSelectedArea}>
                <SelectTrigger>
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={area.id}>
                      {area.areaName} ({area.pincode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Phlebotomist Filter */}
            <div className="space-y-2">
              <Label>Phlebotomist</Label>
              <Select
                value={selectedPhlebotomist}
                onValueChange={setSelectedPhlebotomist}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Phlebotomists" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Phlebotomists</SelectItem>
                  {phlebotomists.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Patient Search */}
            <div className="space-y-2 md:col-span-2 lg:col-span-3">
              <Label htmlFor="search">Search Patient</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by patient name or phone..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            onClick={handleAssignPhlebotomist}
            disabled={selectedAppointments.size === 0}
            variant="outline"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Assign Staff ({selectedAppointments.size})
          </Button>
          <Button
            onClick={handleCreateRoute}
            disabled={selectedAppointments.size === 0}
            variant="outline"
          >
            <RouteIcon className="mr-2 h-4 w-4" />
            Create Route ({selectedAppointments.size})
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            {autoRefresh ? "Auto-refresh: ON" : "Auto-refresh: OFF"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => fetchAppointments()}>
            <Loader2 className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Appointments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Appointments ({total})</span>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && appointments.length === 0 ? (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Loading appointments...</p>
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No appointments found</p>
              <p className="text-sm text-muted-foreground mt-2">
                Try adjusting your filters or create a new booking
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <input
                          type="checkbox"
                          checked={
                            selectedAppointments.size === appointments.length &&
                            appointments.length > 0
                          }
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          className="rounded border-gray-300"
                        />
                      </TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Pincode</TableHead>
                      <TableHead>Time Window</TableHead>
                      <TableHead>Tests</TableHead>
                      <TableHead>Phlebotomist</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map((appointment) => (
                      <TableRow key={appointment.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedAppointments.has(appointment.id)}
                            onChange={(e) =>
                              handleSelectAppointment(
                                appointment.id,
                                e.target.checked,
                              )
                            }
                            className="rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {appointment.patient.firstName}{" "}
                              {appointment.patient.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {appointment.patient.phone}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <p className="text-sm truncate">
                              {appointment.collectionAddress}
                            </p>
                            {appointment.collectionLandmark && (
                              <p className="text-xs text-muted-foreground truncate">
                                {appointment.collectionLandmark}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">
                            {appointment.collectionPincode}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm font-medium">
                              {appointment.homeCollectionSlot.timeWindow}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(
                                new Date(appointment.appointmentDate),
                                "MMM d, yyyy",
                              )}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            {appointment.labOrder?.items?.map((item, idx) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="mr-1 mb-1 text-xs"
                              >
                                {item?.test?.name || "Unknown Test"}
                              </Badge>
                            )) || (
                              <span className="text-sm text-muted-foreground">
                                No tests
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getPhlebotomistName(appointment)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(appointment.status)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing {(page - 1) * 20 + 1} to{" "}
                    {Math.min(page * 20, total)} of {total} appointments
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Assign Phlebotomist Modal */}
      <AssignPhlebotomistModal
        open={assignModalOpen}
        onOpenChange={setAssignModalOpen}
        appointments={selectedAppointmentsList}
        phlebotomists={phlebotomists}
        onAssignmentComplete={handleAssignmentComplete}
      />

      {/* Route Management Modal */}
      <RouteManagementModal
        open={routeModalOpen}
        onOpenChange={setRouteModalOpen}
        appointments={selectedAppointmentsList}
        phlebotomists={phlebotomists}
        onRouteCreated={handleRouteCreated}
      />
    </div>
  );
}
