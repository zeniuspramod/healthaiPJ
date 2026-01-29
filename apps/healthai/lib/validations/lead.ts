/**
 * Lead Validation Schemas
 *
 * MANDATORY: Follows @healthai validation template
 */

import { z } from "zod";

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Common field validators
 */

// Email fields
export const EmailSchema = z
  .string()
  .email("Invalid email address")
  .toLowerCase();

// Phone fields
export const PhoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
  .optional();

// Name fields
export const NameSchema = z
  .string()
  .min(2, "Name must be at least 2 characters")
  .max(255, "Name must be less than 255 characters");

// Organization type enum
export const OrganizationTypeSchema = z.enum(
  ["hospital", "clinic", "diagnostic_center", "specialty_practice", "other"],
  {
    errorMap: () => ({ message: "Invalid organization type" }),
  },
);

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new lead
 */
export const CreateLeadSchema = z.object({
  // Required fields
  name: NameSchema,
  email: EmailSchema,
  source: z.string().min(1, "Source is required"),

  // Optional fields
  phone: PhoneSchema,
  organizationType: OrganizationTypeSchema.optional(),
  organizationName: z.string().max(255).optional(),
  message: z.string().max(2000).optional(),

  // UTM parameters
  utmParams: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
    })
    .optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type CreateLeadInput = z.infer<typeof CreateLeadSchema>;

// ============================================================================
// SECTION 3: NEWSLETTER SCHEMAS
// ============================================================================

/**
 * Schema for newsletter subscription
 */
export const NewsletterSubscribeSchema = z.object({
  email: EmailSchema,
  name: z.string().max(255).optional(),
});

/**
 * Infer TypeScript type from schema
 */
export type NewsletterSubscribeInput = z.infer<
  typeof NewsletterSubscribeSchema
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
