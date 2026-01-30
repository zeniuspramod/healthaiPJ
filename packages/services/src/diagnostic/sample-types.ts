/**
 * Sample Collection Types
 *
 * MANDATORY: All TypeScript types follow the types-template.ts structure
 *
 * Source: packages/database/prisma/diagnostic/schema.prisma
 * Models: SampleTracking, LabTest, LabOrder
 *
 * DO NOT MODIFY MANUALLY - Regenerate from schema if schema changes
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * SampleTracking type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/diagnostic/schema.prisma
 *
 * Tracks individual physical samples through their lifecycle from collection
 * to processing. Each sample has a unique barcode and is linked to a lab order.
 */
export interface SampleTrackingFromSchema {
  // Core fields
  id: string;
  tenantId: string;
  orderId: string;

  // Sample identification
  barcodeNumber: string;
  sampleType: string;
  containerType: string | null;

  // Lifecycle timestamps
  collectedAt: Date | null;
  collectedBy: string | null;
  receivedAt: Date | null;
  receivedBy: string | null;
  processedAt: Date | null;
  processedBy: string | null;

  // Quality control
  status: string; // "collected", "received", "rejected", "processed"
  rejectionReason: string | null;
  temperature: number | null;
  storageLocation: string | null;

  // Compliance
  chainOfCustody: any | null; // JSON audit trail

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * LabTest type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/diagnostic/schema.prisma
 *
 * Defines diagnostic tests with sample collection requirements.
 */
export interface LabTestFromSchema {
  // Core fields
  id: string;
  tenantId: string;

  // Test identification
  code: string;
  name: string;
  category: string;
  subCategory: string | null;

  // Pricing
  mrp: number;
  b2bPrice: number | null;
  homeCollectionCharge: number;

  // Technical - Sample Collection Requirements
  sampleType: string; // Blood, Urine, Stool, etc.
  sampleVolume: string | null; // "5ml", "10ml"
  container: string | null; // "EDTA", "Plain", "Gel Separator"
  turnaroundTime: number; // Hours
  methodology: string | null; // "ELISA", "CLIA", "PCR"

  // Clinical
  normalRangeMale: string | null;
  normalRangeFemale: string | null;
  normalRangeChild: string | null;
  unit: string | null;
  criticalValueMin: number | null;
  criticalValueMax: number | null;

  // Compliance (India-specific)
  nablAccredited: boolean;
  nablScopeNumber: string | null;
  capAccredited: boolean;
  ayushmanEligible: boolean;

  // Billing
  gstRate: number;
  hsnCode: string | null;

  // Flags
  requiresFasting: boolean;
  fastingHours: number | null;
  morningOnly: boolean;
  requiresConsent: boolean;
  isActive: boolean;

  // Scheduling Constraints
  testingDuration: number; // Minutes
  capacityWeight: number; // 1-10 scale

  // Equipment
  equipmentId: string | null;

  instructions: string | null;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * LabOrder type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/diagnostic/schema.prisma
 *
 * Represents a lab order containing one or more tests/packages.
 */
export interface LabOrderFromSchema {
  // Core fields
  id: string;
  tenantId: string;
  orderNumber: string;

  // Patient
  patientId: string;

  // Source
  sourceType: string; // "walk_in", "home_collection", "hospital_referral", "corporate"
  referringProviderId: string | null;
  referringHospitalId: string | null;
  corporateId: string | null;

  // Collection
  collectionMode: string; // "walk_in", "home_collection"
  collectionAddress: string | null;
  collectionDate: Date | null;
  collectionTimeSlot: string | null;
  phlebotomistId: string | null;
  routeId: string | null;

  // Sample
  barcodeNumber: string | null;
  sampleCollectedAt: Date | null;
  sampleReceivedAt: Date | null;

  // Processing
  status: string; // "pending", "collected", "processing", "completed", "cancelled"
  priority: string; // "routine", "urgent", "stat"

  // Compliance
  consentSigned: boolean;
  aadharVerified: boolean;

  // Billing
  totalAmount: number;
  discountAmount: number;
  gstAmount: number;
  netAmount: number;
  paymentStatus: string; // "pending", "paid", "partial"

  // Queue Management
  queueToken: string | null;
  queueDate: Date | null;

  // Workflow Timestamps
  checkedInAt: Date | null;
  queueJoinedAt: Date | null;
  sampleCollectionStartedAt: Date | null;
  processingStartedAt: Date | null;
  processingCompletedAt: Date | null;
  resultsVerifiedAt: Date | null;
  resultsReleasedAt: Date | null;

  // Package
  packageId: string | null;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// SECTION 2: PRISMA TYPE MAPPING REFERENCE
// ============================================================================

/**
 * Prisma Type → TypeScript Type Mapping
 *
 * String    → string
 * Int       → number
 * Float     → number
 * Decimal   → number
 * Boolean   → boolean
 * DateTime  → Date
 * Json      → any (or specific interface)
 * Bytes     → Buffer
 *
 * Optional fields (field?) → type | null
 * Arrays (field[])        → type[]
 */

// ============================================================================
// SECTION 3: API RESPONSE TYPES (Required)
// ============================================================================

/**
 * Consolidated Sample - represents a physical sample that may serve multiple tests
 *
 * This is the core type for the Smart Sample Collection feature. It groups
 * multiple tests that require the same sample type and container into a single
 * physical sample, reducing the number of tubes needed for collection.
 */
export interface ConsolidatedSample {
  // Unique identifier for this consolidated sample (not a database ID)
  id: string;

  // Sample characteristics from LabTest catalog
  sampleType: string; // From LabTest.sampleType (e.g., "Blood", "Urine")
  container: string; // From LabTest.container (e.g., "EDTA", "Plain")
  containerColor: string; // Mapped color (e.g., "purple", "red")
  volume: string; // Calculated max volume with buffer (e.g., "5ml")

  // Tests using this sample
  tests: Array<{
    id: string;
    name: string;
  }>;

  // Barcode management (hybrid approach - generated on-demand)
  barcode: string | null; // Generated when "Print Label" clicked
  barcodeGenerated: boolean; // Track if barcode has been generated

  // Collection status
  collected: boolean; // Has this sample been collected?
  scannedBarcode: string | null; // Barcode scanned during verification
}

/**
 * Sample Requirements Response - returned by GET /api/lab-orders/:id?includeSamples=true
 *
 * Extends the standard lab order response with consolidated sample requirements.
 */
export interface SampleRequirementsResponse {
  // Order identification
  orderId: string;
  orderNumber: string;

  // Patient information
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    mrn: string;
  };

  // Order items (tests/packages)
  items: any[]; // From existing LabOrder type

  // Consolidated samples (optional - only when includeSamples=true)
  consolidatedSamples?: ConsolidatedSample[];
}

/**
 * Success response
 */
export interface SuccessResponse {
  success: boolean;
  message: string;
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Sample status enum
 */
export type SampleStatus = "collected" | "received" | "rejected" | "processed";

/**
 * Order priority enum
 */
export type OrderPriority = "routine" | "urgent" | "stat";

/**
 * Container color mapping
 */
export type ContainerColor =
  | "purple" // EDTA
  | "red" // Plain
  | "yellow" // Gel Separator
  | "blue" // Citrate
  | "green" // Heparin
  | "gray" // Fluoride
  | "black"; // ESR

/**
 * Rejection reasons
 */
export type RejectionReason =
  | "Hemolyzed"
  | "Clotted"
  | "Insufficient Volume"
  | "Lipemic"
  | "Contaminated"
  | "Other";

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Create SampleTracking data (subset of schema - no id, timestamps)
 */
export type CreateSampleTrackingData = Omit<
  SampleTrackingFromSchema,
  "id" | "createdAt" | "updatedAt"
>;

/**
 * Update SampleTracking data (partial, no id, timestamps)
 */
export type UpdateSampleTrackingData = Partial<
  Omit<SampleTrackingFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">
>;

/**
 * LabTest with sample requirements only (subset for consolidation)
 */
export interface LabTestSampleRequirements {
  id: string;
  name: string;
  sampleType: string;
  container: string | null;
  sampleVolume: string | null;
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Filters for SampleTracking queries
 */
export interface SampleTrackingFilters {
  // Search
  search?: string;

  // Field filters
  orderId?: string;
  status?: SampleStatus;
  sampleType?: string;
  containerType?: string;

  // Date range
  collectedAfter?: Date;
  collectedBefore?: Date;

  // Pagination
  page?: number;
  pageSize?: number;

  // Sorting
  sortBy?: keyof SampleTrackingFromSchema;
  sortOrder?: "asc" | "desc";
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard for SampleTrackingFromSchema
 */
export function isSampleTracking(obj: any): obj is SampleTrackingFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.orderId === "string" &&
    typeof obj.barcodeNumber === "string" &&
    typeof obj.sampleType === "string" &&
    typeof obj.status === "string"
  );
}

/**
 * Type guard for ConsolidatedSample
 */
export function isConsolidatedSample(obj: any): obj is ConsolidatedSample {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.sampleType === "string" &&
    typeof obj.container === "string" &&
    typeof obj.containerColor === "string" &&
    typeof obj.volume === "string" &&
    Array.isArray(obj.tests) &&
    typeof obj.collected === "boolean"
  );
}

/**
 * Type guard for LabTestSampleRequirements
 */
export function isLabTestSampleRequirements(
  obj: any,
): obj is LabTestSampleRequirements {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.name === "string" &&
    typeof obj.sampleType === "string"
  );
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * SampleTracking summary (for list views)
 */
export type SampleTrackingSummary = Pick<
  SampleTrackingFromSchema,
  "id" | "barcodeNumber" | "sampleType" | "status" | "collectedAt"
>;

/**
 * LabTest summary (for sample consolidation)
 */
export type LabTestSummary = Pick<
  LabTestFromSchema,
  "id" | "name" | "sampleType" | "container" | "sampleVolume"
>;

/**
 * Make specific fields required in SampleTracking
 */
export type SampleTrackingWithRequired<
  K extends keyof SampleTrackingFromSchema,
> = SampleTrackingFromSchema & Required<Pick<SampleTrackingFromSchema, K>>;

/**
 * SampleTracking with collected fields required
 */
export type CollectedSample = SampleTrackingWithRequired<
  "collectedAt" | "collectedBy"
>;

/**
 * SampleTracking with received fields required
 */
export type ReceivedSample = SampleTrackingWithRequired<
  "receivedAt" | "receivedBy"
>;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Schema types generated from Prisma
// [✓] Section 2: Type mapping reference included
// [✓] Section 3: API response types defined
// [✓] Section 4: Domain types defined
// [✓] Section 5: Service types defined
// [✓] Section 6: Filter types defined
// [✓] Section 7: Type guards defined
// [✓] Section 8: Utility types defined
// [✓] All types match Prisma schema
// [✓] No invented fields
// [✓] Proper TypeScript syntax
// [✓] Exported for use in other files
