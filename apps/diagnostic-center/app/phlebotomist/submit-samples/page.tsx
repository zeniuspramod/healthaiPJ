"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Checkbox,
} from "@healthai/ui";
import {
  Package,
  CheckCircle,
  Loader2,
  AlertCircle,
  FileText,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface CollectedSample {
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
  sampleCollectedAt: string;
}

interface SubmissionReceipt {
  submissionId: string;
  submittedAt: string;
  submittedBy: string;
  sampleCount: number;
  samples: Array<{
    orderNumber: string;
    barcodeNumber: string;
    patientName: string;
  }>;
}

export default function SubmitSamplesPage() {
  const [samples, setSamples] = useState<CollectedSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSamples, setSelectedSamples] = useState<Set<string>>(
    new Set(),
  );
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  useEffect(() => {
    fetchCollectedSamples();
  }, []);

  const fetchCollectedSamples = async () => {
    setLoading(true);

    try {
      // Fetch lab orders with status="collected" and not yet submitted
      const res = await fetch("/api/home-collection/samples/pending");

      if (res.ok) {
        const data = await res.json();
        setSamples(data.samples);
      } else {
        toast.error("Failed to fetch collected samples");
      }
    } catch (error) {
      console.error("Error fetching samples:", error);
      toast.error("Failed to fetch collected samples");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSamples(new Set(samples.map((s) => s.id)));
    } else {
      setSelectedSamples(new Set());
    }
  };

  const handleSelectSample = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedSamples);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedSamples(newSelected);
  };

  const handleSubmitSamples = async () => {
    if (selectedSamples.size === 0) {
      toast.error("Please select at least one sample to submit");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/home-collection/samples/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labOrderIds: Array.from(selectedSamples),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setReceipt(data.receipt);
        toast.success(
          `${selectedSamples.size} samples submitted successfully!`,
        );

        // Clear selection and refresh
        setSelectedSamples(new Set());
        fetchCollectedSamples();
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to submit samples");
      }
    } catch (error) {
      console.error("Error submitting samples:", error);
      toast.error("Failed to submit samples");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleCloseReceipt = () => {
    setReceipt(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading collected samples...</p>
        </div>
      </div>
    );
  }

  // Show receipt modal
  if (receipt) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="bg-green-50 border-b border-green-200">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-green-900">
                  Submission Successful
                </CardTitle>
                <p className="text-sm text-green-700 mt-1">
                  {receipt.sampleCount} samples submitted to lab
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {/* Receipt Details */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Submission ID:</span>
                <span className="font-mono font-semibold">
                  {receipt.submissionId}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Submitted At:</span>
                <span className="font-medium">
                  {format(new Date(receipt.submittedAt), "MMM d, yyyy h:mm a")}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Submitted By:</span>
                <span className="font-medium">{receipt.submittedBy}</span>
              </div>
            </div>

            {/* Samples List */}
            <div>
              <h3 className="font-semibold mb-3">Submitted Samples</h3>
              <div className="space-y-2">
                {receipt.samples.map((sample, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg border">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">
                          {sample.patientName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Order: {sample.orderNumber}
                        </p>
                      </div>
                      <Badge variant="outline" className="font-mono text-xs">
                        {sample.barcodeNumber}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handlePrintReceipt}
              >
                <FileText className="mr-2 h-4 w-4" />
                Print Receipt
              </Button>
              <Button className="flex-1" onClick={handleCloseReceipt}>
                Done
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No samples view
  if (samples.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Samples to Submit</h2>
            <p className="text-muted-foreground">
              All collected samples have been submitted to the lab.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main view - samples list
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header - Fixed */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-bold">Submit Samples</h1>
              <p className="text-sm text-muted-foreground">
                {samples.length} collected samples ready for submission
              </p>
            </div>
          </div>

          {/* Select All */}
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
            <Checkbox
              checked={
                selectedSamples.size === samples.length && samples.length > 0
              }
              onCheckedChange={handleSelectAll}
            />
            <span className="text-sm font-medium">
              Select All ({selectedSamples.size} of {samples.length} selected)
            </span>
          </div>
        </div>
      </div>

      {/* Samples List */}
      <div className="p-4 space-y-3">
        {samples.map((sample) => (
          <Card key={sample.id} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {/* Checkbox */}
                <Checkbox
                  checked={selectedSamples.has(sample.id)}
                  onCheckedChange={(checked) =>
                    handleSelectSample(sample.id, checked as boolean)
                  }
                  className="mt-1"
                />

                {/* Sample Details */}
                <div className="flex-1 space-y-2">
                  {/* Patient Name */}
                  <div>
                    <h3 className="font-semibold">
                      {sample.patient.firstName} {sample.patient.lastName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {sample.patient.phone}
                    </p>
                  </div>

                  {/* Barcode */}
                  <div className="p-2 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-xs text-green-800 mb-1">Barcode:</p>
                    <p className="font-mono text-sm font-semibold text-green-900">
                      {sample.barcodeNumber}
                    </p>
                  </div>

                  {/* Order Number */}
                  <p className="text-xs text-muted-foreground">
                    Order: {sample.orderNumber}
                  </p>

                  {/* Tests */}
                  <div className="flex flex-wrap gap-1">
                    {sample.items.map((item, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {item.test.name}
                      </Badge>
                    ))}
                  </div>

                  {/* Collection Info */}
                  <div className="text-xs text-muted-foreground">
                    <p>
                      Collected:{" "}
                      {format(
                        new Date(sample.sampleCollectedAt),
                        "MMM d, h:mm a",
                      )}
                    </p>
                    <p className="truncate">
                      {sample.appointment.collectionAddress}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Submit Button - Fixed at bottom */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-lg">
        <Button
          className="w-full h-14 text-base font-semibold"
          onClick={handleSubmitSamples}
          disabled={selectedSamples.size === 0 || submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="mr-2 h-5 w-5" />
              Submit {selectedSamples.size} Sample
              {selectedSamples.size !== 1 ? "s" : ""} to Lab
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
