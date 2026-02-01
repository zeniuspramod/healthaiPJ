/**
 * Patient Types
 *
 * Generated from Prisma schema
 * Source: packages/database/prisma/application/schema.prisma
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * Patient type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface PatientFromSchema {
  // Core fields
  id: string
  tenantId: string
  mrn: string // Medical Record Number
  firstName: string
  lastName: string
  dateOfBirth: Date
  gender: string // male, female, other
  email: string
  phone: string
  address: string
  city: string | null
  state: string | null
  country: string | null
  zipCode: string | null

  // Emergency contact
  emergencyContactName: string
  emergencyContactRelationship: string
  emergencyContactPhone: string

  // Insurance
  insuranceProvider: string | null
  insurancePolicyNumber: string | null
  insuranceGroupNumber: string | null

  // Medical
  bloodType: string | null
  allergies: string[]
  familyHistory: any | null // Json type

  // Communication
  primaryLanguage: string | null
  photoUrl: string | null
  advanceDirectives: string | null
  preferredCommunicationMethod: string | null
  communicationChannel: string | null

  // Indian Healthcare Standards
  abhaId: string | null
  abhaAddress: string | null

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
export interface PatientApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response
 */
export interface PaginatedPatientResponse {
  data: PatientFromSchema[]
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
export interface PatientSuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 */

// Gender enum
export type PatientGender = "male" | "female" | "other"

// Communication method
export type CommunicationMethod = "email" | "phone" | "sms" | "whatsapp"

// Communication channel
export type CommunicationChannel = "email" | "sms" | "whatsapp" | "phone"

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
export type CreatePatientData = Omit<PatientFromSchema, "id" | "createdAt" | "updatedAt">

// Update input (partial, no id, timestamps)
export type UpdatePatientData = Partial<Omit<PatientFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Patient summary (for lists)
export type PatientSummary = Pick<
  PatientFromSchema,
  "id" | "mrn" | "firstName" | "lastName" | "dateOfBirth" | "gender" | "email" | "phone" | "createdAt"
>

// Patient with full name
export interface PatientWithFullName extends PatientFromSchema {
  fullName: string
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface PatientFilters {
  // Search
  search?: string

  // Field filters
  gender?: PatientGender
  bloodType?: BloodType
  city?: string
  state?: string

  // Date range
  dateOfBirthFrom?: Date
  dateOfBirthTo?: Date
  createdFrom?: Date
  createdTo?: Date

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof PatientFromSchema
  sortOrder?: "asc" | "desc"
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function isPatient(obj: any): obj is PatientFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.mrn === "string" &&
    typeof obj.firstName === "string" &&
    typeof obj.lastName === "string" &&
    typeof obj.email === "string" &&
    typeof obj.phone === "string"
  )
}

export function isPatientGender(value: any): value is PatientGender {
  return ["male", "female", "other"].includes(value)
}

export function isBloodType(value: any): value is BloodType {
  return ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(value)
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Patient without sensitive data
export type PatientPublic = Omit<
  PatientFromSchema,
  "insurancePolicyNumber" | "insuranceGroupNumber" | "advanceDirectives"
>

// Patient with required fields
export type PatientWithRequired<K extends keyof PatientFromSchema> = PatientFromSchema &
  Required<Pick<PatientFromSchema, K>>

// Partial patient (for updates)
export type PartialPatient = Partial<PatientFromSchema>
