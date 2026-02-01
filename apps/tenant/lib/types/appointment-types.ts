/**
 * Appointment Types
 *
 * Generated from Prisma schema
 * Source: packages/database/prisma/application/schema.prisma
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * Appointment type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface AppointmentFromSchema {
  // Core fields
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  appointmentDate: Date
  duration: number
  type: string
  status: string
  reasonForVisit: string
  notes: string | null
  roomNumber: string | null
  cancellationNotes: string | null

  // Reminder
  reminderSent: boolean
  reminderSentAt: Date | null

  // Check-in/out
  checkInTime: Date | null
  checkOutTime: Date | null

  // Metadata
  metadata: any | null // Json type

  // Appointment Scheduling Enhancement
  slotId: string | null
  paymentStatus: string
  paymentRequired: boolean
  bufferTimeAfter: number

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
export interface AppointmentApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response
 */
export interface PaginatedAppointmentResponse {
  data: AppointmentFromSchema[]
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
export interface AppointmentSuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 */

// Appointment type enum
export type AppointmentType =
  | "consultation"
  | "follow_up"
  | "checkup"
  | "procedure"
  | "emergency"
  | "telehealth"
  | "vaccination"
  | "lab_test"
  | "imaging"
  | "other"

// Appointment status
export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show"
  | "rescheduled"

// Payment status
export type PaymentStatus = "pending" | "partial" | "paid" | "refunded"

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Types for service layer operations
 * These extend or subset the schema types
 */

// Create input (subset of schema - no id, timestamps)
export type CreateAppointmentData = Omit<
  AppointmentFromSchema,
  "id" | "createdAt" | "updatedAt" | "reminderSent" | "reminderSentAt"
>

// Update input (partial, no id, timestamps)
export type UpdateAppointmentData = Partial<Omit<AppointmentFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Appointment summary (for lists)
export type AppointmentSummary = Pick<
  AppointmentFromSchema,
  "id" | "patientId" | "doctorId" | "appointmentDate" | "duration" | "type" | "status" | "reasonForVisit" | "createdAt"
>

// Appointment with patient and doctor info
export interface AppointmentWithDetails extends AppointmentFromSchema {
  patient: {
    id: string
    firstName: string
    lastName: string
    mrn: string
    phone: string
  }
  doctor: {
    id: string
    firstName: string
    lastName: string
    specialization: string | null
  }
}

// Appointment slot info
export interface AppointmentSlotInfo {
  id: string
  startTime: Date
  endTime: Date
  isAvailable: boolean
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface AppointmentFilters {
  // Search
  search?: string

  // Field filters
  patientId?: string
  doctorId?: string
  type?: AppointmentType
  status?: AppointmentStatus
  paymentStatus?: PaymentStatus

  // Date range
  dateFrom?: Date
  dateTo?: Date

  // Time filters
  startTime?: string
  endTime?: string

  // Boolean filters
  reminderSent?: boolean
  paymentRequired?: boolean

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof AppointmentFromSchema
  sortOrder?: "asc" | "desc"

  // Include relations
  includePatient?: boolean
  includeDoctor?: boolean
  includeSlot?: boolean
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function isAppointment(obj: any): obj is AppointmentFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.patientId === "string" &&
    typeof obj.doctorId === "string" &&
    obj.appointmentDate instanceof Date &&
    typeof obj.duration === "number" &&
    typeof obj.type === "string" &&
    typeof obj.status === "string"
  )
}

export function isAppointmentType(value: any): value is AppointmentType {
  return [
    "consultation",
    "follow_up",
    "checkup",
    "procedure",
    "emergency",
    "telehealth",
    "vaccination",
    "lab_test",
    "imaging",
    "other",
  ].includes(value)
}

export function isAppointmentStatus(value: any): value is AppointmentStatus {
  return [
    "scheduled",
    "confirmed",
    "checked_in",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
    "rescheduled",
  ].includes(value)
}

export function isPaymentStatus(value: any): value is PaymentStatus {
  return ["pending", "partial", "paid", "refunded"].includes(value)
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Appointment without sensitive data
export type AppointmentPublic = Omit<AppointmentFromSchema, "cancellationNotes" | "metadata">

// Appointment with required fields
export type AppointmentWithRequired<K extends keyof AppointmentFromSchema> = AppointmentFromSchema &
  Required<Pick<AppointmentFromSchema, K>>

// Partial appointment (for updates)
export type PartialAppointment = Partial<AppointmentFromSchema>

// Appointment time slot
export interface AppointmentTimeSlot {
  startTime: Date
  endTime: Date
  duration: number
  isAvailable: boolean
  doctorId: string
}

// Appointment conflict check
export interface AppointmentConflict {
  hasConflict: boolean
  conflictingAppointments: AppointmentFromSchema[]
  message?: string
}
