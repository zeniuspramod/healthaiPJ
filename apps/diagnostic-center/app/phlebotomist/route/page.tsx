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
  Badge,
  Separator,
} from "@healthai/ui";
import {
  MapPin,
  Phone,
  Clock,
  Navigation,
  CheckCircle,
  XCircle,
  Loader2,
  Camera,
  AlertCircle,
  PlayCircle,
  Package,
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
    routeStatus?: string;
  };
  labOrder?: {
    id: string;
    orderNumber: string;
    barcodeNumber?: string;
    status: string;
    items: Array<{
      test: {
        name: string;
      };
    }>;
  };
  status: string;
}

interface OfflineQueueItem {
  id: string;
  appointmentId: string;
  status: string;
  barcodeNumber?: string;
  timestamp: number;
}

export default function PhlebotomistRoutePage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [routeStatus, setRouteStatus] = useState<string>("pending");
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Barcode input state
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [showBarcodeInput, setShowBarcodeInput] = useState(false);

  useEffect(() => {
    fetchTodaysAppointments();
    loadOfflineQueue();

    // Set up online/offline listeners
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    // Auto-sync when coming online
    if (isOnline && offlineQueue.length > 0) {
      syncOfflineQueue();
    }
  }, [isOnline]);

  const handleOnline = () => {
    setIsOnline(true);
    toast.success("Back online - syncing updates...");
  };

  const handleOffline = () => {
    setIsOnline(false);
    toast.warning("You're offline - updates will be queued");
  };

  const loadOfflineQueue = () => {
    try {
      const stored = localStorage.getItem("phlebotomist_offline_queue");
      if (stored) {
        setOfflineQueue(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Error loading offline queue:", error);
    }
  };

  const saveOfflineQueue = (queue: OfflineQueueItem[]) => {
    try {
      localStorage.setItem("phlebotomist_offline_queue", JSON.stringify(queue));
      setOfflineQueue(queue);
    } catch (error) {
      console.error("Error saving offline queue:", error);
    }
  };

  const addToOfflineQueue = (
    appointmentId: string,
    status: string,
    barcodeNumber?: string,
  ) => {
    const item: OfflineQueueItem = {
      id: crypto.randomUUID(),
      appointmentId,
      status,
      barcodeNumber,
      timestamp: Date.now(),
    };
    const newQueue = [...offlineQueue, item];
    saveOfflineQueue(newQueue);
  };

  const syncOfflineQueue = async () => {
    if (offlineQueue.length === 0 || syncing) return;

    setSyncing(true);
    const itemsToSync = [...offlineQueue];
    const failedItems: OfflineQueueItem[] = [];

    for (const item of itemsToSync) {
      try {
        await updateStatusOnServer(
          item.appointmentId,
          item.status,
          item.barcodeNumber,
        );
      } catch (error) {
        console.error("Failed to sync item:", item.id, error);
        failedItems.push(item);
      }
    }

    // Keep only failed items in queue
    saveOfflineQueue(failedItems);

    if (failedItems.length === 0) {
      toast.success("All updates synced successfully");
    } else {
      toast.warning(`${failedItems.length} updates failed to sync`);
    }

    setSyncing(false);

    // Refresh appointments after sync
    fetchTodaysAppointments();
  };

  const fetchTodaysAppointments = async () => {
    setLoading(true);

    try {
      const today = format(new Date(), "yyyy-MM-dd");
      const res = await fetch(
        `/api/home-collection/appointments?date=${today}&phlebotomistId=current`,
      );

      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments);

        // Determine route status from appointments
        if (data.appointments.length > 0) {
          const firstSlot = data.appointments[0].homeCollectionSlot;
          setRouteStatus(firstSlot?.routeStatus || "pending");
        }
      } else {
        toast.error("Failed to fetch appointments");
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Failed to fetch appointments");
    } finally {
      setLoading(false);
    }
  };

  const updateStatusOnServer = async (
    appointmentId: string,
    status: string,
    barcodeNumber?: string,
  ) => {
    const res = await fetch("/api/home-collection/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointmentId,
        status,
        barcodeNumber,
      }),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || "Failed to update status");
    }

    return res.json();
  };

  const handleStartRoute = async () => {
    try {
      if (!isOnline) {
        toast.error("Cannot start route while offline");
        return;
      }

      // Update route status to in_progress
      // This would typically be a separate API call to update the route
      setRouteStatus("in_progress");
      toast.success("Route started!");

      // Refresh to get updated data
      fetchTodaysAppointments();
    } catch (error) {
      console.error("Error starting route:", error);
      toast.error("Failed to start route");
    }
  };

  const handleStatusUpdate = async (
    appointmentId: string,
    newStatus: string,
  ) => {
    try {
      if (newStatus === "collected") {
        // Show barcode input
        setSelectedAppointmentId(appointmentId);
        setShowBarcodeInput(true);
        return;
      }

      if (isOnline) {
        await updateStatusOnServer(appointmentId, newStatus);
        toast.success(`Status updated to ${newStatus}`);
        fetchTodaysAppointments();
      } else {
        // Add to offline queue
        addToOfflineQueue(appointmentId, newStatus);
        toast.info("Update queued - will sync when online");

        // Update local state optimistically
        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === appointmentId ? { ...apt, status: newStatus } : apt,
          ),
        );
      }
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error(error.message || "Failed to update status");
    }
  };

  const handleBarcodeSubmit = async () => {
    if (!barcodeInput.trim()) {
      toast.error("Please enter a barcode number");
      return;
    }

    if (!selectedAppointmentId) return;

    try {
      if (isOnline) {
        await updateStatusOnServer(
          selectedAppointmentId,
          "collected",
          barcodeInput,
        );
        toast.success("Sample collected successfully!");
        fetchTodaysAppointments();
      } else {
        // Add to offline queue
        addToOfflineQueue(selectedAppointmentId, "collected", barcodeInput);
        toast.info("Collection queued - will sync when online");

        // Update local state optimistically
        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === selectedAppointmentId
              ? {
                  ...apt,
                  status: "collected",
                  labOrder: apt.labOrder
                    ? { ...apt.labOrder, barcodeNumber: barcodeInput }
                    : undefined,
                }
              : apt,
          ),
        );
      }

      // Reset barcode input
      setBarcodeInput("");
      setShowBarcodeInput(false);
      setSelectedAppointmentId(null);
    } catch (error: any) {
      console.error("Error submitting barcode:", error);
      toast.error(error.message || "Failed to mark as collected");
    }
  };

  const handleScanBarcode = () => {
    // In a real implementation, this would open the device camera
    // For now, we'll just show a message
    toast.info("Camera barcode scanning coming soon. Please enter manually.");
  };

  const openNavigation = (address: string, pincode: string) => {
    const destination = encodeURIComponent(`${address}, ${pincode}, India`);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    window.open(url, "_blank");
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<
      string,
      {
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: any;
        label: string;
      }
    > = {
      scheduled: { variant: "outline", icon: Clock, label: "Scheduled" },
      en_route: { variant: "secondary", icon: Navigation, label: "On the Way" },
      collected: { variant: "default", icon: CheckCircle, label: "Collected" },
      cancelled: { variant: "destructive", icon: XCircle, label: "Cancelled" },
    };

    const config = statusConfig[status] || {
      variant: "outline",
      icon: AlertCircle,
      label: status,
    };
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getRouteStatusBadge = () => {
    const statusConfig: Record<
      string,
      {
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: any;
        label: string;
      }
    > = {
      pending: { variant: "outline", icon: Clock, label: "Pending" },
      planned: { variant: "secondary", icon: AlertCircle, label: "Planned" },
      in_progress: {
        variant: "default",
        icon: PlayCircle,
        label: "In Progress",
      },
      completed: { variant: "default", icon: CheckCircle, label: "Completed" },
    };

    const config = statusConfig[routeStatus] || {
      variant: "outline",
      icon: AlertCircle,
      label: routeStatus,
    };
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-4 w-4" />
        {config.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading your route...</p>
        </div>
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Collections Today</h2>
            <p className="text-muted-foreground">
              You don't have any home collection appointments scheduled for
              today.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header - Fixed */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-bold">Today's Route</h1>
              <p className="text-sm text-muted-foreground">
                {format(new Date(), "EEEE, MMM d, yyyy")}
              </p>
            </div>
            {getRouteStatusBadge()}
          </div>

          {/* Connection Status */}
          {!isOnline && (
            <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md text-sm">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <span className="text-yellow-800">
                Offline - Updates will sync when connected
              </span>
            </div>
          )}

          {/* Sync Status */}
          {offlineQueue.length > 0 && (
            <div className="flex items-center justify-between p-2 bg-blue-50 border border-blue-200 rounded-md text-sm mt-2">
              <span className="text-blue-800">
                {offlineQueue.length} updates pending sync
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={syncOfflineQueue}
                disabled={!isOnline || syncing}
              >
                {syncing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  "Sync Now"
                )}
              </Button>
            </div>
          )}

          {/* Start Route Button */}
          {routeStatus === "pending" || routeStatus === "planned" ? (
            <Button
              className="w-full mt-3 h-12 text-base font-semibold"
              onClick={handleStartRoute}
              disabled={!isOnline}
            >
              <PlayCircle className="mr-2 h-5 w-5" />
              Start Route
            </Button>
          ) : null}
        </div>
      </div>

      {/* Appointments List */}
      <div className="p-4 space-y-4">
        {appointments.map((appointment, index) => (
          <Card key={appointment.id} className="overflow-hidden">
            <CardHeader className="pb-3 bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg font-bold text-primary">
                      #{index + 1}
                    </span>
                    {getStatusBadge(appointment.status)}
                  </div>
                  <CardTitle className="text-lg">
                    {appointment.patient.firstName}{" "}
                    {appointment.patient.lastName}
                  </CardTitle>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {/* Time Window */}
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="font-medium">
                  {appointment.homeCollectionSlot.timeWindow}
                </span>
              </div>

              {/* Phone */}
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <a
                  href={`tel:${appointment.patient.phone}`}
                  className="text-sm text-primary hover:underline font-medium"
                >
                  {appointment.patient.phone}
                </a>
              </div>

              {/* Address */}
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="flex-1 text-sm">
                  <p className="leading-relaxed">
                    {appointment.collectionAddress}
                  </p>
                  {appointment.collectionLandmark && (
                    <p className="text-muted-foreground mt-1">
                      Landmark: {appointment.collectionLandmark}
                    </p>
                  )}
                  <p className="font-mono text-xs mt-1">
                    Pincode: {appointment.collectionPincode}
                  </p>
                </div>
              </div>

              {/* Tests */}
              {appointment.labOrder &&
                appointment.labOrder.items.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Tests:</p>
                    <div className="flex flex-wrap gap-1">
                      {appointment.labOrder.items.map((item, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {item.test.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

              {/* Barcode (if collected) */}
              {appointment.labOrder?.barcodeNumber && (
                <div className="p-2 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-xs text-green-800 mb-1">Barcode:</p>
                  <p className="font-mono text-sm font-semibold text-green-900">
                    {appointment.labOrder.barcodeNumber}
                  </p>
                </div>
              )}

              <Separator />

              {/* Action Buttons */}
              <div className="space-y-2">
                {/* Navigation Button - Always visible */}
                <Button
                  className="w-full h-12 text-base font-semibold"
                  variant="outline"
                  onClick={() =>
                    openNavigation(
                      appointment.collectionAddress,
                      appointment.collectionPincode,
                    )
                  }
                >
                  <Navigation className="mr-2 h-5 w-5" />
                  Navigate
                </Button>

                {/* Status Update Buttons */}
                {appointment.status === "scheduled" &&
                  routeStatus === "in_progress" && (
                    <Button
                      className="w-full h-12 text-base font-semibold"
                      onClick={() =>
                        handleStatusUpdate(appointment.id, "en_route")
                      }
                    >
                      <Navigation className="mr-2 h-5 w-5" />
                      Mark En Route
                    </Button>
                  )}

                {appointment.status === "en_route" && (
                  <Button
                    className="w-full h-12 text-base font-semibold bg-green-600 hover:bg-green-700"
                    onClick={() =>
                      handleStatusUpdate(appointment.id, "collected")
                    }
                  >
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Mark Collected
                  </Button>
                )}

                {/* Cancel Button - Only for non-collected appointments */}
                {appointment.status !== "collected" &&
                  appointment.status !== "cancelled" && (
                    <Button
                      className="w-full h-12 text-base font-semibold"
                      variant="destructive"
                      onClick={() =>
                        handleStatusUpdate(appointment.id, "cancelled")
                      }
                    >
                      <XCircle className="mr-2 h-5 w-5" />
                      Cancel Collection
                    </Button>
                  )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Barcode Input Modal */}
      {showBarcodeInput && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Enter Sample Barcode</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="barcode">Barcode Number</Label>
                <Input
                  id="barcode"
                  placeholder="Enter or scan barcode"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="h-12 text-base"
                  autoFocus
                />
              </div>

              <Button
                className="w-full h-12 text-base"
                variant="outline"
                onClick={handleScanBarcode}
              >
                <Camera className="mr-2 h-5 w-5" />
                Scan with Camera
              </Button>

              <div className="flex gap-2">
                <Button
                  className="flex-1 h-12 text-base"
                  variant="outline"
                  onClick={() => {
                    setShowBarcodeInput(false);
                    setBarcodeInput("");
                    setSelectedAppointmentId(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 h-12 text-base bg-green-600 hover:bg-green-700"
                  onClick={handleBarcodeSubmit}
                  disabled={!barcodeInput.trim()}
                >
                  <CheckCircle className="mr-2 h-5 w-5" />
                  Confirm
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
