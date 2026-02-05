/**
 * Service Category Errors
 * Location: apps/hospital/services/service-category/service-category.errors.ts
 * Requirements: 9.1-9.3
 *
 * Domain-specific error codes and error class for Service Category.
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const ServiceCategoryErrorCodes = {
  // Not Found Errors
  NF_NOT_FOUND: "HOSP_SVC_CAT_NF_NOT_FOUND",
  NF_PARENT_NOT_FOUND: "HOSP_SVC_CAT_NF_PARENT_NOT_FOUND",

  // Validation Errors
  VAL_INVALID_HSN: "HOSP_SVC_CAT_VAL_INVALID_HSN",
  VAL_INVALID_GST_RATE: "HOSP_SVC_CAT_VAL_INVALID_GST_RATE",
  VAL_CIRCULAR_REFERENCE: "HOSP_SVC_CAT_VAL_CIRCULAR_REFERENCE",

  // Conflict Errors
  CONFLICT_CODE_EXISTS: "HOSP_SVC_CAT_CONFLICT_CODE_EXISTS",

  // Business Logic Errors
  BL_HAS_CHILDREN: "HOSP_SVC_CAT_BL_HAS_CHILDREN",
  BL_HAS_ITEMS: "HOSP_SVC_CAT_BL_HAS_ITEMS",
  BL_MAX_DEPTH_EXCEEDED: "HOSP_SVC_CAT_BL_MAX_DEPTH_EXCEEDED",

  // System Errors
  SYS_DATABASE_ERROR: "HOSP_SVC_CAT_SYS_DATABASE_ERROR",
} as const;

export type ServiceCategoryErrorCode =
  (typeof ServiceCategoryErrorCodes)[keyof typeof ServiceCategoryErrorCodes];

// =============================================================================
// ERROR CLASS
// =============================================================================

export class ServiceCategoryError extends Error {
  public readonly code: ServiceCategoryErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ServiceCategoryErrorCode,
    message: string,
    statusCode: number = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ServiceCategoryError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ServiceCategoryError.prototype);
  }

  toResponse() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

// =============================================================================
// TYPE GUARD
// =============================================================================

export function isServiceCategoryError(
  error: unknown,
): error is ServiceCategoryError {
  return error instanceof ServiceCategoryError;
}

// =============================================================================
// ERROR FACTORY FUNCTIONS
// =============================================================================

export function categoryNotFoundError(id: string): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.NF_NOT_FOUND,
    "Service category not found",
    404,
    { categoryId: id },
  );
}

export function parentCategoryNotFoundError(
  parentId: string,
): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.NF_PARENT_NOT_FOUND,
    "Parent category not found",
    404,
    { parentCategoryId: parentId },
  );
}

export function codeExistsError(code: string): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.CONFLICT_CODE_EXISTS,
    `Service category with code "${code}" already exists`,
    409,
    { code },
  );
}

export function hasChildrenError(
  id: string,
  childCount: number,
): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.BL_HAS_CHILDREN,
    `Cannot delete category with ${childCount} sub-categories. Delete or move sub-categories first.`,
    400,
    { categoryId: id, childCount },
  );
}

export function hasItemsError(
  id: string,
  itemCount: number,
): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.BL_HAS_ITEMS,
    `Cannot delete category with ${itemCount} rate list items. Remove items first.`,
    400,
    { categoryId: id, itemCount },
  );
}

export function circularReferenceError(): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.VAL_CIRCULAR_REFERENCE,
    "Cannot set parent category to itself or its descendants",
    400,
  );
}

export function maxDepthExceededError(maxDepth: number): ServiceCategoryError {
  return new ServiceCategoryError(
    ServiceCategoryErrorCodes.BL_MAX_DEPTH_EXCEEDED,
    `Maximum category depth of ${maxDepth} exceeded`,
    400,
    { maxDepth },
  );
}
