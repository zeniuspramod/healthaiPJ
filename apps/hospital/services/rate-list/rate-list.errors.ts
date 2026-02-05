/**
 * Rate List Errors
 * Location: apps/hospital/services/rate-list/rate-list.errors.ts
 * Requirements: 9.4-9.11
 *
 * Domain-specific error codes and error class for Rate List.
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const RateListErrorCodes = {
  // Not Found Errors
  NF_NOT_FOUND: "HOSP_RATE_LIST_NF_NOT_FOUND",
  NF_ITEM_NOT_FOUND: "HOSP_RATE_LIST_NF_ITEM_NOT_FOUND",
  NF_CATEGORY_NOT_FOUND: "HOSP_RATE_LIST_NF_CATEGORY_NOT_FOUND",

  // Validation Errors
  VAL_INVALID_DATE_RANGE: "HOSP_RATE_LIST_VAL_INVALID_DATE_RANGE",
  VAL_INVALID_PRICE: "HOSP_RATE_LIST_VAL_INVALID_PRICE",

  // Conflict Errors
  CONFLICT_CODE_EXISTS: "HOSP_RATE_LIST_CONFLICT_CODE_EXISTS",
  CONFLICT_ITEM_CODE_EXISTS: "HOSP_RATE_LIST_CONFLICT_ITEM_CODE_EXISTS",
  CONFLICT_DEFAULT_EXISTS: "HOSP_RATE_LIST_CONFLICT_DEFAULT_EXISTS",

  // Business Logic Errors
  BL_HAS_ITEMS: "HOSP_RATE_LIST_BL_HAS_ITEMS",
  BL_CANNOT_DEACTIVATE_DEFAULT: "HOSP_RATE_LIST_BL_CANNOT_DEACTIVATE_DEFAULT",
  BL_OVERLAPPING_DATES: "HOSP_RATE_LIST_BL_OVERLAPPING_DATES",

  // System Errors
  SYS_DATABASE_ERROR: "HOSP_RATE_LIST_SYS_DATABASE_ERROR",
} as const;

export type RateListErrorCode =
  (typeof RateListErrorCodes)[keyof typeof RateListErrorCodes];

// =============================================================================
// ERROR CLASS
// =============================================================================

export class RateListError extends Error {
  public readonly code: RateListErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: RateListErrorCode,
    message: string,
    statusCode: number = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "RateListError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, RateListError.prototype);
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

export function isRateListError(error: unknown): error is RateListError {
  return error instanceof RateListError;
}

// =============================================================================
// ERROR FACTORY FUNCTIONS
// =============================================================================

export function rateListNotFoundError(id: string): RateListError {
  return new RateListError(
    RateListErrorCodes.NF_NOT_FOUND,
    "Rate list not found",
    404,
    { rateListId: id },
  );
}

export function rateListItemNotFoundError(id: string): RateListError {
  return new RateListError(
    RateListErrorCodes.NF_ITEM_NOT_FOUND,
    "Rate list item not found",
    404,
    { itemId: id },
  );
}

export function rateListCodeExistsError(code: string): RateListError {
  return new RateListError(
    RateListErrorCodes.CONFLICT_CODE_EXISTS,
    `Rate list with code "${code}" already exists`,
    409,
    { code },
  );
}

export function itemCodeExistsError(
  serviceCode: string,
  rateListId: string,
): RateListError {
  return new RateListError(
    RateListErrorCodes.CONFLICT_ITEM_CODE_EXISTS,
    `Service with code "${serviceCode}" already exists in this rate list`,
    409,
    { serviceCode, rateListId },
  );
}

export function defaultRateListExistsError(): RateListError {
  return new RateListError(
    RateListErrorCodes.CONFLICT_DEFAULT_EXISTS,
    "A default rate list already exists. Unset the current default first.",
    409,
  );
}

export function hasItemsError(id: string, itemCount: number): RateListError {
  return new RateListError(
    RateListErrorCodes.BL_HAS_ITEMS,
    `Cannot delete rate list with ${itemCount} items. Remove items first.`,
    400,
    { rateListId: id, itemCount },
  );
}

export function cannotDeactivateDefaultError(): RateListError {
  return new RateListError(
    RateListErrorCodes.BL_CANNOT_DEACTIVATE_DEFAULT,
    "Cannot deactivate the default rate list. Set another rate list as default first.",
    400,
  );
}

export function invalidDateRangeError(): RateListError {
  return new RateListError(
    RateListErrorCodes.VAL_INVALID_DATE_RANGE,
    "Effective end date must be after effective start date",
    400,
  );
}
