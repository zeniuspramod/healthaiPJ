/**
 * Validation Schema Template
 * 
 * MANDATORY: All Zod schemas MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Define schemas for ALL request inputs
 * 3. Use appropriate Zod validators
 * 4. Add clear error messages
 * 5. Match Prisma schema field types
 * 6. Do NOT invent fields not in schema
 */

import { z } from 'zod'

// ============================================================================
// SECTION 1: FIELD-LEVEL SCHEMAS (Reusable)
// ============================================================================

/**
 * Common field validators
 * Define reusable field-level schemas here
 */

// String fields
export const [FieldName]Schema = z.string()
  .min(1, '[Field_name] is required')
  .max(255, '[Field_name] must be less than 255 characters')

// Email fields
export const EmailSchema = z.string()
  .email('Invalid email address')
  .toLowerCase()

// Phone fields
export const PhoneSchema = z.string()
  .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number')

// UUID fields
export const UUIDSchema = z.string()
  .uuid('Invalid ID format')

// Date fields
export const DateSchema = z.string()
  .datetime('Invalid date format')
  .or(z.date())

// Number fields
export const PositiveNumberSchema = z.number()
  .positive('[Field_name] must be positive')

// Boolean fields
export const BooleanSchema = z.boolean()

// Enum fields
export const [EnumName]Schema = z.enum([
  '[VALUE_1]',
  '[VALUE_2]',
  '[VALUE_3]'
], {
  errorMap: () => ({ message: 'Invalid [enum_name]' })
})

// ============================================================================
// SECTION 2: CREATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for creating a new [model_name]
 * 
 * Rules:
 * - Include ALL required fields from Prisma schema
 * - Mark optional fields with .optional()
 * - Add clear error messages
 * - Match Prisma field types exactly
 */
export const Create[ModelName]Schema = z.object({
  // Required fields
  // [field_name]: z.[type]().[constraints]('[error_message]'),
  
  // Optional fields
  // [field_name]: z.[type]().[constraints]().optional(),
  
  // Example:
  // name: z.string().min(1, 'Name is required'),
  // email: EmailSchema,
  // age: z.number().int().positive().optional(),
  // isActive: z.boolean().default(true),
})

/**
 * Infer TypeScript type from schema
 */
export type Create[ModelName]Input = z.infer<typeof Create[ModelName]Schema>

// ============================================================================
// SECTION 3: UPDATE SCHEMAS (Required)
// ============================================================================

/**
 * Schema for updating a [model_name]
 * 
 * Rules:
 * - All fields optional (partial update)
 * - Same validators as create schema
 * - Do NOT allow updating immutable fields (id, tenantId, createdAt)
 */
export const Update[ModelName]Schema = z.object({
  // All fields optional for partial updates
  // [field_name]: z.[type]().[constraints]().optional(),
  
  // Example:
  // name: z.string().min(1, 'Name is required').optional(),
  // email: EmailSchema.optional(),
  // age: z.number().int().positive().optional(),
  // isActive: z.boolean().optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type Update[ModelName]Input = z.infer<typeof Update[ModelName]Schema>

// ============================================================================
// SECTION 4: QUERY/FILTER SCHEMAS (Required)
// ============================================================================

/**
 * Schema for query parameters and filters
 * 
 * Rules:
 * - All fields optional
 * - Use appropriate types for filters
 * - Support common filter patterns (search, pagination, sorting)
 */
export const [ModelName]FiltersSchema = z.object({
  // Search
  search: z.string().optional(),
  
  // Filters
  // [filter_name]: z.[type]().optional(),
  
  // Pagination
  page: z.string()
    .transform(val => parseInt(val, 10))
    .pipe(z.number().int().positive())
    .optional(),
  
  pageSize: z.string()
    .transform(val => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100))
    .optional(),
  
  // Sorting
  sortBy: z.enum(['createdAt', 'updatedAt', 'name']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  
  // Boolean filters
  // isActive: z.string()
  //   .transform(val => val === 'true')
  //   .pipe(z.boolean())
  //   .optional(),
})

/**
 * Infer TypeScript type from schema
 */
export type [ModelName]Filters = z.infer<typeof [ModelName]FiltersSchema>

// ============================================================================
// SECTION 5: NESTED/COMPLEX SCHEMAS (If Needed)
// ============================================================================

/**
 * Schema for nested objects
 * 
 * Example: Creating a lab order with items
 */
export const [NestedObject]Schema = z.object({
  // [field_name]: z.[type](),
})

export const [ModelName]With[Nested]Schema = z.object({
  // Parent fields
  // [field_name]: z.[type](),
  
  // Nested array
  // [nested_name]: z.array([NestedObject]Schema).min(1, 'At least one [nested] is required'),
})

// ============================================================================
// SECTION 6: VALIDATION HELPER FUNCTIONS (Optional)
// ============================================================================

/**
 * Validate request data against schema
 * 
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validation result
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data)
  
  if (!result.success) {
    const errors = result.error.errors
      .map(e => `${e.path.join('.')}: ${e.message}`)
      .join(', ')
    
    return {
      success: false,
      error: errors
    }
  }
  
  return {
    success: true,
    data: result.data
  }
}

/**
 * Validate and throw on error
 * 
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validated data
 * @throws Error if validation fails
 */
export function validateOrThrow<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): T {
  const result = validateRequest(schema, data)
  
  if (!result.success) {
    throw new Error(`Validation error: ${result.error}`)
  }
  
  return result.data
}

// ============================================================================
// SECTION 7: CUSTOM VALIDATORS (Optional)
// ============================================================================

/**
 * Custom validator for [specific_case]
 * 
 * Example: Validate that end date is after start date
 */
export const [CustomValidator] = z.object({
  startDate: DateSchema,
  endDate: DateSchema
}).refine(
  data => new Date(data.endDate) > new Date(data.startDate),
  {
    message: 'End date must be after start date',
    path: ['endDate']
  }
)

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Field-level schemas defined
// [ ] Section 2: Create schema complete
// [ ] Section 3: Update schema complete
// [ ] Section 4: Filter schema complete
// [ ] Section 5: Nested schemas (if needed)
// [ ] Section 6: Helper functions included
// [ ] Section 7: Custom validators (if needed)
// [ ] All fields match Prisma schema
// [ ] Clear error messages
// [ ] TypeScript types inferred
// [ ] No invented fields

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: Lab Test Validation

import { z } from 'zod'

// Field-level schemas
export const TestNameSchema = z.string()
  .min(1, 'Test name is required')
  .max(255, 'Test name must be less than 255 characters')

export const TestCodeSchema = z.string()
  .min(1, 'Test code is required')
  .max(50, 'Test code must be less than 50 characters')
  .regex(/^[A-Z0-9-]+$/, 'Test code must be uppercase alphanumeric with hyphens')

// Create schema
export const CreateLabTestSchema = z.object({
  name: TestNameSchema,
  code: TestCodeSchema,
  description: z.string().optional(),
  category: z.string().optional(),
  price: z.number().positive('Price must be positive'),
  duration: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
  requiresFasting: z.boolean().default(false),
  sampleType: z.string().optional(),
})

export type CreateLabTestInput = z.infer<typeof CreateLabTestSchema>

// Update schema
export const UpdateLabTestSchema = CreateLabTestSchema.partial()

export type UpdateLabTestInput = z.infer<typeof UpdateLabTestSchema>

// Filter schema
export const LabTestFiltersSchema = z.object({
  search: z.string().optional(),
  isActive: z.string()
    .transform(val => val === 'true')
    .pipe(z.boolean())
    .optional(),
  category: z.string().optional(),
  includeParameters: z.string()
    .transform(val => val === 'true')
    .pipe(z.boolean())
    .optional(),
})

export type LabTestFilters = z.infer<typeof LabTestFiltersSchema>

// Usage in API
const validation = validateRequest(CreateLabTestSchema, body)
if (!validation.success) {
  return NextResponse.json(
    { error: validation.error },
    { status: 400 }
  )
}
const data = validation.data
*/
