/**
 * SampleRequirementCard Usage Example
 *
 * This file demonstrates how to use the SampleRequirementCard component
 * in the SampleCollectionModal (Task 3.6)
 */

"use client";

import { useState } from "react";
import { SampleRequirementCard } from "../../../apps/diagnostic-center/components/technician/sample-requirement-card";

/**
 * Example usage of SampleRequirementCard component
 */
export function SampleRequirementCardExample() {
  // Example sample data
  const [sample, setSample] = useState({
    id: "sample-1",
    sampleType: "Blood",
    container: "EDTA",
    containerColor: "purple",
    volume: "3ml",
    tests: [
      { id: "test-1", name: "CBC" },
      { id: "test-2", name: "ESR" },
      { id: "test-3", name: "HbA1c" },
    ],
    barcode: "SMP-2025-001234-01",
    barcodeGenerated: true,
    collected: false,
    scannedBarcode: null as string | null,
  });

  // Example patient data
  const patientName = "John Doe";
  const patientMRN = "MRN-12345";
  const orderNumber = "ORD-2025-001234";

  // Event handlers
  const handlePrintLabel = (sampleId: string) => {
    console.log("Print label for sample:", sampleId);
    // In real implementation:
    // 1. Generate barcode if not already generated
    // 2. Open print dialog with BarcodeLabelPrinter component
    // 3. Print label to label printer
  };

  const handleBarcodeEnter = (sampleId: string, barcode: string) => {
    console.log("Barcode entered for sample:", sampleId, barcode);
    // In real implementation:
    // 1. Validate barcode format
    // 2. Check if barcode matches expected barcode
    // 3. Update sample state with scanned barcode
    setSample((prev) => ({
      ...prev,
      scannedBarcode: barcode,
    }));
  };

  const handleMarkCollected = (sampleId: string, collected: boolean) => {
    console.log("Mark sample as collected:", sampleId, collected);
    // In real implementation:
    // 1. Validate barcode is scanned
    // 2. Update sample state
    // 3. Record collection timestamp
    // 4. Enable optional fields (actual volume, collection site)
    setSample((prev) => ({
      ...prev,
      collected,
    }));
  };

  const handleActualVolumeChange = (sampleId: string, volume: string) => {
    console.log("Actual volume changed:", sampleId, volume);
    // In real implementation:
    // 1. Validate volume format
    // 2. Check if volume is less than required
    // 3. Show warning if insufficient
    // 4. Store actual volume for lab review
  };

  const handleCollectionSiteChange = (sampleId: string, site: string) => {
    console.log("Collection site changed:", sampleId, site);
    // In real implementation:
    // 1. Store collection site
    // 2. Update patient history
    // 3. Use for future collection planning
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">SampleRequirementCard Example</h1>

      <SampleRequirementCard
        sample={sample}
        patientName={patientName}
        patientMRN={patientMRN}
        orderNumber={orderNumber}
        onPrintLabel={handlePrintLabel}
        onBarcodeEnter={handleBarcodeEnter}
        onMarkCollected={handleMarkCollected}
        onActualVolumeChange={handleActualVolumeChange}
        onCollectionSiteChange={handleCollectionSiteChange}
      />

      <div className="mt-8 p-4 bg-gray-100 rounded-md">
        <h2 className="text-lg font-semibold mb-2">Sample State:</h2>
        <pre className="text-sm overflow-auto">
          {JSON.stringify(sample, null, 2)}
        </pre>
      </div>
    </div>
  );
}

/**
 * Example: Multiple samples in SampleCollectionModal
 */
export function MultipleSamplesExample() {
  const samples = [
    {
      id: "sample-1",
      sampleType: "Blood",
      container: "EDTA",
      containerColor: "purple",
      volume: "3ml",
      tests: [
        { id: "test-1", name: "CBC" },
        { id: "test-2", name: "ESR" },
      ],
      barcode: "SMP-2025-001234-01",
      barcodeGenerated: true,
      collected: false,
      scannedBarcode: null,
    },
    {
      id: "sample-2",
      sampleType: "Blood",
      container: "Gel Separator",
      containerColor: "yellow",
      volume: "5ml",
      tests: [
        { id: "test-3", name: "Lipid Profile" },
        { id: "test-4", name: "Liver Function" },
        { id: "test-5", name: "Kidney Function" },
      ],
      barcode: "SMP-2025-001234-02",
      barcodeGenerated: true,
      collected: false,
      scannedBarcode: null,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold mb-4">Multiple Samples Example</h1>

      <div className="space-y-4">
        {samples.map((sample) => (
          <SampleRequirementCard
            key={sample.id}
            sample={sample}
            patientName="John Doe"
            patientMRN="MRN-12345"
            orderNumber="ORD-2025-001234"
            onPrintLabel={(id) => console.log("Print:", id)}
            onBarcodeEnter={(id, barcode) =>
              console.log("Barcode:", id, barcode)
            }
            onMarkCollected={(id, collected) =>
              console.log("Collected:", id, collected)
            }
          />
        ))}
      </div>
    </div>
  );
}

export default SampleRequirementCardExample;
