/**
 * Common Type Definitions
 *
 * Shared type definitions used across multiple features
 * Following DRY principle - single source of truth for common types
 */

// ============================================================================
// SECTION 1: API RESPONSE TYPES
// ============================================================================

/**
 * Standard API response wrapper
 * Generic type for all API responses
 */
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
  timestamp?: string
}

/**
 * Success response
 * Used for operations that don't return data
 */
export interface SuccessResponse {
  success: boolean
  message: string
}

/**
 * Error response
 * Used for error handling
 */
export interface ErrorResponse {
  success: false
  error: string
  code?: string
  details?: unknown
  timestamp?: string
}

// ============================================================================
// SECTION 2: PAGINATION TYPES
// ============================================================================

/**
 * Pagination metadata
 * Used in all paginated responses
 */
export interface PaginationMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

/**
 * Paginated response
 * Generic type for all paginated API responses
 */
export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationMeta
}

/**
 * Pagination parameters
 * Used in API requests
 */
export interface PaginationParams {
  page?: number
  pageSize?: number
  limit?: number
  offset?: number
}

// ============================================================================
// SECTION 3: FILTER TYPES
// ============================================================================

/**
 * Base filter interface
 * Common filter fields used across entities
 */
export interface BaseFilters {
  search?: string
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

/**
 * Date range filter
 * Used for filtering by date ranges
 */
export interface DateRangeFilter {
  startDate?: string | Date
  endDate?: string | Date
}

/**
 * Status filter
 * Common status filter
 */
export interface StatusFilter {
  status?: string | string[]
}

// ============================================================================
// SECTION 4: COMMON ENTITY FIELDS
// ============================================================================

/**
 * Timestamp fields
 * Common fields for all entities
 */
export interface Timestamps {
  createdAt: Date | string
  updatedAt: Date | string
}

/**
 * Soft delete fields
 * For entities that support soft delete
 */
export interface SoftDelete {
  deletedAt?: Date | string | null
  isDeleted?: boolean
}

/**
 * Tenant isolation fields
 * For multi-tenant entities
 */
export interface TenantIsolation {
  tenantId: string
}

/**
 * Base entity
 * Common fields for all entities
 */
export interface BaseEntity extends Timestamps, TenantIsolation {
  id: string
}

// ============================================================================
// SECTION 5: COMMON ENUMS
// ============================================================================

/**
 * Common status values
 */
export type CommonStatus = "active" | "inactive" | "pending" | "completed" | "cancelled" | "archived"

/**
 * Common priority values
 */
export type CommonPriority = "low" | "normal" | "high" | "urgent" | "emergency"

/**
 * Gender values
 */
export type Gender = "male" | "female" | "other"

/**
 * Blood type values
 */
export type BloodType = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"

// ============================================================================
// SECTION 6: UTILITY TYPES
// ============================================================================

/**
 * Make all properties optional recursively
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

/**
 * Make all properties required recursively
 */
export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P]
}

/**
 * Pick properties by value type
 */
export type PickByValue<T, V> = Pick<T, { [K in keyof T]: T[K] extends V ? K : never }[keyof T]>

/**
 * Omit properties by value type
 */
export type OmitByValue<T, V> = Pick<T, { [K in keyof T]: T[K] extends V ? never : K }[keyof T]>

/**
 * Extract keys of type
 */
export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never
}[keyof T]

/**
 * Nullable type
 */
export type Nullable<T> = T | null

/**
 * Optional type
 */
export type Optional<T> = T | undefined

/**
 * Maybe type (nullable or undefined)
 */
export type Maybe<T> = T | null | undefined

// ============================================================================
// SECTION 7: REQUEST/RESPONSE TYPES
// ============================================================================

/**
 * Create request
 * Generic type for create operations
 */
export type CreateRequest<T> = Omit<T, "id" | "createdAt" | "updatedAt" | "tenantId">

/**
 * Update request
 * Generic type for update operations
 */
export type UpdateRequest<T> = Partial<Omit<T, "id" | "createdAt" | "updatedAt" | "tenantId">>

/**
 * ID parameter
 * Used in route parameters
 */
export interface IdParam {
  id: string
}

/**
 * Tenant ID parameter
 * Used in route parameters
 */
export interface TenantIdParam {
  tenantId: string
}

// ============================================================================
// SECTION 8: VALIDATION TYPES
// ============================================================================

/**
 * Validation error
 */
export interface ValidationError {
  field: string
  message: string
  code?: string
}

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
}

// ============================================================================
// SECTION 9: AUDIT AND LOGGING TYPES
// ============================================================================

/**
 * Audit log entry
 */
export interface AuditLog extends BaseEntity {
  userId: string
  action: string
  entityType: string
  entityId: string
  changes?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
}

/**
 * Activity log entry
 */
export interface ActivityLog extends BaseEntity {
  userId: string
  action: string
  description: string
  metadata?: Record<string, unknown>
}

// ============================================================================
// SECTION 10: FILE AND MEDIA TYPES
// ============================================================================

/**
 * File upload metadata
 */
export interface FileMetadata {
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  uploadedAt: Date | string
  uploadedBy: string
}

/**
 * Image metadata
 */
export interface ImageMetadata extends FileMetadata {
  width?: number
  height?: number
  thumbnailUrl?: string
}

/**
 * Document metadata
 */
export interface DocumentMetadata extends FileMetadata {
  pageCount?: number
  version?: number
}
