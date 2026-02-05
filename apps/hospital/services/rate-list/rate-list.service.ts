/**
 * Rate List Service
 * Location: apps/hospital/services/rate-list/rate-list.service.ts
 * Requirements: 9.4-9.11, 12.1
 *
 * Business logic for Rate List and Rate List Items.
 * Supports multi-tier pricing and effective date logic.
 */

import {
  RateListRepository,
  RateListItemRepository,
} from "./rate-list.repository";
import {
  rateListNotFoundError,
  rateListItemNotFoundError,
  rateListCodeExistsError,
  itemCodeExistsError,
  defaultRateListExistsError,
  hasItemsError,
  cannotDeactivateDefaultError,
  invalidDateRangeError,
} from "./rate-list.errors";
import type {
  CreateRateListRequest,
  UpdateRateListRequest,
  QueryRateListParams,
  RateListResponse,
  RateListListResponse,
  CreateRateListItemRequest,
  UpdateRateListItemRequest,
  QueryRateListItemParams,
  RateListItemResponse,
  RateListItemListResponse,
} from "./rate-list.contract";

// =============================================================================
// RATE LIST SERVICE
// =============================================================================

export class RateListService {
  /**
   * Create a new rate list
   * Requirements: 9.4, 9.9
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateRateListRequest,
  ): Promise<RateListResponse> {
    // Check for duplicate code
    const codeExists = await RateListRepository.codeExists(tenantId, data.code);
    if (codeExists) {
      throw rateListCodeExistsError(data.code);
    }

    // Validate date range
    if (data.effectiveTo && data.effectiveTo <= data.effectiveFrom) {
      throw invalidDateRangeError();
    }

    // Handle default rate list
    if (data.isDefault) {
      const currentDefault = await RateListRepository.getDefault(tenantId);
      if (currentDefault) {
        // Unset current default
        await RateListRepository.unsetDefault(tenantId);
      }
    }

    return RateListRepository.create(tenantId, userId, data);
  }

  /**
   * Get rate list by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<RateListResponse> {
    const rateList = await RateListRepository.getById(tenantId, id);
    if (!rateList) {
      throw rateListNotFoundError(id);
    }
    return rateList;
  }

  /**
   * List rate lists with pagination
   * Requirements: 9.4
   */
  static async list(
    tenantId: string,
    params: QueryRateListParams,
  ): Promise<RateListListResponse> {
    return RateListRepository.list(tenantId, params);
  }

  /**
   * Get default rate list
   * Requirements: 9.10
   */
  static async getDefault(tenantId: string): Promise<RateListResponse | null> {
    return RateListRepository.getDefault(tenantId);
  }

  /**
   * Update rate list
   * Requirements: 9.4, 9.9, 9.10
   */
  static async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateRateListRequest,
  ): Promise<RateListResponse> {
    // Verify rate list exists
    const existing = await RateListRepository.getById(tenantId, id);
    if (!existing) {
      throw rateListNotFoundError(id);
    }

    // Check for duplicate code if changing
    if (data.code && data.code !== existing.code) {
      const codeExists = await RateListRepository.codeExists(
        tenantId,
        data.code,
        id,
      );
      if (codeExists) {
        throw rateListCodeExistsError(data.code);
      }
    }

    // Validate date range
    const effectiveFrom = data.effectiveFrom || existing.effectiveFrom;
    const effectiveTo =
      data.effectiveTo !== undefined ? data.effectiveTo : existing.effectiveTo;
    if (effectiveTo && effectiveTo <= effectiveFrom) {
      throw invalidDateRangeError();
    }

    // Handle default rate list changes
    if (data.isDefault === true && !existing.isDefault) {
      await RateListRepository.unsetDefault(tenantId);
    }

    // Prevent deactivating default rate list
    if (data.isActive === false && existing.isDefault) {
      throw cannotDeactivateDefaultError();
    }

    return RateListRepository.update(tenantId, id, data);
  }

  /**
   * Delete rate list
   * Requirements: 9.4
   */
  static async delete(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    // Verify rate list exists
    const existing = await RateListRepository.getById(tenantId, id);
    if (!existing) {
      throw rateListNotFoundError(id);
    }

    // Check for items
    const itemCount = await RateListRepository.getItemCount(tenantId, id);
    if (itemCount > 0) {
      throw hasItemsError(id, itemCount);
    }

    await RateListRepository.delete(tenantId, id);
  }

  /**
   * Set rate list as default
   * Requirements: 9.10
   */
  static async setAsDefault(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<RateListResponse> {
    // Verify rate list exists
    const existing = await RateListRepository.getById(tenantId, id);
    if (!existing) {
      throw rateListNotFoundError(id);
    }

    // Unset current default
    await RateListRepository.unsetDefault(tenantId);

    // Set new default
    return RateListRepository.update(tenantId, id, { isDefault: true });
  }

  // =========================================================================
  // ITEM CONVENIENCE METHODS (delegates to RateListItemService)
  // =========================================================================

  /**
   * List items for a rate list
   */
  static async listItems(
    tenantId: string,
    params: QueryRateListItemParams,
  ): Promise<RateListItemListResponse> {
    return RateListItemService.list(tenantId, params);
  }

  /**
   * Get item by ID
   */
  static async getItemById(
    tenantId: string,
    id: string,
  ): Promise<RateListItemResponse> {
    return RateListItemService.getById(tenantId, id);
  }

  /**
   * Create a new item
   */
  static async createItem(
    tenantId: string,
    userId: string,
    data: CreateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    return RateListItemService.create(tenantId, userId, data);
  }

  /**
   * Update an item
   */
  static async updateItem(
    tenantId: string,
    id: string,
    userId: string,
    data: UpdateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    return RateListItemService.update(tenantId, userId, id, data);
  }

  /**
   * Delete an item
   */
  static async deleteItem(
    tenantId: string,
    id: string,
    userId: string,
  ): Promise<void> {
    return RateListItemService.delete(tenantId, userId, id);
  }
}

// =============================================================================
// RATE LIST ITEM SERVICE
// =============================================================================

export class RateListItemService {
  /**
   * Create a new rate list item
   * Requirements: 9.6, 9.7
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    // Verify rate list exists
    const rateList = await RateListRepository.getById(
      tenantId,
      data.rateListId,
    );
    if (!rateList) {
      throw rateListNotFoundError(data.rateListId);
    }

    // Check for duplicate service code in rate list
    const codeExists = await RateListItemRepository.serviceCodeExists(
      tenantId,
      data.rateListId,
      data.serviceCode,
    );
    if (codeExists) {
      throw itemCodeExistsError(data.serviceCode, data.rateListId);
    }

    return RateListItemRepository.create(tenantId, data);
  }

  /**
   * Get rate list item by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<RateListItemResponse> {
    const item = await RateListItemRepository.getById(tenantId, id);
    if (!item) {
      throw rateListItemNotFoundError(id);
    }
    return item;
  }

  /**
   * List rate list items with pagination
   * Requirements: 9.6
   */
  static async list(
    tenantId: string,
    params: QueryRateListItemParams,
  ): Promise<RateListItemListResponse> {
    return RateListItemRepository.list(tenantId, params);
  }

  /**
   * Update rate list item
   * Requirements: 9.6, 9.7
   */
  static async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    // Verify item exists
    const existing = await RateListItemRepository.getById(tenantId, id);
    if (!existing) {
      throw rateListItemNotFoundError(id);
    }

    // Check for duplicate service code if changing
    if (data.serviceCode && data.serviceCode !== existing.serviceCode) {
      const codeExists = await RateListItemRepository.serviceCodeExists(
        tenantId,
        existing.rateListId,
        data.serviceCode,
        id,
      );
      if (codeExists) {
        throw itemCodeExistsError(data.serviceCode, existing.rateListId);
      }
    }

    return RateListItemRepository.update(tenantId, id, data);
  }

  /**
   * Delete rate list item
   * Requirements: 9.6
   */
  static async delete(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    // Verify item exists
    const existing = await RateListItemRepository.getById(tenantId, id);
    if (!existing) {
      throw rateListItemNotFoundError(id);
    }

    await RateListItemRepository.delete(tenantId, id);
  }

  /**
   * Get price for a specific room category
   * Requirements: 9.7
   */
  static getPriceForRoomCategory(
    item: RateListItemResponse,
    roomCategory: string,
  ): number {
    switch (roomCategory) {
      case "GENERAL":
        return item.generalPrice ?? item.basePrice;
      case "SEMI_PRIVATE":
        return item.semiPrivatePrice ?? item.basePrice;
      case "PRIVATE":
        return item.privatePrice ?? item.basePrice;
      case "DELUXE":
        return item.deluxePrice ?? item.basePrice;
      case "SUPER_DELUXE":
        return item.superDeluxePrice ?? item.basePrice;
      case "ICU":
        return item.icuPrice ?? item.basePrice;
      default:
        return item.basePrice;
    }
  }
}
