/**
 * Pharmacy Types
 *
 * Generated from Prisma schema
 * Source: packages/database/prisma/application/schema.prisma
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * Medication type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface MedicationFromSchema {
  // Core fields
  id: string
  tenantId: string
  code: string
  name: string
  genericName: string
  category: string
  dosageForm: string
  strength: string
  manufacturer: string
  price: number
  stock: number
  reorderLevel: number

  // Timestamps
  createdAt: Date
  updatedAt: Date
}

/**
 * PrescriptionOrder type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface PrescriptionOrderFromSchema {
  // Core fields
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  medicationCode: string
  medicationName: string
  medicationId: string | null
  dosage: string
  frequency: string
  duration: string
  quantity: number
  refills: number
  instructions: string
  status: string
  prescribedDate: Date
  dispensedDate: Date | null
  dispensedBy: string | null

  // Timestamps
  createdAt: Date
  updatedAt: Date
}

/**
 * StockMovement type from Prisma schema
 *
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/application/schema.prisma
 */
export interface StockMovementFromSchema {
  // Core fields
  id: string
  tenantId: string
  medicationId: string
  movementType: string
  quantity: number
  previousStock: number
  newStock: number
  notes: string | null

  // Timestamp
  createdAt: Date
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
export interface PharmacyApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response for medications
 */
export interface PaginatedMedicationResponse {
  data: MedicationFromSchema[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * Paginated response for prescriptions
 */
export interface PaginatedPrescriptionResponse {
  data: PrescriptionOrderFromSchema[]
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
export interface PharmacySuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 */

// Medication category
export type MedicationCategory =
  | "antibiotic"
  | "analgesic"
  | "antiviral"
  | "antifungal"
  | "antihistamine"
  | "cardiovascular"
  | "diabetes"
  | "respiratory"
  | "gastrointestinal"
  | "neurological"
  | "other"

// Dosage form
export type DosageForm =
  | "tablet"
  | "capsule"
  | "syrup"
  | "injection"
  | "cream"
  | "ointment"
  | "drops"
  | "inhaler"
  | "patch"
  | "suppository"

// Prescription status
export type PrescriptionStatus = "pending" | "approved" | "dispensed" | "partially_dispensed" | "cancelled" | "expired"

// Stock movement type
export type StockMovementType = "purchase" | "sale" | "return" | "adjustment" | "expired" | "damaged" | "transfer"

// Frequency
export type MedicationFrequency =
  | "once_daily"
  | "twice_daily"
  | "three_times_daily"
  | "four_times_daily"
  | "every_4_hours"
  | "every_6_hours"
  | "every_8_hours"
  | "every_12_hours"
  | "as_needed"
  | "before_meals"
  | "after_meals"
  | "at_bedtime"

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Types for service layer operations
 * These extend or subset the schema types
 */

// Create medication input
export type CreateMedicationData = Omit<MedicationFromSchema, "id" | "createdAt" | "updatedAt">

// Update medication input
export type UpdateMedicationData = Partial<Omit<MedicationFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">>

// Create prescription input
export type CreatePrescriptionOrderData = Omit<
  PrescriptionOrderFromSchema,
  "id" | "createdAt" | "updatedAt" | "dispensedDate" | "dispensedBy"
>

// Update prescription input
export type UpdatePrescriptionOrderData = Partial<
  Omit<PrescriptionOrderFromSchema, "id" | "tenantId" | "createdAt" | "updatedAt">
>

// Create stock movement input
export type CreateStockMovementData = Omit<StockMovementFromSchema, "id" | "createdAt">

// Medication summary (for lists)
export type MedicationSummary = Pick<
  MedicationFromSchema,
  "id" | "code" | "name" | "genericName" | "category" | "dosageForm" | "strength" | "price" | "stock" | "reorderLevel"
>

// Prescription with patient and doctor info
export interface PrescriptionOrderWithDetails extends PrescriptionOrderFromSchema {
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
  medication?: MedicationFromSchema
}

// Medication with stock status
export interface MedicationWithStockStatus extends MedicationFromSchema {
  stockStatus: "in_stock" | "low_stock" | "out_of_stock"
  needsReorder: boolean
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface MedicationFilters {
  // Search
  search?: string

  // Field filters
  category?: MedicationCategory
  dosageForm?: DosageForm
  manufacturer?: string

  // Stock filters
  lowStock?: boolean
  outOfStock?: boolean

  // Price range
  priceMin?: number
  priceMax?: number

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof MedicationFromSchema
  sortOrder?: "asc" | "desc"
}

export interface PrescriptionOrderFilters {
  // Search
  search?: string

  // Field filters
  patientId?: string
  doctorId?: string
  medicationId?: string
  status?: PrescriptionStatus

  // Date range
  prescribedDateFrom?: Date
  prescribedDateTo?: Date
  dispensedDateFrom?: Date
  dispensedDateTo?: Date

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof PrescriptionOrderFromSchema
  sortOrder?: "asc" | "desc"

  // Include relations
  includePatient?: boolean
  includeDoctor?: boolean
  includeMedication?: boolean
}

export interface StockMovementFilters {
  // Field filters
  medicationId?: string
  movementType?: StockMovementType

  // Date range
  dateFrom?: Date
  dateTo?: Date

  // Pagination
  page?: number
  pageSize?: number

  // Sorting
  sortBy?: keyof StockMovementFromSchema
  sortOrder?: "asc" | "desc"
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function isMedication(obj: any): obj is MedicationFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.code === "string" &&
    typeof obj.name === "string" &&
    typeof obj.price === "number" &&
    typeof obj.stock === "number"
  )
}

export function isPrescriptionOrder(obj: any): obj is PrescriptionOrderFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.patientId === "string" &&
    typeof obj.doctorId === "string" &&
    typeof obj.medicationCode === "string" &&
    typeof obj.status === "string"
  )
}

export function isStockMovement(obj: any): obj is StockMovementFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.tenantId === "string" &&
    typeof obj.medicationId === "string" &&
    typeof obj.movementType === "string" &&
    typeof obj.quantity === "number"
  )
}

export function isPrescriptionStatus(value: any): value is PrescriptionStatus {
  return ["pending", "approved", "dispensed", "partially_dispensed", "cancelled", "expired"].includes(value)
}

export function isStockMovementType(value: any): value is StockMovementType {
  return ["purchase", "sale", "return", "adjustment", "expired", "damaged", "transfer"].includes(value)
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Medication without sensitive data
export type MedicationPublic = MedicationFromSchema

// Medication with required fields
export type MedicationWithRequired<K extends keyof MedicationFromSchema> = MedicationFromSchema &
  Required<Pick<MedicationFromSchema, K>>

// Partial medication (for updates)
export type PartialMedication = Partial<MedicationFromSchema>

// Prescription with required fields
export type PrescriptionOrderWithRequired<K extends keyof PrescriptionOrderFromSchema> = PrescriptionOrderFromSchema &
  Required<Pick<PrescriptionOrderFromSchema, K>>

// Partial prescription (for updates)
export type PartialPrescriptionOrder = Partial<PrescriptionOrderFromSchema>

// Medication inventory summary
export interface MedicationInventorySummary {
  totalMedications: number
  totalValue: number
  lowStockCount: number
  outOfStockCount: number
  needsReorderCount: number
}

// Prescription statistics
export interface PrescriptionStatistics {
  total: number
  pending: number
  approved: number
  dispensed: number
  cancelled: number
}
