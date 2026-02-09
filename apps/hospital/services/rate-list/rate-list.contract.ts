/**
 * Rate List Contract
 * Location: apps/hospital/services/rate-list/rate-list.contract.ts
 * Requirements: 9.4-9.11
 *
 * Defines schemas and types for Rate List domain.
 * Supports multi-tier pricing for India hospitals.
 */

import { z } from "zod";

// =============================================================================
// ENUMS
// =============================================================================

export const applicabilityEnum = z.enum([
  "general",
  "insurance",
  "corporate",
  "government",
  "vip",
]);
export type Applicability = z.infer<typeof applicabilityEnum>;

export const roomCategoryEnum = z.enum([
  "GENERAL",
  "SEMI_PRIVATE",
  "PRIVATE",
  "DELUXE",
  "SUPER_DELUXE",
  "ICU",
]);
export type RoomCategory = z.infer<typeof roomCategoryEnum>;

export const unitEnum = z.enum([
  "per_service",
  "per_day",
  "per_hour",
  "per_unit",
]);
export type Unit = z.infer<typeof unitEnum>;

// =============================================================================
// RATE LIST SCHEMAS
// =============================================================================

export const createRateListRequestSchema = z.object({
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
  applicableFor: z
    .array(applicabilityEnum)
    .min(1, "At least one applicability required"),
  roomCategory: roomCategoryEnum.optional().nullable(),
  priority: z.coerce.number().int().min(1).max(100).optional().default(1),
  effectiveFrom: z.coerce.date(),
  effectiveTo: z.coerce.date().optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

export const updateRateListRequestSchema = createRateListRequestSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  });

export const queryRateListSchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  isDefault: z.coerce.boolean().optional(),
  applicableFor: applicabilityEnum.optional(),
  roomCategory: roomCategoryEnum.optional(),
  effectiveDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(["name", "code", "priority", "effectiveFrom", "createdAt"])
    .default("priority"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

// =============================================================================
// RATE LIST ITEM SCHEMAS
// =============================================================================

export const createRateListItemRequestSchema = z.object({
  rateListId: z.string().cuid(),
  serviceName: z
    .string()
    .min(2, "Service name must be at least 2 characters")
    .max(200, "Service name must not exceed 200 characters")
    .trim(),
  serviceCode: z
    .string()
    .min(2, "Service code must be at least 2 characters")
    .max(50, "Service code must not exceed 50 characters")
    .toUpperCase()
    .trim(),
  categoryId: z.string().cuid().optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
  basePrice: z.coerce.number().min(0, "Base price must be non-negative"),
  // Multi-tier pricing
  generalPrice: z.coerce.number().min(0).optional().nullable(),
  semiPrivatePrice: z.coerce.number().min(0).optional().nullable(),
  privatePrice: z.coerce.number().min(0).optional().nullable(),
  deluxePrice: z.coerce.number().min(0).optional().nullable(),
  superDeluxePrice: z.coerce.number().min(0).optional().nullable(),
  icuPrice: z.coerce.number().min(0).optional().nullable(),
  // Unit and quantity
  unit: unitEnum.optional().default("per_service"),
  quantity: z.coerce.number().min(0).optional().default(1),
  // Tax
  isTaxable: z.boolean().optional().default(true),
  gstRate: z.coerce.number().min(0).max(28).optional().default(0),
  hsnCode: z
    .string()
    .regex(/^\d{4,8}$/)
    .optional()
    .nullable(),
});

export const updateRateListItemRequestSchema = createRateListItemRequestSchema
  .partial()
  .omit({ rateListId: true })
  .extend({
    isActive: z.boolean().optional(),
  });

export const queryRateListItemSchema = z.object({
  rateListId: z.string().cuid().optional(),
  search: z.string().optional(),
  categoryId: z.string().cuid().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(["serviceName", "serviceCode", "basePrice", "createdAt"])
    .default("serviceName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const rateListResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable(),
  applicableFor: z.array(z.string()),
  roomCategory: z.string().nullable(),
  priority: z.number(),
  effectiveFrom: z.date(),
  effectiveTo: z.date().nullable(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  itemCount: z.number(),
  approvedBy: z.string().nullable(),
  approvedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const rateListItemResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  rateListId: z.string(),
  serviceName: z.string(),
  serviceCode: z.string(),
  categoryId: z.string().nullable(),
  categoryName: z.string().nullable(),
  description: z.string().nullable(),
  basePrice: z.number(),
  generalPrice: z.number().nullable(),
  semiPrivatePrice: z.number().nullable(),
  privatePrice: z.number().nullable(),
  deluxePrice: z.number().nullable(),
  superDeluxePrice: z.number().nullable(),
  icuPrice: z.number().nullable(),
  unit: z.string(),
  quantity: z.number(),
  isTaxable: z.boolean(),
  gstRate: z.number(),
  hsnCode: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const rateListListResponseSchema = z.object({
  data: z.array(rateListResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

export const rateListItemListResponseSchema = z.object({
  data: z.array(rateListItemResponseSchema),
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

export type CreateRateListRequest = z.infer<typeof createRateListRequestSchema>;
export type UpdateRateListRequest = z.infer<typeof updateRateListRequestSchema>;
export type QueryRateListParams = z.infer<typeof queryRateListSchema>;
export type RateListResponse = z.infer<typeof rateListResponseSchema>;
export type RateListListResponse = z.infer<typeof rateListListResponseSchema>;

export type CreateRateListItemRequest = z.infer<
  typeof createRateListItemRequestSchema
>;
export type UpdateRateListItemRequest = z.infer<
  typeof updateRateListItemRequestSchema
>;
export type QueryRateListItemParams = z.infer<typeof queryRateListItemSchema>;
export type RateListItemResponse = z.infer<typeof rateListItemResponseSchema>;
export type RateListItemListResponse = z.infer<
  typeof rateListItemListResponseSchema
>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateCreateRateListRequest(
  data: unknown,
): CreateRateListRequest {
  return createRateListRequestSchema.parse(data);
}

export function validateUpdateRateListRequest(
  data: unknown,
): UpdateRateListRequest {
  return updateRateListRequestSchema.parse(data);
}

export function validateQueryRateListParams(
  data: unknown,
): QueryRateListParams {
  return queryRateListSchema.parse(data);
}

export function validateCreateRateListItemRequest(
  data: unknown,
): CreateRateListItemRequest {
  return createRateListItemRequestSchema.parse(data);
}

export function validateUpdateRateListItemRequest(
  data: unknown,
): UpdateRateListItemRequest {
  return updateRateListItemRequestSchema.parse(data);
}

export function validateQueryRateListItemParams(
  data: unknown,
): QueryRateListItemParams {
  return queryRateListItemSchema.parse(data);
}
