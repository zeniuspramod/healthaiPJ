/**
 * Usage Example for LabOrderService.collectSamples Method
 *
 * This file demonstrates how to use the new collectSamples method
 * for comprehensive sample collection workflow.
 */

import { LabOrderService } from "@healthai/services";

// ============================================================================
// EXAMPLE 1: Basic Sample Collection (Minimal Fields)
// ============================================================================

async function basicSampleCollection() {
  const result = await LabOrderService.collectSamples(
    "tenant-123", // tenantId
    "order-456", // orderId
    "user-789", // userId (technician)
    [
      {
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1", "test-2"],
      },
      {
        barcode: "SMP-2025-001234-02",
        sampleType: "Blood",
        containerType: "Gel Separator",
        testIds: ["test-3", "test-4"],
      },
    ],
  );

  console.log("Order updated:", result.order.status); // "collected"
  console.log("Samples created:", result.samples.length); // 2
  console.log("Patient:", result.patientName);
  console.log("Order number:", result.orderNumber);
}

// ============================================================================
// EXAMPLE 2: STAT Sample Collection with Full Metadata
// ============================================================================

async function statSampleCollection() {
  const result = await LabOrderService.collectSamples(
    "tenant-123",
    "order-456",
    "user-789",
    [
      {
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1"],
        // Enhanced metadata
        priority: "STAT",
        fastingStatus: "fasted",
        actualVolume: "3ml",
        collectionSite: "Left Arm",
        notes: "Patient fasted for 12 hours. No complications.",
      },
    ],
  );

  // Chain of custody will contain:
  // {
  //   collected: {
  //     by: 'user-789',
  //     at: '2025-01-15T10:30:00.000Z',
  //     notes: 'Patient fasted for 12 hours. No complications.'
  //   },
  //   priority: 'STAT',
  //   fastingStatus: 'fasted',
  //   actualVolume: '3ml',
  //   collectionSite: 'Left Arm',
  //   testIds: ['test-1']
  // }
}

// ============================================================================
// EXAMPLE 3: Sample Rejection
// ============================================================================

async function rejectedSampleCollection() {
  const result = await LabOrderService.collectSamples(
    "tenant-123",
    "order-456",
    "user-789",
    [
      {
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-1"],
        rejectionReason: "Hemolyzed",
        notes:
          "Sample appeared hemolyzed upon collection. Recollection required.",
      },
    ],
  );

  console.log("Sample status:", result.samples[0].status); // "rejected"
  console.log("Rejection reason:", result.samples[0].rejectionReason); // "Hemolyzed"
}

// ============================================================================
// EXAMPLE 4: Non-Fasting Sample with Insufficient Volume
// ============================================================================

async function nonFastingSampleCollection() {
  const result = await LabOrderService.collectSamples(
    "tenant-123",
    "order-456",
    "user-789",
    [
      {
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "Fluoride",
        testIds: ["test-glucose"],
        priority: "URGENT",
        fastingStatus: "not_fasted",
        actualVolume: "2ml", // Required: 3ml
        collectionSite: "Right Arm",
        notes: "Patient did not fast. Difficult vein, could only collect 2ml.",
      },
    ],
  );

  // This sample will be flagged for lab review due to:
  // 1. Non-fasting status (test may require fasting)
  // 2. Insufficient volume (2ml vs 3ml required)
}

// ============================================================================
// EXAMPLE 5: Error Handling - Duplicate Barcode
// ============================================================================

async function duplicateBarcodeError() {
  try {
    await LabOrderService.collectSamples(
      "tenant-123",
      "order-456",
      "user-789",
      [
        {
          barcode: "SMP-2025-001234-01", // Already exists
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1"],
        },
      ],
    );
  } catch (error) {
    console.error(error.message);
    // Output: "Duplicate barcode(s) detected: SMP-2025-001234-01"
  }
}

// ============================================================================
// EXAMPLE 6: Error Handling - Order Not Found
// ============================================================================

async function orderNotFoundError() {
  try {
    await LabOrderService.collectSamples(
      "tenant-123",
      "invalid-order-id",
      "user-789",
      [
        {
          barcode: "SMP-2025-001234-01",
          sampleType: "Blood",
          containerType: "EDTA",
          testIds: ["test-1"],
        },
      ],
    );
  } catch (error) {
    console.error(error.message);
    // Output: "Order not found"
  }
}

// ============================================================================
// EXAMPLE 7: Multiple Samples with Mixed Priorities
// ============================================================================

async function mixedPrioritySampleCollection() {
  const result = await LabOrderService.collectSamples(
    "tenant-123",
    "order-456",
    "user-789",
    [
      {
        barcode: "SMP-2025-001234-01",
        sampleType: "Blood",
        containerType: "EDTA",
        testIds: ["test-cbc"],
        priority: "STAT",
        fastingStatus: "not_required",
        collectionSite: "Left Arm",
      },
      {
        barcode: "SMP-2025-001234-02",
        sampleType: "Blood",
        containerType: "Gel Separator",
        testIds: ["test-lipid", "test-lft"],
        priority: "ROUTINE",
        fastingStatus: "fasted",
        collectionSite: "Left Arm",
      },
      {
        barcode: "SMP-2025-001234-03",
        sampleType: "Urine",
        containerType: "Plain",
        testIds: ["test-urinalysis"],
        priority: "ROUTINE",
        fastingStatus: "not_required",
        notes: "Mid-stream clean catch sample",
      },
    ],
  );

  console.log("Total samples collected:", result.samples.length); // 3
  console.log("Order status:", result.order.status); // "collected"
  console.log("Collection timestamp:", result.order.sampleCollectedAt);
}

// ============================================================================
// RETURN VALUE STRUCTURE
// ============================================================================

/**
 * The collectSamples method returns an object with:
 *
 * {
 *   order: LabOrder & {
 *     patient: Patient,
 *     items: LabOrderItem[],
 *     samples: SampleTracking[],
 *     results: LabResult[]
 *   },
 *   samples: SampleTracking[],
 *   patientName: string,
 *   orderNumber: string
 * }
 */

// ============================================================================
// INTEGRATION WITH API LAYER
// ============================================================================

/**
 * Example API route handler using collectSamples:
 *
 * POST /api/lab-orders/:id/collect-samples
 *
 * async function handler(req: NextRequest, context: RouteContext) {
 *   const user = await getCurrentUser()
 *   const { id } = await context.params
 *   const body = await req.json()
 *
 *   // Validate request body
 *   const validated = CollectSamplesRequestSchema.parse(body)
 *
 *   // Call service
 *   const result = await LabOrderService.collectSamples(
 *     user.tenantId,
 *     id,
 *     user.id,
 *     validated.samples
 *   )
 *
 *   return NextResponse.json(result)
 * }
 */

// ============================================================================
// TESTING EXAMPLES
// ============================================================================

/**
 * Unit test example:
 *
 * describe('LabOrderService.collectSamples', () => {
 *   it('should create sample tracking records', async () => {
 *     const result = await LabOrderService.collectSamples(
 *       'tenant-123',
 *       'order-456',
 *       'user-789',
 *       [
 *         {
 *           barcode: 'SMP-2025-001234-01',
 *           sampleType: 'Blood',
 *           containerType: 'EDTA',
 *           testIds: ['test-1'],
 *         }
 *       ]
 *     )
 *
 *     expect(result.samples).toHaveLength(1)
 *     expect(result.samples[0].barcodeNumber).toBe('SMP-2025-001234-01')
 *     expect(result.samples[0].status).toBe('collected')
 *     expect(result.order.status).toBe('collected')
 *   })
 *
 *   it('should detect duplicate barcodes', async () => {
 *     await expect(
 *       LabOrderService.collectSamples(
 *         'tenant-123',
 *         'order-456',
 *         'user-789',
 *         [
 *           {
 *             barcode: 'SMP-2025-001234-01', // Already exists
 *             sampleType: 'Blood',
 *             containerType: 'EDTA',
 *             testIds: ['test-1'],
 *           }
 *         ]
 *       )
 *     ).rejects.toThrow('Duplicate barcode(s) detected')
 *   })
 * })
 */
