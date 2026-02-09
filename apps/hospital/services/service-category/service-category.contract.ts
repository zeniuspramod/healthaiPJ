/**
 * Service Category Contract
 * Location: apps/hospital/services/service-category/service-category.contract.ts
 * Requirements: 9.1-9.3
 *
 * Defines schemas and types for Service Category domain.
 * Supports hierarchical categories with HSN codes and GST rates.
 */

import { z } from "zod";

// =============================================================================
// ENUMS
// =============================================================================

export const gstRateEnum = z.enum(["0", "5", "12", "18", "28"]);
export type GstRate = z.infer<typeof gstRateEnum>;

export const taxCategoryEnum = z.enum(["goods", "services"]);
export type TaxCategory = z.infer<typeof taxCategoryEnum>;

// =============================================================================
// HSN CODE VALIDATOR
// =============================================================================

/** HSN Code: 4-8 digit numeric code */
export const hsnCodeSchema = z
  .string()
  .regex(/^\d{4,8}$/, "HSN code must be 4-8 digits")
  .optional()
  .nullable();

// =============================================================================
// CREATE SCHEMA
// =============================================================================

export const createServiceCategoryRequestSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters")
    .trim(),
  code: z
    .string()
    .min(2, "Code must be at least 2 characters")
    .max(20, "Code must not exceed 20 characters")
    .toUpperCase()
    .trim(),
  description: z.string().max(1000).optional().nullable(),
  parentCategoryId: z.string().cuid().optional().nullable(),
  hsnCode: hsnCodeSchema,
  gstRate: z.coerce.number().min(0).max(28).default(0),
  isTaxable: z.boolean().default(true),
  taxCategory: taxCategoryEnum.optional().nullable(),
});

// =============================================================================
// UPDATE SCHEMA
// =============================================================================

export const updateServiceCategoryRequestSchema =
  createServiceCategoryRequestSchema.partial().extend({
    isActive: z.boolean().optional(),
  });

// =============================================================================
// QUERY SCHEMA
// =============================================================================

export const queryServiceCategorySchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  parentCategoryId: z.string().cuid().optional().nullable(),
  level: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["name", "code", "createdAt", "updatedAt"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  includeChildren: z.coerce.boolean().default(false),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const serviceCategoryResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable(),
  parentCategoryId: z.string().nullable(),
  parentCategoryName: z.string().nullable(), // Populated from relation
  level: z.number(),
  hsnCode: z.string().nullable(),
  gstRate: z.number(),
  isTaxable: z.boolean(),
  taxCategory: z.string().nullable(),
  isActive: z.boolean(),
  childCount: z.number(), // Count of sub-categories
  itemCount: z.number(), // Count of rate list items
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const serviceCategoryTreeNodeSchema: z.ZodType<ServiceCategoryTreeNode> =
  z.lazy(() =>
    z.object({
      id: z.string(),
      name: z.string(),
      code: z.string(),
      level: z.number(),
      isActive: z.boolean(),
      children: z.array(serviceCategoryTreeNodeSchema),
    }),
  );

export const serviceCategoryListResponseSchema = z.object({
  data: z.array(serviceCategoryResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreateServiceCategoryRequest = z.infer<
  typeof createServiceCategoryRequestSchema
>;
export type UpdateServiceCategoryRequest = z.infer<
  typeof updateServiceCategoryRequestSchema
>;
export type QueryServiceCategoryParams = z.infer<
  typeof queryServiceCategorySchema
>;
export type ServiceCategoryResponse = z.infer<
  typeof serviceCategoryResponseSchema
>;
export type ServiceCategoryListResponse = z.infer<
  typeof serviceCategoryListResponseSchema
>;

export interface ServiceCategoryTreeNode {
  id: string;
  name: string;
  code: string;
  level: number;
  isActive: boolean;
  children: ServiceCategoryTreeNode[];
}

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateCreateServiceCategoryRequest(
  data: unknown,
): CreateServiceCategoryRequest {
  return createServiceCategoryRequestSchema.parse(data);
}

export function validateUpdateServiceCategoryRequest(
  data: unknown,
): UpdateServiceCategoryRequest {
  return updateServiceCategoryRequestSchema.parse(data);
}

export function validateQueryServiceCategoryParams(
  data: unknown,
): QueryServiceCategoryParams {
  return queryServiceCategorySchema.parse(data);
}
