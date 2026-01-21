"use client";

import { useState, useEffect } from "react";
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
} from "@healthai/ui";
import { Loader2, User, MapPin, Clock } from "lucide-react";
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
  };
  labOrder?: {
    items: Array<{
      test: {
        name: string;
      };
    }>;
  };
}

interface Phlebotomist {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role?: string; // Optional role field for display
}

interface AssignPhlebotomistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointments: Appointment[];
  phlebotomists: Phlebotomist[];
  onAssignmentComplete: () => void;
}

export function AssignPhlebotomistModal({
  open,
  onOpenChange,
  appointments,
  phlebotomists,
  onAssignmentComplete,
}: AssignPhlebotomistModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedPhlebotomist, setSelectedPhlebotomist] = useState<string>("");

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setSelectedPhlebotomist("");
    }
  }, [open]);

  const handleAssign = async () => {
    // Validation
    if (!selectedPhlebotomist) {
      toast.error("Please select a staff member");
      return;
    }

    if (appointments.length === 0) {
      toast.error("No appointments selected");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/home-collection/assign-phlebotomist", {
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
        throw new Error(error.error || "Failed to assign phlebotomist");
      }

      const result = await response.json();

      toast.success(
        `Successfully assigned ${result.updatedCount} appointment${result.updatedCount !== 1 ? "s" : ""} to staff member`,
      );

      // Close modal and refresh parent
      onOpenChange(false);
      onAssignmentComplete();
    } catch (error: any) {
      console.error("Error assigning staff member:", error);
      toast.error(error.message || "Failed to assign staff member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign Staff Member</DialogTitle>
          <DialogDescription>
            Assign a staff member to {appointments.length} selected appointment
            {appointments.length !== 1 ? "s" : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Phlebotomist Selection */}
          <div className="space-y-2">
            <Label htmlFor="phlebotomist">Select Staff Member *</Label>
            <Select
              value={selectedPhlebotomist}
              onValueChange={setSelectedPhlebotomist}
            >
              <SelectTrigger id="phlebotomist">
                <SelectValue placeholder="Choose a staff member" />
              </SelectTrigger>
              <SelectContent>
                {phlebotomists.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">
                    No active users available
                  </div>
                ) : (
                  phlebotomists.map((phlebotomist) => (
                    <SelectItem key={phlebotomist.id} value={phlebotomist.id}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>
                          {phlebotomist.firstName} {phlebotomist.lastName}
                        </span>
                        {phlebotomist.role && (
                          <span className="text-muted-foreground text-xs">
                            ({phlebotomist.role})
                          </span>
                        )}
                        <span className="text-muted-foreground text-xs">
                          • {phlebotomist.phone}
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Any active staff member can be assigned to collect samples
            </p>
          </div>

          {/* Selected Appointments List */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium">
              Selected Appointments ({appointments.length})
            </h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {appointments.map((appointment, index) => (
                <Card key={appointment.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-medium flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 space-y-2">
                        {/* Patient Info */}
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

                        {/* Address */}
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3 w-3 text-muted-foreground mt-0.5 flex-shrink-0" />
                          <div className="text-xs text-muted-foreground">
                            <p>{appointment.collectionAddress}</p>
                            {appointment.collectionLandmark && (
                              <p className="text-xs">
                                Landmark: {appointment.collectionLandmark}
                              </p>
                            )}
                            <p className="font-mono">
                              Pincode: {appointment.collectionPincode}
                            </p>
                          </div>
                        </div>

                        {/* Date & Time */}
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {format(
                              new Date(appointment.appointmentDate),
                              "MMM d, yyyy",
                            )}{" "}
                            • {appointment.homeCollectionSlot.areaName}
                          </span>
                        </div>

                        {/* Tests */}
                        {appointment.labOrder &&
                          appointment.labOrder.items.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {appointment.labOrder.items.map((item, idx) => (
                                <Badge
                                  key={idx}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {item.test.name}
                                </Badge>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Info Note */}
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>Note:</strong> This will assign the staff member to
              individual appointments without creating a route. They can visit
              them in any order. For optimized routing, use "Create Route"
              instead.
            </p>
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
            onClick={handleAssign}
            disabled={
              loading || !selectedPhlebotomist || appointments.length === 0
            }
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Assign Staff Member
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
