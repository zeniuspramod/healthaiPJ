"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@healthai/ui";
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@healthai/ui";
import {
  Loader2,
  MapPin,
  Clock,
  User,
  Navigation,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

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

interface Phlebotomist {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface RouteManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointments: Appointment[];
  phlebotomists: Phlebotomist[];
  onRouteCreated: () => void;
}

interface GeographicGroup {
  areaCode: string;
  areaName: string;
  appointments: Appointment[];
}

export function RouteManagementModal({
  open,
  onOpenChange,
  appointments,
  phlebotomists,
  onRouteCreated,
}: RouteManagementModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedPhlebotomist, setSelectedPhlebotomist] = useState<string>("");

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setSelectedPhlebotomist("");
    }
  }, [open]);

  // Group appointments by area code (pincode)
  const geographicGroups = useMemo<GeographicGroup[]>(() => {
    const groupMap = new Map<string, GeographicGroup>();

    appointments.forEach((appointment) => {
      const areaCode = appointment.collectionPincode;
      const areaName = appointment.homeCollectionSlot.areaName;

      if (!groupMap.has(areaCode)) {
        groupMap.set(areaCode, {
          areaCode,
          areaName,
          appointments: [],
        });
      }

      groupMap.get(areaCode)!.appointments.push(appointment);
    });

    // Sort groups by area code
    return Array.from(groupMap.values()).sort((a, b) =>
      a.areaCode.localeCompare(b.areaCode),
    );
  }, [appointments]);

  // Calculate estimated route time
  // 30 minutes per collection + 15 minutes travel between locations
  const estimatedRouteTime = useMemo(() => {
    const minutesPerCollection = 30;
    const travelTimeMinutes = 15;
    const totalAppointments = appointments.length;

    if (totalAppointments === 0) return 0;

    const totalMinutes =
      totalAppointments * minutesPerCollection +
      (totalAppointments - 1) * travelTimeMinutes;

    return totalMinutes;
  }, [appointments]);

  // Format estimated time as hours and minutes
  const formatEstimatedTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (hours === 0) return `${mins} minutes`;
    if (mins === 0) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
    return `${hours} ${hours === 1 ? "hour" : "hours"} ${mins} minutes`;
  };

  // Generate Google Maps navigation URL
  const generateNavigationUrl = (appointment: Appointment): string => {
    const addressParts = [appointment.collectionAddress];
    if (appointment.collectionLandmark) {
      addressParts.push(appointment.collectionLandmark);
    }
    if (appointment.collectionPincode) {
      addressParts.push(appointment.collectionPincode);
    }
    const fullAddress = addressParts.join(", ");
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`;
  };

  // Route optimization suggestion
  const routeOptimizationSuggestion = useMemo(() => {
    if (geographicGroups.length === 1) {
      return {
        type: "optimal",
        message:
          "All appointments are in the same area. Route is already optimized.",
      };
    } else if (geographicGroups.length <= 3) {
      return {
        type: "good",
        message: `Appointments span ${geographicGroups.length} areas. Consider grouping by time window for efficiency.`,
      };
    } else {
      return {
        type: "warning",
        message: `Appointments span ${geographicGroups.length} areas. Consider creating separate routes for better efficiency.`,
      };
    }
  }, [geographicGroups]);

  const handleCreateRoute = async () => {
    // Validation
    if (!selectedPhlebotomist) {
      toast.error("Please select a phlebotomist");
      return;
    }

    if (appointments.length === 0) {
      toast.error("No appointments selected");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/home-collection/routes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentIds: appointments.map((a) => a.id),
          phlebotomistId: selectedPhlebotomist,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create route");
      }

      const result = await response.json();

      toast.success(
        `Route created successfully with ${result.appointments.length} appointments`,
      );

      // Close modal and refresh parent
      onOpenChange(false);
      onRouteCreated();
    } catch (error: any) {
      console.error("Error creating route:", error);
      toast.error(error.message || "Failed to create route");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Route</DialogTitle>
          <DialogDescription>
            Assign a phlebotomist and create a route for {appointments.length}{" "}
            selected appointment{appointments.length !== 1 ? "s" : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Phlebotomist Selection */}
          <div className="space-y-2">
            <Label htmlFor="phlebotomist">Select Phlebotomist *</Label>
            <Select
              value={selectedPhlebotomist}
              onValueChange={setSelectedPhlebotomist}
            >
              <SelectTrigger id="phlebotomist">
                <SelectValue placeholder="Choose a phlebotomist" />
              </SelectTrigger>
              <SelectContent>
                {phlebotomists.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">
                    No active phlebotomists available
                  </div>
                ) : (
                  phlebotomists.map((phlebotomist) => (
                    <SelectItem key={phlebotomist.id} value={phlebotomist.id}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>
                          {phlebotomist.firstName} {phlebotomist.lastName}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          ({phlebotomist.phone})
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Route Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Route Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Total Appointments:
                </span>
                <Badge variant="secondary">{appointments.length}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Geographic Areas:
                </span>
                <Badge variant="secondary">{geographicGroups.length}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Estimated Time:
                </span>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    {formatEstimatedTime(estimatedRouteTime)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Route Optimization Suggestion */}
          <div
            className={`flex items-start gap-2 p-3 rounded-lg border ${
              routeOptimizationSuggestion.type === "optimal"
                ? "bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800"
                : routeOptimizationSuggestion.type === "good"
                  ? "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800"
                  : "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800"
            }`}
          >
            <AlertCircle
              className={`h-5 w-5 mt-0.5 ${
                routeOptimizationSuggestion.type === "optimal"
                  ? "text-green-600 dark:text-green-400"
                  : routeOptimizationSuggestion.type === "good"
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-yellow-600 dark:text-yellow-400"
              }`}
            />
            <div>
              <p className="text-sm font-medium">Route Optimization</p>
              <p className="text-sm text-muted-foreground mt-1">
                {routeOptimizationSuggestion.message}
              </p>
            </div>
          </div>

          {/* Geographic Grouping */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Appointments by Area</h3>
            <div className="space-y-3">
              {geographicGroups.map((group) => (
                <Card key={group.areaCode}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{group.areaName}</span>
                        <Badge variant="outline" className="font-mono text-xs">
                          {group.areaCode}
                        </Badge>
                      </div>
                      <Badge variant="secondary">
                        {group.appointments.length} appointment
                        {group.appointments.length !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {group.appointments.map((appointment, index) => (
                      <div
                        key={appointment.id}
                        className="flex items-start gap-3 p-3 rounded-lg border bg-muted/50"
                      >
                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                          {index + 1}
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm">
                              {appointment.patient.firstName}{" "}
                              {appointment.patient.lastName}
                            </p>
                            <Badge variant="outline" className="text-xs">
                              {appointment.homeCollectionSlot.timeWindow}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {appointment.patient.phone}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {appointment.collectionAddress}
                            {appointment.collectionLandmark &&
                              ` • ${appointment.collectionLandmark}`}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <a
                              href={generateNavigationUrl(appointment)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <Navigation className="h-3 w-3" />
                              Open in Google Maps
                            </a>
                          </div>
                          {appointment.labOrder &&
                            appointment.labOrder.items.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {appointment.labOrder.items.map((item, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {item.test.name}
                                  </Badge>
                                ))}
                              </div>
                            )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleCreateRoute}
            disabled={
              loading || !selectedPhlebotomist || appointments.length === 0
            }
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Route
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
