# Design Document: Smart Sample Collection

## Overview

The Smart Sample Collection feature enhances the existing Lab Orders workflow by adding intelligent sample consolidation, comprehensive sample details display, multiple barcode generation and printing, and visual tube guidance. The design leverages existing database schema (LabTest model with sampleType, sampleVolume, container fields) and extends the current SampleCollectionModal component to provide actionable collection guidance.

**Core Problem Solved:**
When a lab order contains multiple tests (e.g., CBC, ESR, Blood Sugar, Lipid Profile, Liver Function), the system currently shows only test names and generates one barcode. Lab technicians must manually determine:

- How many physical tubes to collect
- Which tests go in which tube
- What tube types to use
- What volumes to draw

This design automates sample consolidation using test catalog data and provides visual guidance for efficient sample collection.

**Design Principles:**

1. **Data-Driven**: All sample requirements derived from LabTest catalog (no hardcoded rules)
2. **Leverage Existing**: Use existing LabOrderService, SampleTracking model, and UI components
3. **Minimal Changes**: Extend existing modal rather than creating new pages
4. **Print-Friendly**: Support standard 2" x 1" medical label printing

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                        │
├─────────────────────────────────────────────────────────────┤
│  TechnicianWorkQueue                                        │
│    └─ SampleCollectionModal (Enhanced)                     │
│         ├─ SampleRequirementCard (New)                     │
│         ├─ BarcodeLabelPrinter (New)                       │
│         └─ TubeColorIndicator (New)                        │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  API Layer (Next.js)                        │
├─────────────────────────────────────────────────────────────┤
│  /api/lab-orders/:id/sample-requirements (New)             │
│  /api/lab-orders/:id/collect-samples (Enhanced)            │
└─────────────────────────────────────────────────────────────┘
                            │
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              Service Layer (@healthai/services)             │
├─────────────────────────────────────────────────────────────┤
│  LabOrderService                                            │
│    ├─ getLabOrderById() (Existing - includes test details) │
│    └─ collectSamples() (New)                               │
│                                                             │
│  SampleConsolidationService (New)                          │
│    ├─ consolidateSamples()                                 │
│    ├─ generateBarcodes()                                   │
│    └─ calculateVolumes()                                   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                Database (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────┤
│  LabTest (Existing)                                         │
│    ├─ sampleType: String                                   │
│    ├─ sampleVolume: String?                                │
│    └─ container: String?                                   │
│                                                             │
│  LabOrder (Existing)                                        │
│    └─ items → LabOrderItem → test/package                  │
│                                                             │
│  SampleTracking (Existing)                                 │
│    ├─ barcodeNumber: String                                │
│    ├─ sampleType: String                                   │
│    ├─ containerType: String?                               │
│    └─ orderId: String                                      │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

**Sample Requirements Retrieval:**

```
1. User clicks "Collect Sample" button
2. Frontend calls GET /api/lab-orders/:id/sample-requirements
3. API calls LabOrderService.getLabOrderById() (includes test details)
4. API calls SampleConsolidationService.consolidateSamples()
5. Service groups tests by (sampleType + container)
6. Service calculates max volume per group
7. Service generates unique barcodes
8. API returns consolidated samples array
9. Frontend displays samples in modal
```

**Sample Collection:**

```
1. User marks samples as collected, enters barcodes
2. Frontend calls POST /api/lab-orders/:id/collect-samples
3. API creates SampleTracking records (one per sample)
4. API updates LabOrder status to "collected"
5. API returns success
6. Frontend shows success state
```

**Label Printing:**

```
1. User clicks "Print Label" or "Print All Labels"
2. Frontend generates print-optimized HTML
3. Frontend opens browser print dialog
4. User prints to label printer
```

## Components and Interfaces

### Frontend Components

#### 1. SampleCollectionModal (Enhanced)

**Current State:**

- Shows order number, patient name
- Lists tests with prices
- Single sample type dropdown
- Single container type selection (EDTA, Serum)
- Generates one barcode

**Enhanced State:**

- Shows order number, patient name
- Displays "Required Samples" section
- Lists consolidated samples with details
- Each sample has: type, container, volume, tests, barcode input, print button
- "Print All Labels" button
- "Complete Collection" button (enabled when all samples collected)

**Props:**

```typescript
interface SampleCollectionModalProps {
  trigger: React.ReactNode;
  orderId: string;
  orderNumber: string;
  patientName: string;
  onSuccess?: () => void;
}
```

**State:**

```typescript
interface SampleCollectionState {
  open: boolean;
  loading: boolean;
  samples: ConsolidatedSample[];
  collectedSamples: Map<string, string>; // sampleId -> barcode
  step: "collection" | "success";
}

interface ConsolidatedSample {
  id: string; // Unique ID for this consolidated sample
  sampleType: string; // From LabTest.sampleType
  container: string; // From LabTest.container
  containerColor: string; // Mapped from container name
  volume: string; // Calculated max volume
  tests: Array<{
    id: string;
    name: string;
  }>;
  barcode: string; // Pre-generated barcode
  collected: boolean;
}
```

#### 2. SampleRequirementCard (New Component)

**Purpose:** Display a single consolidated sample with collection controls

**Props:**

```typescript
interface SampleRequirementCardProps {
  sample: ConsolidatedSample;
  patientName: string;
  patientMRN: string;
  orderNumber: string;
  onBarcodeEnter: (sampleId: string, barcode: string) => void;
  onPrintLabel: (sample: ConsolidatedSample) => void;
  onMarkCollected: (sampleId: string) => void;
}
```

**UI Layout:**

```
┌─────────────────────────────────────────────────┐
│ 🟣 EDTA Tube (Purple Cap)                      │
│ Blood - 3ml                                     │
│                                                 │
│ Tests using this sample:                       │
│ • CBC                                           │
│ • ESR                                           │
│ • HbA1c                                         │
│                                                 │
│ Barcode: [_________________] [Print Label]     │
│                                                 │
│ [✓ Mark as Collected]                          │
└─────────────────────────────────────────────────┘
```

#### 3. BarcodeLabelPrinter (New Component)

**Purpose:** Generate printable barcode labels

**Props:**

```typescript
interface BarcodeLabelPrinterProps {
  patientName: string;
  patientMRN: string;
  tests: string[]; // Test names
  barcode: string;
  collectionDate: Date;
  sampleType: string;
  container: string;
}
```

**Label Layout (2" x 1" / 50.8mm x 25.4mm):**

```
┌─────────────────────────────────────┐
│ Patient: John Doe                   │
│ MRN: MRN-12345                      │
│ Tests: CBC, ESR, HbA1c              │
│ ▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐▐  │ (Barcode)
│ SMP-2025-001234-01                  │
│ 15/01/2025 10:30 AM                 │
│ Blood - EDTA (Purple)               │
└─────────────────────────────────────┘
```

**CSS for Printing:**

```css
@media print {
  @page {
    size: 50.8mm 25.4mm;
    margin: 2mm;
  }

  .label {
    width: 46.8mm;
    height: 21.4mm;
    page-break-after: always;
    font-family: Arial, sans-serif;
  }

  .barcode {
    font-family: "Libre Barcode 128", monospace;
    font-size: 24px;
  }
}
```

#### 4. TubeColorIndicator (New Component)

**Purpose:** Display color-coded tube type indicator

**Props:**

```typescript
interface TubeColorIndicatorProps {
  container: string; // e.g., "EDTA", "Plain", "Gel Separator"
  size?: "sm" | "md" | "lg";
}
```

**Color Mapping:**

```typescript
const TUBE_COLORS: Record<string, string> = {
  EDTA: "#9333EA", // Purple
  Plain: "#DC2626", // Red
  "Gel Separator": "#EAB308", // Yellow
  Citrate: "#3B82F6", // Blue
  Heparin: "#10B981", // Green
  Fluoride: "#6B7280", // Gray
  ESR: "#1F2937", // Black
};
```

**UI:**

```tsx
<div className="flex items-center gap-2">
  <div
    className="w-3 h-8 rounded-sm"
    style={{ backgroundColor: TUBE_COLORS[container] || "#9CA3AF" }}
  />
  <span>{container} Tube</span>
</div>
```

### Backend Services

#### 1. SampleConsolidationService (New)

**Location:** `packages/services/src/diagnostic/sample-consolidation-service.ts`

**Purpose:** Consolidate tests into minimum number of physical samples

**Methods:**

```typescript
export class SampleConsolidationService {
  /**
   * Consolidate tests into physical samples
   *
   * @param tests - Array of LabTest objects with sampleType, container, sampleVolume
   * @returns Array of consolidated samples
   */
  static consolidateSamples(
    tests: Array<{
      id: string;
      name: string;
      sampleType: string;
      container: string | null;
      sampleVolume: string | null;
    }>,
  ): ConsolidatedSample[] {
    // Group tests by (sampleType + container)
    const groups = new Map<string, typeof tests>();

    for (const test of tests) {
      const key = `${test.sampleType}|${test.container || "Plain"}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(test);
    }

    // Create consolidated samples
    const samples: ConsolidatedSample[] = [];
    let sampleIndex = 1;

    for (const [key, groupTests] of groups) {
      const [sampleType, container] = key.split("|");

      // Calculate max volume
      const volumes = groupTests
        .map((t) => this.parseVolume(t.sampleVolume))
        .filter((v) => v > 0);
      const maxVolume =
        volumes.length > 0
          ? Math.max(...volumes)
          : this.getDefaultVolume(sampleType);
      const volumeWithBuffer = Math.ceil(maxVolume * 1.1); // 10% buffer

      samples.push({
        id: `sample-${sampleIndex++}`,
        sampleType,
        container,
        containerColor: this.getContainerColor(container),
        volume: `${volumeWithBuffer}ml`,
        tests: groupTests.map((t) => ({ id: t.id, name: t.name })),
        barcode: "", // Will be generated later
        collected: false,
      });
    }

    // Sort: Blood samples first
    samples.sort((a, b) => {
      if (a.sampleType === "Blood" && b.sampleType !== "Blood") return -1;
      if (a.sampleType !== "Blood" && b.sampleType === "Blood") return 1;
      return 0;
    });

    return samples;
  }

  /**
   * Generate unique barcodes for samples
   *
   * @param orderId - Lab order ID
   * @param sampleCount - Number of samples
   * @returns Array of barcode strings
   */
  static async generateBarcodes(
    tenantId: string,
    orderId: string,
    sampleCount: number,
  ): Promise<string[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get last barcode number
    const lastSample = await db.sampleTracking.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });

    let baseNumber = 1;
    if (lastSample?.barcodeNumber) {
      const match = lastSample.barcodeNumber.match(/SMP-\d+-(\d+)/);
      if (match) {
        baseNumber = parseInt(match[1]) + 1;
      }
    }

    const year = new Date().getFullYear();
    const barcodes: string[] = [];

    for (let i = 0; i < sampleCount; i++) {
      const number = (baseNumber + i).toString().padStart(6, "0");
      const suffix = (i + 1).toString().padStart(2, "0");
      barcodes.push(`SMP-${year}-${number}-${suffix}`);
    }

    return barcodes;
  }

  /**
   * Parse volume string to number (ml)
   */
  private static parseVolume(volume: string | null): number {
    if (!volume) return 0;
    const match = volume.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[1]) : 0;
  }

  /**
   * Get default volume for sample type
   */
  private static getDefaultVolume(sampleType: string): number {
    return sampleType === "Blood" ? 3 : 5;
  }

  /**
   * Map container name to color
   */
  private static getContainerColor(container: string): string {
    const colorMap: Record<string, string> = {
      EDTA: "purple",
      Plain: "red",
      "Gel Separator": "yellow",
      Citrate: "blue",
      Heparin: "green",
      Fluoride: "gray",
      ESR: "black",
    };
    return colorMap[container] || "gray";
  }
}
```

#### 2. LabOrderService (Enhanced)

**New Method:**

```typescript
/**
 * Collect samples for a lab order
 *
 * @param tenantId - Tenant identifier
 * @param orderId - Lab order ID
 * @param samples - Array of collected samples with barcodes
 * @returns Updated lab order
 */
static async collectSamples(
  tenantId: string,
  orderId: string,
  samples: Array<{
    sampleId: string;
    barcode: string;
    sampleType: string;
    containerType: string;
    testIds: string[];
  }>
) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.$transaction(async (tx) => {
    // Create SampleTracking records
    for (const sample of samples) {
      await tx.sampleTracking.create({
        data: {
          tenantId,
          orderId,
          barcodeNumber: sample.barcode,
          sampleType: sample.sampleType,
          containerType: sample.containerType,
          collectedAt: new Date(),
          collectedBy: 'current-user-id', // TODO: Get from session
          status: 'collected',
        },
      });
    }

    // Update lab order status
    const order = await tx.labOrder.update({
      where: { id: orderId },
      data: {
        status: 'collected',
        sampleCollectedAt: new Date(),
      },
      include: {
        patient: true,
        items: true,
        samples: true,
      },
    });

    return order;
  });
}
```

### API Endpoints

#### 1. GET /api/lab-orders/:id/sample-requirements (New)

**Purpose:** Return consolidated sample requirements for an order

**Request:**

```
GET /api/lab-orders/order-123/sample-requirements
```

**Response:**

```json
{
  "orderId": "order-123",
  "orderNumber": "ORD-2025-001234",
  "patient": {
    "name": "John Doe",
    "mrn": "MRN-12345"
  },
  "samples": [
    {
      "id": "sample-1",
      "sampleType": "Blood",
      "container": "EDTA",
      "containerColor": "purple",
      "volume": "3ml",
      "tests": [
        { "id": "test-1", "name": "CBC" },
        { "id": "test-2", "name": "ESR" }
      ],
      "barcode": "SMP-2025-001234-01",
      "collected": false
    },
    {
      "id": "sample-2",
      "sampleType": "Blood",
      "container": "Gel Separator",
      "containerColor": "yellow",
      "volume": "5ml",
      "tests": [
        { "id": "test-3", "name": "Lipid Profile" },
        { "id": "test-4", "name": "Liver Function" }
      ],
      "barcode": "SMP-2025-001234-02",
      "collected": false
    }
  ]
}
```

**Implementation:**

```typescript
// apps/diagnostic-center/app/api/lab-orders/[id]/sample-requirements/route.ts

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Get order with test details
  const order = await LabOrderService.getLabOrderById(user.tenantId, id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Extract tests from order items
  const tests = order.items.flatMap((item) => {
    if (item.test) {
      return [
        {
          id: item.test.id,
          name: item.test.name,
          sampleType: item.test.sampleType,
          container: item.test.container,
          sampleVolume: item.test.sampleVolume,
        },
      ];
    }
    if (item.package) {
      return item.package.tests.map((pt) => ({
        id: pt.test.id,
        name: pt.test.name,
        sampleType: pt.test.sampleType,
        container: pt.test.container,
        sampleVolume: pt.test.sampleVolume,
      }));
    }
    return [];
  });

  // Consolidate samples
  const consolidatedSamples =
    SampleConsolidationService.consolidateSamples(tests);

  // Generate barcodes
  const barcodes = await SampleConsolidationService.generateBarcodes(
    user.tenantId,
    id,
    consolidatedSamples.length,
  );

  // Assign barcodes to samples
  consolidatedSamples.forEach((sample, index) => {
    sample.barcode = barcodes[index];
  });

  return NextResponse.json({
    orderId: order.id,
    orderNumber: order.orderNumber,
    patient: {
      name: `${order.patient.firstName} ${order.patient.lastName}`,
      mrn: order.patient.mrn,
    },
    samples: consolidatedSamples,
  });
}
```

#### 2. POST /api/lab-orders/:id/collect-samples (Enhanced)

**Purpose:** Mark samples as collected and create SampleTracking records

**Request:**

```json
{
  "samples": [
    {
      "sampleId": "sample-1",
      "barcode": "SMP-2025-001234-01",
      "sampleType": "Blood",
      "containerType": "EDTA",
      "testIds": ["test-1", "test-2"]
    },
    {
      "sampleId": "sample-2",
      "barcode": "SMP-2025-001234-02",
      "sampleType": "Blood",
      "containerType": "Gel Separator",
      "testIds": ["test-3", "test-4"]
    }
  ]
}
```

**Response:**

```json
{
  "success": true,
  "order": {
    "id": "order-123",
    "status": "collected",
    "sampleCollectedAt": "2025-01-15T10:30:00Z"
  },
  "samples": [
    {
      "id": "sample-tracking-1",
      "barcodeNumber": "SMP-2025-001234-01",
      "status": "collected"
    },
    {
      "id": "sample-tracking-2",
      "barcodeNumber": "SMP-2025-001234-02",
      "status": "collected"
    }
  ]
}
```

## Data Models

### Existing Models (No Changes)

**LabTest:**

```prisma
model LabTest {
  id             String  @id @default(cuid())
  tenantId       String
  code           String  @unique
  name           String
  category       String
  sampleType     String  // "Blood", "Urine", "Serum", etc.
  sampleVolume   String? // "5ml", "10ml"
  container      String? // "EDTA", "Plain", "Gel Separator"
  // ... other fields
}
```

**SampleTracking:**

```prisma
model SampleTracking {
  id            String    @id @default(cuid())
  tenantId      String
  orderId       String
  barcodeNumber String    @unique
  sampleType    String
  containerType String?
  collectedAt   DateTime?
  collectedBy   String?
  status        String    // "collected", "received", "processed"
  // ... other fields
}
```

**LabOrder:**

```prisma
model LabOrder {
  id                String    @id @default(cuid())
  tenantId          String
  orderNumber       String    @unique
  patientId         String
  status            String    // "pending", "collecting", "collected", "processing"
  sampleCollectedAt DateTime?
  // ... other fields

  patient Patient
  items   LabOrderItem[]
  samples SampleTracking[]
}
```

### TypeScript Interfaces

```typescript
// Consolidated Sample (Frontend & API)
interface ConsolidatedSample {
  id: string;
  sampleType: string;
  container: string;
  containerColor: string;
  volume: string;
  tests: Array<{
    id: string;
    name: string;
  }>;
  barcode: string;
  collected: boolean;
}

// Sample Requirements Response
interface SampleRequirementsResponse {
  orderId: string;
  orderNumber: string;
  patient: {
    name: string;
    mrn: string;
  };
  samples: ConsolidatedSample[];
}

// Collect Samples Request
interface CollectSamplesRequest {
  samples: Array<{
    sampleId: string;
    barcode: string;
    sampleType: string;
    containerType: string;
    testIds: string[];
  }>;
}
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

Now I need to perform prework analysis on the acceptance criteria before writing the correctness properties.
