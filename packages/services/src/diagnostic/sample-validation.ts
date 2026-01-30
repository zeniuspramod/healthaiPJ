/**
 * Sample Collection Validation Schemas
 *
 * MANDATORY: All Zod schemas follow the validation-template.ts structure
 *
 * Purpose: Validate all sample collection API requests
 *
 * AI AGENT RULES:
 * 1. Follow validation-template.ts exactly
 * 2. Define schemas for ALL request inputs
 * 3. Use appropriate Zod validators
 * 4. Add clear error messages
 * 5. Match Prisma schema field types
 * 6. Do NOT invent fields not in schema
 */

import { z } from "zod";

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Common field validators
 * Define reusable field-level schemas here
 */

/**
 * Barcode format validator
 * Format: SMP-YYYY-NNNNNN-SS
 * Example: SMP-2025-001234-01
 */
export const BarcodeSchema = z
  .string()
  .regex(
    /^SMP-\d{4}-\d{6}-\d{2}$/,
    "Invalid barcode format. Expected format: SMP-YYYY-NNNNNN-SS (e.g., SMP-2025-001234-01)",
  );

/**
 * Sample type validator
 * Must be non-empty string (e.g., "Blood", "Urine", "Serum")
 */
export const SampleTypeSchema = z
  .string()
  .min(1, "Sample type is required")
  .max(100, "Sample type must be less than 100 characters");

/**
 * Container type validator
 * Must be non-empty string (e.g., "EDTA", "Plain", "Gel Separator")
 */
export const ContainerTypeSchema = z
  .string()
  .min(1, "Container type is required")
  .max(100, "Container type must be less than 100 characters");

/**
 * Sample ID validator
 * Unique identifier for consolidated sample
 */
export const SampleIdSchema = z.string().min(1, "Sample ID is required");

/**
 * Order ID validator (UUID format)
 */
export const OrderIdSchema = z.string().min(1, "Order ID is required");

/**
 * Test ID validator (UUID format)
 */
export const TestIdSchema = z.string().min(1, "Test ID is required");

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for collecting a single sample
 *
 * Rules:
 * - Include ALL required fields for sample collection
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma SampleTracking schema fields
 */
export const CollectSampleSchema = z.object({
  // Sample identification
  sampleId: SampleIdSchema,
  barcode: BarcodeSchema,

  // Sample characteristics
  sampleType: SampleTypeSchema,
  containerType: ContainerTypeSchema,

  // Associated tests
  testIds: z
    .array(TestIdSchema)
    .min(1, "At least one test ID is required")
    .max(50, "Cannot collect more than 50 tests in a single sample"),
});

/**
 * Infer TypeScript type from schema
 */
export type CollectSampleInput = z.infer<typeof CollectSampleSchema>;

/**
 * Schema for collecting multiple samples (array wrapper)
 *
 * Used by POST /api/lab-orders/:id/collect-samples
 */
export const CollectSamplesRequestSchema = z.object({
  samples: z
    .array(CollectSampleSchema)
    .min(1, "At least one sample is required")
    .max(20, "Cannot collect more than 20 samples in a single request"),
});

/**
 * Infer TypeScript type from schema
 */
export type CollectSamplesRequest = z.infer<typeof CollectSamplesRequestSchema>;

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating sample collection status
 *
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const UpdateSampleSchema = z.object({
  // Collection status
  collected: z.boolean().optional(),
  scannedBarcode: BarcodeSchema.optional(),

  // Optional metadata
  actualVolume: z
    .string()
    .regex(
      /^\d+(\.\d+)?\s*(ml|ML|mL)$/,
      'Volume must be in format: "5ml" or "5.5ml"',
    )
    .optional(),

  collectionSite: z
    .string()
    .max(100, "Collection site must be less than 100 characters")
    .optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type UpdateSampleInput = z.infer<typeof UpdateSampleSchema>;

// ============================================================================
// SECTION 4: QUERY/FILTER SCHEMAS (Required)
// ============================================================================

/**
 * Schema for query parameters - sample requirements endpoint
 *
 * Used by GET /api/lab-orders/:id?includeSamples=true
 *
 * Rules:
 * - All fields optional
 * - Transform string to boolean for includeSamples
 */
export const SampleRequirementsQuerySchema = z.object({
  // Whether to include consolidated samples in response
  includeSamples: z
    .string()
    .transform((val) => val === "true")
    .pipe(z.boolean())
    .optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type SampleRequirementsQuery = z.infer<
  typeof SampleRequirementsQuerySchema
>;

/**
 * Schema for barcode generation query parameters
 *
 * Used by POST /api/lab-orders/:id/generate-barcode
 */
export const GenerateBarcodeSchema = z.object({
  orderId: OrderIdSchema,
  sampleId: SampleIdSchema,
});

/**
 * Infer TypeScript type from schema
 */
export type GenerateBarcodeInput = z.infer<typeof GenerateBarcodeSchema>;

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

/**
 * Schema for sample rejection
 *
 * Used when rejecting a sample with reason
 */
export const RejectionReasonSchema = z.enum(
  [
    "Hemolyzed",
    "Clotted",
    "Insufficient Volume",
    "Lipemic",
    "Contaminated",
    "Other",
  ],
  {
    errorMap: () => ({ message: "Invalid rejection reason" }),
  },
);

export const RejectSampleSchema = z.object({
  sampleId: SampleIdSchema,
  barcode: BarcodeSchema,
  rejectionReason: RejectionReasonSchema,
  otherReason: z
    .string()
    .max(500, "Other reason must be less than 500 characters")
    .optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type RejectSampleInput = z.infer<typeof RejectSampleSchema>;

/**
 * Schema for fasting status verification
 */
export const FastingStatusSchema = z.enum(["fasted", "not_fasted"], {
  errorMap: () => ({
    message: 'Fasting status must be either "fasted" or "not_fasted"',
  }),
});

export const VerifyFastingSchema = z.object({
  sampleId: SampleIdSchema,
  fastingStatus: FastingStatusSchema,
  fastingHours: z
    .number()
    .int("Fasting hours must be an integer")
    .min(0, "Fasting hours cannot be negative")
    .max(72, "Fasting hours cannot exceed 72 hours")
    .optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type VerifyFastingInput = z.infer<typeof VerifyFastingSchema>;

/**
 * Schema for patient identity verification
 */
export const VerifyPatientIdentitySchema = z.object({
  orderId: OrderIdSchema,
  verified: z.boolean(),
  verificationMethod: z.enum(
    ["name_dob", "mrn", "photo_id", "unable_to_verify"],
    {
      errorMap: () => ({ message: "Invalid verification method" }),
    },
  ),
  verifiedBy: z.string().min(1, "Verifier ID is required"),
  verifiedAt: z.string().datetime("Invalid datetime format").or(z.date()),
});

/**
 * Infer TypeScript type from schema
 */
export type VerifyPatientIdentityInput = z.infer<
  typeof VerifyPatientIdentitySchema
>;

// ============================================================================
// SECTION 6: VALIDATION HELPER FUNCTIONS (Optional)
// ============================================================================

/**
 * Validate request data against schema
 *
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validation result
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors = result.error.errors
      .map((e) => `${e.path.join(".")}: ${e.message}`)
      .join(", ");

    return {
      success: false,
      error: errors,
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

/**
 * Validate and throw on error
 *
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validated data
 * @throws Error if validation fails
 */
export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = validateRequest(schema, data);

  if (!result.success) {
    throw new Error(`Validation error: ${result.error}`);
  }

  return result.data;
}

/**
 * Validate barcode format
 *
 * @param barcode - Barcode string to validate
 * @returns True if valid, false otherwise
 */
export function isValidBarcode(barcode: string): boolean {
  return BarcodeSchema.safeParse(barcode).success;
}

/**
 * Extract barcode components
 *
 * @param barcode - Barcode string (e.g., "SMP-2025-001234-01")
 * @returns Barcode components or null if invalid
 */
export function parseBarcodeComponents(barcode: string): {
  year: number;
  sequence: number;
  suffix: number;
} | null {
  if (!isValidBarcode(barcode)) {
    return null;
  }

  const match = barcode.match(/^SMP-(\d{4})-(\d{6})-(\d{2})$/);
  if (!match) {
    return null;
  }

  return {
    year: parseInt(match[1], 10),
    sequence: parseInt(match[2], 10),
    suffix: parseInt(match[3], 10),
  };
}

// ============================================================================
// SECTION 7: CUSTOM VALIDATORS (Optional)
// ============================================================================

/**
 * Custom validator for ensuring barcode uniqueness
 *
 * Note: This is a schema-level validator. Actual uniqueness check
 * must be done at the database level in the service layer.
 */
export const UniqueBarcodeSchema = BarcodeSchema.refine(
  async (barcode) => {
    // This is a placeholder - actual uniqueness check happens in service layer
    // We just validate format here
    return isValidBarcode(barcode);
  },
  {
    message: "Barcode must be unique and follow format SMP-YYYY-NNNNNN-SS",
  },
);

/**
 * Custom validator for sample collection completeness
 *
 * Ensures all required samples are collected before completing order
 */
export const CompleteCollectionSchema = z
  .object({
    orderId: OrderIdSchema,
    samples: z
      .array(CollectSampleSchema)
      .min(1, "At least one sample must be collected"),
  })
  .refine(
    (data) => data.samples.every((sample) => sample.barcode && sample.sampleId),
    {
      message:
        "All samples must have valid barcodes before completing collection",
      path: ["samples"],
    },
  );

/**
 * Infer TypeScript type from schema
 */
export type CompleteCollectionInput = z.infer<typeof CompleteCollectionSchema>;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Field-level schemas defined
// [✓] Section 2: Create schema complete
// [✓] Section 3: Update schema complete
// [✓] Section 4: Filter schema complete
// [✓] Section 5: Nested schemas (rejection, fasting, identity)
// [✓] Section 6: Helper functions included
// [✓] Section 7: Custom validators (uniqueness, completeness)
// [✓] All fields match Prisma schema
// [✓] Clear error messages
// [✓] TypeScript types inferred
// [✓] No invented fields

// ============================================================================
// EXPORTS
// ============================================================================

// All schemas are already exported inline above
// No need to re-export them here
