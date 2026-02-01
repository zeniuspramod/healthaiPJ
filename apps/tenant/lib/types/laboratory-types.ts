/**
 * Laboratory Types
 *
 * Generated from Prisma schema
 * Source: packages/database/prisma/application/schema.prisma
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * LabOrder type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface LabOrderFromSchema {
  // Core fields
  id: string
  tenantId: string
  orderNumber: string | null
  clinicalNotes: string | null
  expectedCompletionDate: Date | null
  patientId: string
  doctorId: string
  testCode: string
  testName: string
  status: string
  priority: string
  orderDate: Date
  collectionDate: Date | null
  resultDate: Date | null
  result: string | null
  notes: string | null

  // Timestamps
  createdAt: Date
  updatedAt: Date
}

/**
 * LabResult type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface LabResultFromSchema {
  // Core fields
  id: string
  tenantId: string
  labOrderId: string
  testId: string
  testName: string
  patientId: string
  resultDate: Date
  status: string
  interpretation: string | null
  criticalValues: boolean
  reportedBy: string
  reportedDate: Date
  reviewedBy: string | null
  reviewedDate: Date | null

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
export interface LabApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response for lab orders
 */
export interface PaginatedLabOrderResponse {
  data: LabOrderFromSchema[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * Paginated response for lab results
 */
export interface PaginatedLabResultResponse {
  data: LabResultFromSchema[]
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
export interface LabSuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 */

// Lab order status
export type LabOrderStatus = "pending" | "collected" | "processing" | "completed" | "cancelled" | "rejected"

// Lab order priority
export type LabOrderPriority = "routine" | "urgent" | "stat" | "emergency"

// Lab result status
export type LabResultStatus = "pending" | "preliminary" | "final" | "corrected" | "cancelled"

// Test category
export type TestCategory =
  | "hematology"
  | "biochemistry"
  | "microbiology"
  | "immunology"
  | "pathology"
  | "radiology"
  | "other"

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Types for service layer operations
 * These extend or subset the schema types
 */

// Create lab order input
export type CreateLabOrderData = Omit<LabOrderFromSchema, "id" | "createdAt" | "updatedAt" | "orderNumber">

// Update lab order input
export type UpdateLabOrderData = Partial<Omit<LabOrderFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Create lab result input
export type CreateLabResultData = Omit<LabResultFromSchema, "id" | "createdAt" | "updatedAt">

// Update lab result input
export type UpdateLabResultData = Partial<Omit<LabResultFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Lab order summary (for lists)
export type LabOrderSummary = Pick<
  LabOrderFromSchema,
  "id" | "orderNumber" | "patientId" | "testCode" | "testName" | "status" | "priority" | "orderDate" | "createdAt"
>

// Lab order with patient and doctor info
export interface LabOrderWithDetails extends LabOrderFromSchema {
  patient: {
    id: string
    firstName: string
    lastName: string
    mrn: string
  }
  doctor: {
    id: string
    firstName: string
    lastName: string
  }
}

// Lab result with order info
export interface LabResultWithOrder extends LabResultFromSchema {
  order: LabOrderFromSchema
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface LabOrderFilters {
  // Search
  search?: string

  // Field filters
  patientId?: string
  doctorId?: string
  status?: LabOrderStatus
  priority?: LabOrderPriority
  testCode?: string

  // Date range
  orderDateFrom?: Date
  orderDateTo?: Date
  collectionDateFrom?: Date
  collectionDateTo?: Date
  resultDateFrom?: Date
  resultDateTo?: Date

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof LabOrderFromSchema
  sortOrder?: "asc" | "desc"

  // Include relations
  includePatient?: boolean
  includeDoctor?: boolean
  includeResults?: boolean
}

export interface LabResultFilters {
  // Search
  search?: string

  // Field filters
  labOrderId?: string
  patientId?: string
  status?: LabResultStatus
  criticalValues?: boolean

  // Date range
  resultDateFrom?: Date
  resultDateTo?: Date

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof LabResultFromSchema
  sortOrder?: "asc" | "desc"

  // Include relations
  includeOrder?: boolean
  includePatient?: boolean
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function isLabOrder(obj: any): obj is LabOrderFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.patientId === "string" &&
    typeof obj.doctorId === "string" &&
    typeof obj.testCode === "string" &&
    typeof obj.testName === "string" &&
    typeof obj.status === "string" &&
    typeof obj.priority === "string"
  )
}

export function isLabResult(obj: any): obj is LabResultFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.labOrderId === "string" &&
    typeof obj.testId === "string" &&
    typeof obj.testName === "string" &&
    typeof obj.patientId === "string" &&
    typeof obj.status === "string"
  )
}

export function isLabOrderStatus(value: any): value is LabOrderStatus {
  return ["pending", "collected", "processing", "completed", "cancelled", "rejected"].includes(value)
}

export function isLabOrderPriority(value: any): value is LabOrderPriority {
  return ["routine", "urgent", "stat", "emergency"].includes(value)
}

export function isLabResultStatus(value: any): value is LabResultStatus {
  return ["pending", "preliminary", "final", "corrected", "cancelled"].includes(value)
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Lab order without sensitive data
export type LabOrderPublic = Omit<LabOrderFromSchema, "clinicalNotes" | "notes">

// Lab order with required fields
export type LabOrderWithRequired<K extends keyof LabOrderFromSchema> = LabOrderFromSchema &
  Required<Pick<LabOrderFromSchema, K>>

// Partial lab order (for updates)
export type PartialLabOrder = Partial<LabOrderFromSchema>

// Lab result with required fields
export type LabResultWithRequired<K extends keyof LabResultFromSchema> = LabResultFromSchema &
  Required<Pick<LabResultFromSchema, K>>

// Partial lab result (for updates)
export type PartialLabResult = Partial<LabResultFromSchema>

// Lab order statistics
export interface LabOrderStatistics {
  total: number
  pending: number
  collected: number
  processing: number
  completed: number
  cancelled: number
}
