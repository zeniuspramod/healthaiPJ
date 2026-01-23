/**
 * Types Template
 * 
 * MANDATORY: All TypeScript types MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Generate types from Prisma schema FIRST
 * 2. Do NOT invent fields
 * 3. Match Prisma field types exactly
 * 4. Use this file as single source of truth
 * 5. Import these types in services and APIs
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required - Generate from Prisma)
// ============================================================================

/**
 * [ModelName] type from Prisma schema
 * 
 * CRITICAL: This MUST match the Prisma schema exactly
 * Source: packages/database/prisma/schema.prisma
 * 
 * Generation command:
 * 1. Read Prisma schema
 * 2. Copy field names exactly
 * 3. Map Prisma types to TypeScript types
 * 4. Mark optional fields with ?
 * 
 * DO NOT MODIFY MANUALLY - Regenerate from schema if schema changes
 */
export interface [ModelName]FromSchema {
  // Scalar fields
  id: string
  tenantId: string
  // [field_name]: [TypeScript_type]
  // [optional_field]?: [TypeScript_type] | null
  
  // Timestamp fields
  createdAt: Date
  updatedAt: Date
  
  // Relations (optional - only if included)
  // [relation_name]?: [RelatedModel]FromSchema | [RelatedModel]FromSchema[]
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
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[]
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
export interface SuccessResponse {
  success: boolean
  message: string
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Types specific to business domain
 * 
 * Example: Appointment status, Payment method, etc.
 */

// Enums
export type [EnumName] = 
  | '[VALUE_1]'
  | '[VALUE_2]'
  | '[VALUE_3]'

// Union types
export type [UnionName] = [Type1] | [Type2] | [Type3]

// Utility types
export type Partial[ModelName] = Partial<[ModelName]FromSchema>
export type Required[ModelName] = Required<[ModelName]FromSchema>
export type Pick[ModelName]<K extends keyof [ModelName]FromSchema> = Pick<[ModelName]FromSchema, K>

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Types for service layer operations
 * These extend or subset the schema types
 */

// Create input (subset of schema - no id, timestamps)
export type Create[ModelName]Data = Omit<
  [ModelName]FromSchema,
  'id' | 'createdAt' | 'updatedAt'
>

// Update input (partial, no id, timestamps)
export type Update[ModelName]Data = Partial<
  Omit<[ModelName]FromSchema, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>
>

// With relations
export type [ModelName]WithRelations = [ModelName]FromSchema & {
  [relation_name]: [RelatedModel]FromSchema | [RelatedModel]FromSchema[]
}

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Types for filtering and querying
 */

export interface [ModelName]Filters {
  // Search
  search?: string
  
  // Field filters
  // [field_name]?: [type]
  
  // Pagination
  page?: number
  pageSize?: number
  
  // Sorting
  sortBy?: keyof [ModelName]FromSchema
  sortOrder?: 'asc' | 'desc'
  
  // Include relations
  // include[RelationName]?: boolean
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard functions for runtime type checking
 */

export function is[ModelName](obj: any): obj is [ModelName]FromSchema {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.id === 'string' &&
    typeof obj.tenantId === 'string'
    // Add more checks as needed
  )
}

// ============================================================================
// SECTION 8: UTILITY TYPES (Optional)
// ============================================================================

/**
 * Utility types for common patterns
 */

// Extract specific fields
export type [ModelName]Summary = Pick<
  [ModelName]FromSchema,
  'id' | 'name' | 'createdAt'
>

// Exclude specific fields
export type [ModelName]Public = Omit<
  [ModelName]FromSchema,
  'password' | 'secretKey'
>

// Make specific fields required
export type [ModelName]WithRequired<K extends keyof [ModelName]FromSchema> = 
  [ModelName]FromSchema & Required<Pick<[ModelName]FromSchema, K>>

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Schema types generated from Prisma
// [ ] Section 2: Type mapping reference included
// [ ] Section 3: API response types defined
// [ ] Section 4: Domain types defined (if needed)
// [ ] Section 5: Service types defined
// [ ] Section 6: Filter types defined
// [ ] Section 7: Type guards defined (optional)
// [ ] Section 8: Utility types defined (optional)
// [ ] All types match Prisma schema
// [ ] No invented fields
// [ ] Proper TypeScript syntax
// [ ] Exported for use in other files

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: Lab Test Types

// From Prisma schema
export interface TestFromSchema {
  id: string
  tenantId: string
  name: string
  code: string
  description: string | null
  category: string | null
  price: number
  duration: number | null
  isActive: boolean
  requiresFasting: boolean
  sampleType: string | null
  equipmentId: string | null
  createdAt: Date
  updatedAt: Date
  
  // Relations
  parameters?: TestParameterFromSchema[]
  equipment?: EquipmentFromSchema | null
}

// Service types
export type CreateTestData = Omit<TestFromSchema, 'id' | 'createdAt' | 'updatedAt'>
export type UpdateTestData = Partial<Omit<TestFromSchema, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>>

// With relations
export type TestWithParameters = TestFromSchema & {
  parameters: TestParameterFromSchema[]
}

// Filters
export interface TestFilters {
  search?: string
  isActive?: boolean
  category?: string
  includeParameters?: boolean
  page?: number
  pageSize?: number
}

// Type guard
export function isTest(obj: any): obj is TestFromSchema {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.code === 'string' &&
    typeof obj.price === 'number'
  )
}

// Usage in service
import { TestFromSchema, CreateTestData } from './types'

export class LabTestService {
  static async create(
    tenantId: string,
    data: CreateTestData
  ): Promise<TestFromSchema> {
    // Implementation
  }
}
*/
