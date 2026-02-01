/**
 * Staff Types
 *
 * Generated from Prisma schema
 * Source: packages/database/prisma/application/schema.prisma
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * StaffMember type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface StaffMemberFromSchema {
  // Core fields
  id: string
  tenantId: string
  departmentId: string
  employeeId: string
  firstName: string
  lastName: string
  role: string
  position: string | null
  specialization: string | null

  // License and qualifications
  licenseNumber: string | null
  licenseExpiry: Date | null
  qualifications: string | null
  experience: string | null

  // Employment details
  joinDate: Date
  employmentType: string | null
  salary: number | null

  // Emergency contact
  emergencyContactName: string | null
  emergencyContactRelationship: string | null
  emergencyContactPhone: string | null

  // Personal details
  address: string | null
  dateOfBirth: Date | null
  bloodType: string | null
  skills: string[]
  languages: string[]

  // Contact
  phone: string
  email: string
  status: string

  // User relation
  userId: string | null

  // Timestamps
  createdAt: Date
  updatedAt: Date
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
 * Standard API response wrapper
 */
export interface StaffApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response
 */
export interface PaginatedStaffResponse {
  data: StaffMemberFromSchema[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * Success response
 */
export interface StaffSuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 */

// Staff role enum
export type StaffRole =
  | "doctor"
  | "nurse"
  | "technician"
  | "pharmacist"
  | "receptionist"
  | "admin"
  | "lab_technician"
  | "radiologist"
  | "phlebotomist"
  | "other"

// Employment type
export type EmploymentType = "full_time" | "part_time" | "contract" | "temporary" | "intern"

// Staff status
export type StaffStatus = "active" | "inactive" | "on_leave" | "terminated" | "suspended"

// Blood type
export type BloodType = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Types for service layer operations
 * These extend or subset the schema types
 */

// Create input (subset of schema - no id, timestamps)
export type CreateStaffMemberData = Omit<StaffMemberFromSchema, "id" | "createdAt" | "updatedAt">

// Update input (partial, no id, timestamps)
export type UpdateStaffMemberData = Partial<Omit<StaffMemberFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Staff summary (for lists)
export type StaffMemberSummary = Pick<
  StaffMemberFromSchema,
  "id" | "employeeId" | "firstName" | "lastName" | "role" | "position" | "email" | "phone" | "status" | "createdAt"
>

// Staff with full name
export interface StaffMemberWithFullName extends StaffMemberFromSchema {
  fullName: string
}

// Staff with department info
export interface StaffMemberWithDepartment extends StaffMemberFromSchema {
  department: {
    id: string
    name: string
  }
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface StaffMemberFilters {
  // Search
  search?: string

  // Field filters
  role?: StaffRole
  status?: StaffStatus
  departmentId?: string
  employmentType?: EmploymentType

  // Date range
  joinDateFrom?: Date
  joinDateTo?: Date

  // Skills and languages
  skills?: string[]
  languages?: string[]

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof StaffMemberFromSchema
  sortOrder?: "asc" | "desc"

  // Include relations
  includeDepartment?: boolean
  includeUser?: boolean
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function isStaffMember(obj: any): obj is StaffMemberFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.employeeId === "string" &&
    typeof obj.firstName === "string" &&
    typeof obj.lastName === "string" &&
    typeof obj.role === "string" &&
    typeof obj.email === "string" &&
    typeof obj.phone === "string"
  )
}

export function isStaffRole(value: any): value is StaffRole {
  return [
    "doctor",
    "nurse",
    "technician",
    "pharmacist",
    "receptionist",
    "admin",
    "lab_technician",
    "radiologist",
    "phlebotomist",
    "other",
  ].includes(value)
}

export function isStaffStatus(value: any): value is StaffStatus {
  return ["active", "inactive", "on_leave", "terminated", "suspended"].includes(value)
}

export function isEmploymentType(value: any): value is EmploymentType {
  return ["full_time", "part_time", "contract", "temporary", "intern"].includes(value)
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Staff without sensitive data
export type StaffMemberPublic = Omit<StaffMemberFromSchema, "salary" | "emergencyContactPhone" | "dateOfBirth">

// Staff with required fields
export type StaffMemberWithRequired<K extends keyof StaffMemberFromSchema> = StaffMemberFromSchema &
  Required<Pick<StaffMemberFromSchema, K>>

// Partial staff (for updates)
export type PartialStaffMember = Partial<StaffMemberFromSchema>
