"use client";

import { useState, useEffect, useRef } from "react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Textarea,
} from "@healthai/ui";
import {
  Scan,
  CheckCircle,
  XCircle,
  Loader2,
  Camera,
  AlertCircle,
  Package,
  Search,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface PendingSample {
  id: string;
  orderNumber: string;
  barcodeNumber: string;
  patient: {
    firstName: string;
    lastName: string;
    phone: string;
  };
  appointment: {
    appointmentDate: string;
    collectionAddress: string;
  };
  items: Array<{
    test: {
      name: string;
    };
  }>;
  sampleSubmittedAt: string;
  submittedBy?: {
    firstName: string;
    lastName: string;
  };
}

interface ScannedSample extends PendingSample {
  scannedAt: string;
}

export default function SampleReceptionPage() {
  const [pendingSamples, setPendingSamples] = useState<PendingSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scannedSample, setScannedSample] = useState<ScannedSample | null>(
    null,
  );
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPendingSamples();

    // Focus barcode input on mount
    barcodeInputRef.current?.focus();
  }, []);

  const fetchPendingSamples = async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/home-collection/samples/submitted");

      if (res.ok) {
        const data = await res.json();
        setPendingSamples(data.samples);
      } else {
        toast.error("Failed to fetch pending samples");
      }
    } catch (error) {
      console.error("Error fetching samples:", error);
      toast.error("Failed to fetch pending samples");
    } finally {
      setLoading(false);
    }
  };

  const handleScanBarcode = async () => {
    if (!barcodeInput.trim()) {
      toast.error("Please enter a barcode number");
      return;
    }

    setScanning(true);

    try {
      // Validate barcode exists in pending samples
      const sample = pendingSamples.find(
        (s) => s.barcodeNumber === barcodeInput.trim(),
      );

      if (!sample) {
        toast.error("Barcode not found in pending samples");
        setBarcodeInput("");
        barcodeInputRef.current?.focus();
        return;
      }

      // Check if already received (duplicate prevention)
      const checkRes = await fetch(
        `/api/home-collection/samples/check?barcode=${barcodeInput.trim()}`,
      );

      if (checkRes.ok) {
        const checkData = await checkRes.json();

        if (checkData.alreadyReceived) {
          toast.error("This sample has already been received");
          setBarcodeInput("");
          barcodeInputRef.current?.focus();
          return;
        }
      }

      // Show sample details for confirmation
      setScannedSample({
        ...sample,
        scannedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error scanning barcode:", error);
      toast.error("Failed to validate barcode");
    } finally {
      setScanning(false);
    }
  };

  const handleReceiveSample = async () => {
    if (!scannedSample) return;

    try {
      const res = await fetch("/api/home-collection/samples/receive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcodeNumber: scannedSample.barcodeNumber,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success("Sample received successfully!");

        // Reset and refresh
        setScannedSample(null);
        setBarcodeInput("");
        fetchPendingSamples();
        barcodeInputRef.current?.focus();
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to receive sample");
      }
    } catch (error) {
      console.error("Error receiving sample:", error);
      toast.error("Failed to receive sample");
    }
  };

  const handleRejectSample = async () => {
    if (!scannedSample) return;

    if (!rejectReason.trim()) {
      toast.error("Please enter a rejection reason");
      return;
    }

    try {
      const res = await fetch("/api/home-collection/samples/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcodeNumber: scannedSample.barcodeNumber,
          reason: rejectReason,
        }),
      });

      if (res.ok) {
        toast.success("Sample rejected");

        // Reset and refresh
        setScannedSample(null);
        setBarcodeInput("");
        setRejectReason("");
        setShowRejectDialog(false);
        fetchPendingSamples();
        barcodeInputRef.current?.focus();
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to reject sample");
      }
    } catch (error) {
      console.error("Error rejecting sample:", error);
      toast.error("Failed to reject sample");
    }
  };

  const handleCameraScanning = () => {
    // In a real implementation, this would open the device camera
    toast.info("Camera barcode scanning coming soon. Please enter manually.");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleScanBarcode();
    }
  };

  const filteredSamples = pendingSamples.filter((sample) => {
    if (!searchQuery.trim()) return true;

    const query = searchQuery.toLowerCase();
    return (
      sample.barcodeNumber.toLowerCase().includes(query) ||
      sample.orderNumber.toLowerCase().includes(query) ||
      `${sample.patient.firstName} ${sample.patient.lastName}`
        .toLowerCase()
        .includes(query) ||
      sample.patient.phone.includes(query)
    );
  });

  if (loading) {
    return (
      <div className="space-y-6 p-8">
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading pending samples...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Sample Reception</h1>
        <p className="text-muted-foreground">
          Scan and receive home collection samples
        </p>
      </div>

      {/* Barcode Scanner */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scan className="h-5 w-5" />
            Scan Barcode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="barcode">Barcode Number</Label>
            <div className="flex gap-2">
              <Input
                ref={barcodeInputRef}
                id="barcode"
                placeholder="Enter or scan barcode"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyPress={handleKeyPress}
                className="h-12 text-base font-mono"
                autoFocus
              />
              <Button
                className="h-12 px-6"
                onClick={handleScanBarcode}
                disabled={!barcodeInput.trim() || scanning}
              >
                {scanning ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Scan className="mr-2 h-5 w-5" />
                    Scan
                  </>
                )}
              </Button>
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full h-12"
            onClick={handleCameraScanning}
          >
            <Camera className="mr-2 h-5 w-5" />
            Use Camera Scanner
          </Button>
        </CardContent>
      </Card>

      {/* Scanned Sample Details */}
      {scannedSample && (
        <Card className="border-2 border-primary">
          <CardHeader className="bg-primary/5">
            <CardTitle className="flex items-center gap-2 text-primary">
              <CheckCircle className="h-5 w-5" />
              Sample Scanned - Confirm Reception
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {/* Barcode */}
            <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
              <p className="text-sm text-green-800 mb-2">Barcode:</p>
              <p className="font-mono text-2xl font-bold text-green-900">
                {scannedSample.barcodeNumber}
              </p>
            </div>

            {/* Patient Details */}
            <div>
              <h3 className="font-semibold mb-2">Patient Information</h3>
              <div className="space-y-1 text-sm">
                <p>
                  <strong>Name:</strong> {scannedSample.patient.firstName}{" "}
                  {scannedSample.patient.lastName}
                </p>
                <p>
                  <strong>Phone:</strong> {scannedSample.patient.phone}
                </p>
                <p>
                  <strong>Order Number:</strong> {scannedSample.orderNumber}
                </p>
              </div>
            </div>

            {/* Tests */}
            <div>
              <h3 className="font-semibold mb-2">Tests</h3>
              <div className="flex flex-wrap gap-2">
                {scannedSample.items.map((item, idx) => (
                  <Badge key={idx} variant="outline">
                    {item.test.name}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Submission Info */}
            <div className="text-sm text-muted-foreground">
              <p>
                Submitted:{" "}
                {format(
                  new Date(scannedSample.sampleSubmittedAt),
                  "MMM d, yyyy h:mm a",
                )}
              </p>
              {scannedSample.submittedBy && (
                <p>
                  By: {scannedSample.submittedBy.firstName}{" "}
                  {scannedSample.submittedBy.lastName}
                </p>
              )}
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 h-12"
                onClick={() => {
                  setScannedSample(null);
                  setBarcodeInput("");
                  barcodeInputRef.current?.focus();
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1 h-12"
                onClick={() => setShowRejectDialog(true)}
              >
                <XCircle className="mr-2 h-5 w-5" />
                Reject
              </Button>
              <Button
                className="flex-1 h-12 bg-green-600 hover:bg-green-700"
                onClick={handleReceiveSample}
              >
                <CheckCircle className="mr-2 h-5 w-5" />
                Receive Sample
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Samples List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Pending Samples ({pendingSamples.length})</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search samples..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredSamples.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchQuery
                  ? "No samples match your search"
                  : "No pending samples"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSamples.map((sample) => (
                <div
                  key={sample.id}
                  className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      {/* Patient Name */}
                      <div>
                        <h3 className="font-semibold">
                          {sample.patient.firstName} {sample.patient.lastName}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {sample.patient.phone}
                        </p>
                      </div>

                      {/* Barcode */}
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono">
                          {sample.barcodeNumber}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Order: {sample.orderNumber}
                        </span>
                      </div>

                      {/* Tests */}
                      <div className="flex flex-wrap gap-1">
                        {sample.items.map((item, idx) => (
                          <Badge
                            key={idx}
                            variant="secondary"
                            className="text-xs"
                          >
                            {item.test.name}
                          </Badge>
                        ))}
                      </div>

                      {/* Submission Time */}
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Submitted{" "}
                        {format(
                          new Date(sample.sampleSubmittedAt),
                          "MMM d, h:mm a",
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Sample</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Rejection Reason *</Label>
              <Textarea
                id="reason"
                placeholder="Enter reason for rejection (e.g., damaged sample, incorrect labeling, etc.)"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectSample}
              disabled={!rejectReason.trim()}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject Sample
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
