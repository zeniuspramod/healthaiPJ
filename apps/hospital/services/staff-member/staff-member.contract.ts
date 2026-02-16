/**
 * StaffMember Contract
 * Location: apps/hospital/services/staff-member/staff-member.contract.ts
 * Requirements: 2.1, 2.3, 2.4, 2.14, 2.15
 */

import { z } from "zod";

// ============================================================================
// INDIA-SPECIFIC VALIDATORS
// ============================================================================

export const indianPhoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number (must start with 6-9)");

export const aadhaarSchema = z
  .string()
  .regex(/^\d{12}$/, "Invalid Aadhaar number (must be 12 digits)");

export const panSchema = z
  .string()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format (e.g., ABCDE1234F)");

export const pincodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Invalid pincode (must be 6 digits)");

// ============================================================================
// ENUMS
// ============================================================================

export const staffCategoryEnum = z.enum([
  "doctor",
  "nurse",
  "technician",
  "pharmacist",
  "receptionist",
  "driver",
  "housekeeping",
  "security",
  "admin",
  "lab_technician",
]);

export const employmentTypeEnum = z.enum([
  "full_time",
  "part_time",
  "visiting",
  "contract",
  "intern",
]);

export const staffStatusEnum = z.enum([
  "active",
  "on_leave",
  "suspended",
  "terminated",
]);

export const genderEnum = z.enum(["male", "female", "other"]);

export const bloodGroupEnum = z.enum([
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
]);

// Type exports for enums
export type StaffCategory = z.infer<typeof staffCategoryEnum>;
export type EmploymentType = z.infer<typeof employmentTypeEnum>;
export type StaffStatus = z.infer<typeof staffStatusEnum>;

// ============================================================================
// PAGINATION SCHEMA
// ============================================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ============================================================================
// CREATE REQUEST SCHEMA
// ============================================================================

export const createStaffMemberRequestSchema = z.object({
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

  // Employment Details
  category: staffCategoryEnum,
  employmentType: employmentTypeEnum,
  designation: z.string().min(2, "Designation is required").max(100),
  departmentId: z.string().cuid().optional(),

  // Professional Details (for clinical staff)
  qualification: z.union([z.string().max(200), z.literal("")]).optional(),
  specialization: z.union([z.string().max(200), z.literal("")]).optional(),
  registrationNo: z.union([z.string().max(50), z.literal("")]).optional(),
  experience: z.preprocess(
    (val) =>
      val === "" || val === undefined || val === null ? undefined : val,
    z.number().int().min(0).max(60).optional(),
  ),

  // Employment Dates
  joiningDate: z.coerce.date(),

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
  emergencyContactPhone: z.union([indianPhoneSchema, z.literal("")]).optional(),
  emergencyContactRelation: z
    .union([z.string().max(50), z.literal("")])
    .optional(),
});

// ============================================================================
// UPDATE REQUEST SCHEMA
// ============================================================================

export const updateStaffMemberRequestSchema = createStaffMemberRequestSchema
  .partial()
  .extend({
    status: staffStatusEnum.optional(),
    leavingDate: z.coerce.date().optional(),
  });

// ============================================================================
// ACCESS STATUS ENUM
// ============================================================================

export const accessStatusEnum = z.enum(["all", "has_access", "no_access"]);
export type AccessStatus = z.infer<typeof accessStatusEnum>;

// ============================================================================
// QUERY SCHEMA
// ============================================================================

export const queryStaffMemberSchema = z
  .object({
    search: z.string().optional(),
    status: staffStatusEnum.optional(),
    category: staffCategoryEnum.optional(),
    employmentType: employmentTypeEnum.optional(),
    departmentId: z.string().optional(),
    accessStatus: accessStatusEnum.optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
    sortBy: z
      .enum(["createdAt", "firstName", "employeeId", "joiningDate"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .merge(paginationSchema);

// ============================================================================
// RESPONSE SCHEMAS
// ============================================================================

export const staffMemberResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  userId: z.string().nullable(),

  // Basic Information
  employeeId: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  lastName: z.string(),
  fullName: z.string(), // Computed field

  // Contact Information
  phone: z.string(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  pincode: z.string().nullable(),

  // Personal Details
  dateOfBirth: z.date().nullable(),
  gender: z.string().nullable(),
  bloodGroup: z.string().nullable(),

  // Identity Documents (masked for display)
  aadhaarMasked: z.string().nullable(),
  panMasked: z.string().nullable(),

  // Employment Details
  category: staffCategoryEnum,
  employmentType: employmentTypeEnum,
  designation: z.string(),
  departmentId: z.string().nullable(),
  departmentName: z.string().nullable(), // Computed from relation

  // Professional Details
  qualification: z.string().nullable(),
  specialization: z.string().nullable(),
  registrationNo: z.string().nullable(),
  experience: z.number().nullable(),

  // Employment Dates
  joiningDate: z.date(),
  leavingDate: z.date().nullable(),

  // Salary
  salary: z.number().nullable(),

  // Emergency Contact
  emergencyContactName: z.string().nullable(),
  emergencyContactPhone: z.string().nullable(),
  emergencyContactRelation: z.string().nullable(),

  // Access Status (derived from User relation)
  hasSystemAccess: z.boolean(),
  userEmail: z.string().nullable(),
  roles: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      displayName: z.string(),
    }),
  ),

  // Status
  status: staffStatusEnum,

  // Timestamps
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const staffMemberListResponseSchema = z.object({
  data: z.array(staffMemberResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type CreateStaffMemberRequest = z.infer<
  typeof createStaffMemberRequestSchema
>;
export type UpdateStaffMemberRequest = z.infer<
  typeof updateStaffMemberRequestSchema
>;
export type QueryStaffMemberParams = z.infer<typeof queryStaffMemberSchema>;
export type StaffMemberResponse = z.infer<typeof staffMemberResponseSchema>;
export type StaffMemberListResponse = z.infer<
  typeof staffMemberListResponseSchema
>;

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateCreateStaffMemberRequest(
  data: unknown,
): CreateStaffMemberRequest {
  return createStaffMemberRequestSchema.parse(data);
}

export function validateUpdateStaffMemberRequest(
  data: unknown,
): UpdateStaffMemberRequest {
  return updateStaffMemberRequestSchema.parse(data);
}

export function validateQueryStaffMemberParams(
  data: unknown,
): QueryStaffMemberParams {
  return queryStaffMemberSchema.parse(data);
}
