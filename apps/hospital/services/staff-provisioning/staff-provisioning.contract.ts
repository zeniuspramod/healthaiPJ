/**
 * Staff Provisioning Contract
 * Location: apps/hospital/services/staff-provisioning/staff-provisioning.contract.ts
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.8
 *
 * Defines Zod schemas and types for the StaffProvisioningService that
 * orchestrates atomic creation of StaffMember + User + AuthIdentity + UserRole.
 */

import { z } from "zod";

import {
  indianPhoneSchema,
  staffCategoryEnum,
  employmentTypeEnum,
  genderEnum,
  bloodGroupEnum,
  aadhaarSchema,
  panSchema,
  pincodeSchema,
} from "../staff-member/staff-member.contract";

// ============================================================================
// CONSTANTS
// ============================================================================

/** Default values applied when provisioning with minimal data (super-admin flow) */
export const MINIMAL_DATA_DEFAULTS = {
  category: "admin" as const,
  employmentType: "full_time" as const,
  designation: "Hospital Administrator",
  // joiningDate defaults to new Date() at runtime
} as const;

// ============================================================================
// REQUEST SCHEMAS
// ============================================================================

export const provisionStaffRequestSchema = z
  .object({
    // Basic Information
    firstName: z
      .string()
      .min(2, "First name must be at least 2 characters")
      .max(50),
    middleName: z.union([z.string().max(50), z.literal("")]).optional(),
    lastName: z
      .string()
      .min(2, "Last name must be at least 2 characters")
      .max(50),

    // Contact Information
    phone: indianPhoneSchema,
    email: z
      .union([z.string().email("Invalid email address"), z.literal("")])
      .optional(),
    address: z.union([z.string().max(500), z.literal("")]).optional(),
    city: z.union([z.string().max(100), z.literal("")]).optional(),
    state: z.union([z.string().max(100), z.literal("")]).optional(),
    pincode: z.union([pincodeSchema, z.literal("")]).optional(),

    // Personal Details
    dateOfBirth: z.coerce.date().optional(),
    gender: genderEnum.optional(),
    bloodGroup: bloodGroupEnum.optional(),

    // Identity Documents (will be encrypted)
    aadhaarNumber: z.union([aadhaarSchema, z.literal("")]).optional(),
    panNumber: z.union([panSchema, z.literal("")]).optional(),

    // Employment Details - required for consistency with createStaffMemberRequestSchema
    category: staffCategoryEnum,
    employmentType: employmentTypeEnum,
    designation: z.string().min(2, "Designation is required").max(100),
    departmentId: z.string().cuid().optional(),
    joiningDate: z.coerce.date(),

    // Professional Details (for clinical staff)
    qualification: z.union([z.string().max(200), z.literal("")]).optional(),
    specialization: z.union([z.string().max(200), z.literal("")]).optional(),
    registrationNo: z.union([z.string().max(50), z.literal("")]).optional(),
    experience: z.preprocess(
      (val) =>
        val === "" || val === undefined || val === null ? undefined : val,
      z.number().int().min(0).max(60).optional(),
    ),

    // Salary Information
    salary: z.preprocess(
      (val) =>
        val === "" || val === undefined || val === null ? undefined : val,
      z.number().min(0).optional(),
    ),

    // Emergency Contact
    emergencyContactName: z
      .union([z.string().max(100), z.literal("")])
      .optional(),
    emergencyContactPhone: z
      .union([indianPhoneSchema, z.literal("")])
      .optional(),
    emergencyContactRelation: z
      .union([z.string().max(50), z.literal("")])
      .optional(),

    // Access provisioning - optional
    grantSystemAccess: z.boolean().optional(),
    roleIds: z.array(z.string().cuid()).optional(),
    sendWelcomeEmail: z.boolean().optional(),
  })
  .refine(
    (data) =>
      !data.grantSystemAccess || (data.email != null && data.email.length > 0),
    {
      message: "Email is required when granting system access",
      path: ["email"],
    },
  )
  .refine(
    (data) =>
      !data.grantSystemAccess ||
      (data.roleIds != null && data.roleIds.length > 0),
    {
      message: "At least one role required when granting system access",
      path: ["roleIds"],
    },
  );

export const grantAccessRequestSchema = z.object({
  email: z.string().email("Invalid email address"),
  roleIds: z.array(z.string().cuid()).min(1, "At least one role is required"),
  sendWelcomeEmail: z.boolean().default(true),
});

export const linkOrphanedUserRequestSchema = z.object({
  category: staffCategoryEnum.optional(),
  employmentType: employmentTypeEnum.optional(),
  designation: z.string().min(2).max(100).optional(),
  joiningDate: z.coerce.date().optional(),
  departmentId: z.string().cuid().optional(),
  roleIds: z.array(z.string().cuid()).optional(),
});

export const revokeAccessRequestSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const updateRolesRequestSchema = z.object({
  roleIds: z.array(z.string().cuid()).min(1, "At least one role is required"),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type ProvisionStaffRequest = z.infer<typeof provisionStaffRequestSchema>;
export type GrantAccessRequest = z.infer<typeof grantAccessRequestSchema>;
export type LinkOrphanedUserRequest = z.infer<
  typeof linkOrphanedUserRequestSchema
>;
export type RevokeAccessRequest = z.infer<typeof revokeAccessRequestSchema>;
export type UpdateRolesRequest = z.infer<typeof updateRolesRequestSchema>;

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateProvisionStaffRequest(
  data: unknown,
): ProvisionStaffRequest {
  return provisionStaffRequestSchema.parse(data);
}

export function validateGrantAccessRequest(data: unknown): GrantAccessRequest {
  return grantAccessRequestSchema.parse(data);
}

export function validateLinkOrphanedUserRequest(
  data: unknown,
): LinkOrphanedUserRequest {
  return linkOrphanedUserRequestSchema.parse(data);
}

export function validateRevokeAccessRequest(
  data: unknown,
): RevokeAccessRequest {
  return revokeAccessRequestSchema.parse(data);
}

export function validateUpdateRolesRequest(data: unknown): UpdateRolesRequest {
  return updateRolesRequestSchema.parse(data);
}
