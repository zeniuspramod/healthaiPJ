/**
 * Patient Validation Schemas
 *
 * Following validation-template.ts structure
 */

import { z } from "zod";

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Common field validators for patient data
 */

// Name fields
export const FirstNameSchema = z
  .string()
  .min(1, "First name is required")
  .max(100, "First name must be less than 100 characters")
  .regex(
    /^[a-zA-Z\s'-]+$/,
    "First name can only contain letters, spaces, hyphens, and apostrophes",
  );

export const LastNameSchema = z
  .string()
  .min(1, "Last name is required")
  .max(100, "Last name must be less than 100 characters")
  .regex(
    /^[a-zA-Z\s'-]+$/,
    "Last name can only contain letters, spaces, hyphens, and apostrophes",
  );

// Phone field
export const PhoneSchema = z
  .string()
  .min(10, "Phone number must be at least 10 digits")
  .max(15, "Phone number must be less than 15 digits")
  .regex(/^[0-9+\-\s()]+$/, "Invalid phone number format");

// Email field
export const EmailSchema = z
  .string()
  .email("Invalid email address")
  .toLowerCase()
  .optional()
  .or(z.literal(""));

// Gender field
export const GenderSchema = z.enum(["male", "female", "other"], {
  errorMap: () => ({ message: "Gender must be male, female, or other" }),
});

// Date of birth field
export const DateOfBirthSchema = z
  .string()
  .refine((date) => {
    if (!date) return true; // Optional
    const parsed = new Date(date);
    return !isNaN(parsed.getTime()) && parsed <= new Date();
  }, "Invalid date of birth")
  .optional()
  .or(z.literal(""));

// Age field
export const AgeSchema = z
  .number()
  .int("Age must be a whole number")
  .min(0, "Age cannot be negative")
  .max(150, "Age must be less than 150")
  .optional();

// Address fields
export const AddressLine1Schema = z
  .string()
  .max(255, "Address must be less than 255 characters")
  .optional();

export const CitySchema = z
  .string()
  .max(100, "City name must be less than 100 characters")
  .optional();

export const StateSchema = z
  .string()
  .max(100, "State name must be less than 100 characters")
  .optional();

export const PincodeSchema = z
  .string()
  .regex(/^[0-9]{6}$/, "Pincode must be 6 digits")
  .optional()
  .or(z.literal(""));

// ID fields
export const AadharNumberSchema = z
  .string()
  .regex(/^[0-9]{12}$/, "Aadhar number must be 12 digits")
  .optional()
  .or(z.literal(""));

export const AbhaIdSchema = z
  .string()
  .max(50, "ABHA ID must be less than 50 characters")
  .optional()
  .or(z.literal(""));

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new patient
 */
export const CreatePatientSchema = z.object({
  firstName: FirstNameSchema,
  lastName: LastNameSchema,
  phone: PhoneSchema,
  gender: GenderSchema,
  dateOfBirth: DateOfBirthSchema,
  age: AgeSchema,
  email: EmailSchema,
  addressLine1: AddressLine1Schema,
  city: CitySchema,
  state: StateSchema,
  pincode: PincodeSchema,
  aadharNumber: AadharNumberSchema,
  abhaId: AbhaIdSchema,
  whatsappConsent: z.boolean().default(false),
});

export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a patient
 * All fields optional for partial updates
 */
export const UpdatePatientSchema = z.object({
  firstName: FirstNameSchema.optional(),
  lastName: LastNameSchema.optional(),
  phone: PhoneSchema.optional(),
  gender: GenderSchema.optional(),
  dateOfBirth: DateOfBirthSchema,
  age: AgeSchema,
  email: EmailSchema,
  addressLine1: AddressLine1Schema,
  city: CitySchema,
  state: StateSchema,
  pincode: PincodeSchema,
  aadharNumber: AadharNumberSchema,
  abhaId: AbhaIdSchema,
  whatsappConsent: z.boolean().optional(),
});

export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;

// ============================================================================
// SECTION 4: VALIDATION HELPER FUNCTIONS
// ============================================================================

/**
 * Validate patient data for updates
 */
export function validatePatientUpdate(data: unknown): {
  success: boolean;
  data?: UpdatePatientInput;
  error?: string;
} {
  const result = UpdatePatientSchema.safeParse(data);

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
 * Validate patient data for creation
 */
export function validatePatientCreate(data: unknown): {
  success: boolean;
  data?: CreatePatientInput;
  error?: string;
} {
  const result = CreatePatientSchema.safeParse(data);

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
