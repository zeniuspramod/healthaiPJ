/**
 * SampleRejectionModal Usage Example
 *
 * This file demonstrates how to use the SampleRejectionModal component
 * in the SampleCollectionModal or SampleRequirementCard (Task 3.6)
 */

"use client";

import { useState } from "react";
import { SampleRejectionModal } from "../../../apps/diagnostic-center/components/technician/sample-rejection-modal";
import { Button, Card } from "@healthai/ui";
import { XCircle } from "lucide-react";
import { toast } from "sonner";

/**
 * Example usage of SampleRejectionModal component
 */
export function SampleRejectionModalExample() {
  // Modal state
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);

  // Example sample data
  const sampleData = {
    id: "sample-1",
    barcode: "SMP-2025-001234-01",
    sampleType: "Blood",
    containerType: "EDTA",
  };

  // Event handlers
  const handleReject = async (rejectionData: any) => {
    console.log("Sample rejected:", rejectionData);

    // In real implementation:
    // 1. Call API to update SampleTracking status to "rejected"
    // 2. Record rejection reason and timestamp
    // 3. Update sample state in parent component
    // 4. Show success toast

    // Example API call:
    // await fetch(`/api/samples/${rejectionData.sampleId}/reject`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     reason: rejectionData.reason,
    //     otherReason: rejectionData.otherReason,
    //     timestamp: rejectionData.timestamp
    //   })
    // })

    toast.success("Sample rejected successfully", {
      description: `Reason: ${rejectionData.reason}`,
    });
  };

  const handleRecollect = async (sampleId: string) => {
    console.log("Recollection initiated for sample:", sampleId);

    // In real implementation:
    // 1. Generate new barcode for recollection
    // 2. Create new SampleTracking record
    // 3. Update order status
    // 4. Show success toast with new barcode

    // Example API call:
    // const response = await fetch(`/api/samples/${sampleId}/recollect`, {
    //   method: 'POST'
    // })
    // const { newBarcode } = await response.json()

    toast.success("Recollection initiated", {
      description: "New barcode generated: SMP-2025-001234-02",
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">SampleRejectionModal Example</h1>

      <Card className="p-6">
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-2">Sample Information</h2>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Barcode:</span>
                <span className="font-mono">{sampleData.barcode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Sample Type:</span>
                <span>{sampleData.sampleType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Container:</span>
                <span>{sampleData.containerType}</span>
              </div>
            </div>
          </div>

          <Button
            variant="destructive"
            onClick={() => setIsRejectionModalOpen(true)}
            className="w-full"
          >
            <XCircle className="mr-2 h-4 w-4" />
            Reject Sample
          </Button>
        </div>
      </Card>

      <SampleRejectionModal
        open={isRejectionModalOpen}
        sampleId={sampleData.id}
        barcode={sampleData.barcode}
        sampleType={sampleData.sampleType}
        containerType={sampleData.containerType}
        onClose={() => setIsRejectionModalOpen(false)}
        onReject={handleReject}
        onRecollect={handleRecollect}
      />
    </div>
  );
}

/**
 * Example: Integration with SampleRequirementCard
 *
 * This shows how to integrate the rejection modal into the SampleRequirementCard component
 */
export function SampleRequirementCardWithRejection() {
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
  const [sample, setSample] = useState({
    id: "sample-1",
    barcode: "SMP-2025-001234-01",
    sampleType: "Blood",
    containerType: "EDTA",
    collected: true,
    status: "collected" as "pending" | "collected" | "rejected",
  });

  const handleReject = async (rejectionData: any) => {
    // Update sample status
    setSample((prev) => ({
      ...prev,
      status: "rejected",
    }));

    toast.success("Sample rejected", {
      description: "Sample has been marked as rejected",
    });
  };

  const handleRecollect = async (sampleId: string) => {
    // Reset sample for recollection
    setSample((prev) => ({
      ...prev,
      barcode: "SMP-2025-001234-02", // New barcode
      collected: false,
      status: "pending",
    }));

    toast.success("Ready for recollection", {
      description: "New barcode generated for recollection",
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">
        Sample Requirement Card with Rejection
      </h1>

      <Card className="p-6">
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-2">Sample Status</h2>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Status:</span>
                <span
                  className={`font-medium ${
                    sample.status === "rejected"
                      ? "text-red-600"
                      : sample.status === "collected"
                        ? "text-green-600"
                        : "text-gray-600"
                  }`}
                >
                  {sample.status.charAt(0).toUpperCase() +
                    sample.status.slice(1)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Barcode:</span>
                <span className="font-mono">{sample.barcode}</span>
              </div>
            </div>
          </div>

          {sample.collected && sample.status !== "rejected" && (
            <Button
              variant="destructive"
              onClick={() => setIsRejectionModalOpen(true)}
              className="w-full"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject Sample
            </Button>
          )}

          {sample.status === "rejected" && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-700">
                This sample has been rejected. Please recollect with a new
                barcode.
              </p>
            </div>
          )}
        </div>
      </Card>

      <SampleRejectionModal
        open={isRejectionModalOpen}
        sampleId={sample.id}
        barcode={sample.barcode}
        sampleType={sample.sampleType}
        containerType={sample.containerType}
        onClose={() => setIsRejectionModalOpen(false)}
        onReject={handleReject}
        onRecollect={handleRecollect}
      />
    </div>
  );
}

export default SampleRejectionModalExample;
