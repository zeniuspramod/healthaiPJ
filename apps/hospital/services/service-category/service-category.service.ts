/**
 * Service Category Service
 * Location: apps/hospital/services/service-category/service-category.service.ts
 * Requirements: 9.1-9.3, 12.1
 *
 * Business logic for Service Category.
 * Supports hierarchical categories with GST compliance.
 */

import { ServiceCategoryRepository } from "./service-category.repository";
import {
  categoryNotFoundError,
  parentCategoryNotFoundError,
  codeExistsError,
  hasChildrenError,
  hasItemsError,
  circularReferenceError,
  maxDepthExceededError,
} from "./service-category.errors";
import type {
  CreateServiceCategoryRequest,
  UpdateServiceCategoryRequest,
  QueryServiceCategoryParams,
  ServiceCategoryResponse,
  ServiceCategoryListResponse,
  ServiceCategoryTreeNode,
} from "./service-category.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

const MAX_CATEGORY_DEPTH = 4; // Maximum nesting level

// =============================================================================
// SERVICE CLASS
// =============================================================================

export class ServiceCategoryService {
  /**
   * Create a new service category
   * Requirements: 9.1, 9.2
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateServiceCategoryRequest,
  ): Promise<ServiceCategoryResponse> {
    // Check for duplicate code
    const codeExists = await ServiceCategoryRepository.codeExists(
      tenantId,
      data.code,
    );
    if (codeExists) {
      throw codeExistsError(data.code);
    }

    // Validate parent category if provided
    if (data.parentCategoryId) {
      const parent = await ServiceCategoryRepository.getById(
        tenantId,
        data.parentCategoryId,
      );
      if (!parent) {
        throw parentCategoryNotFoundError(data.parentCategoryId);
      }

      // Check max depth
      if (parent.level >= MAX_CATEGORY_DEPTH) {
        throw maxDepthExceededError(MAX_CATEGORY_DEPTH);
      }
    }

    return ServiceCategoryRepository.create(tenantId, data);
  }

  /**
   * Get service category by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<ServiceCategoryResponse> {
    const category = await ServiceCategoryRepository.getById(tenantId, id);
    if (!category) {
      throw categoryNotFoundError(id);
    }
    return category;
  }

  /**
   * List service categories with pagination
   * Requirements: 9.1
   */
  static async list(
    tenantId: string,
    params: QueryServiceCategoryParams,
  ): Promise<ServiceCategoryListResponse> {
    return ServiceCategoryRepository.list(tenantId, params);
  }

  /**
   * Get category tree (hierarchical structure)
   * Requirements: 9.2
   */
  static async getTree(tenantId: string): Promise<ServiceCategoryTreeNode[]> {
    return ServiceCategoryRepository.getTree(tenantId, true);
  }

  /**
   * Update service category
   * Requirements: 9.1, 9.2
   */
  static async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateServiceCategoryRequest,
  ): Promise<ServiceCategoryResponse> {
    // Verify category exists
    const existing = await ServiceCategoryRepository.getById(tenantId, id);
    if (!existing) {
      throw categoryNotFoundError(id);
    }

    // Check for duplicate code if changing
    if (data.code && data.code !== existing.code) {
      const codeExists = await ServiceCategoryRepository.codeExists(
        tenantId,
        data.code,
        id,
      );
      if (codeExists) {
        throw codeExistsError(data.code);
      }
    }

    // Validate parent category if changing
    if (
      data.parentCategoryId !== undefined &&
      data.parentCategoryId !== existing.parentCategoryId
    ) {
      if (data.parentCategoryId) {
        // Cannot set parent to self
        if (data.parentCategoryId === id) {
          throw circularReferenceError();
        }

        const parent = await ServiceCategoryRepository.getById(
          tenantId,
          data.parentCategoryId,
        );
        if (!parent) {
          throw parentCategoryNotFoundError(data.parentCategoryId);
        }

        // Check max depth
        if (parent.level >= MAX_CATEGORY_DEPTH) {
          throw maxDepthExceededError(MAX_CATEGORY_DEPTH);
        }

        // Check for circular reference (parent is not a descendant)
        const isDescendant = await this.isDescendant(
          tenantId,
          data.parentCategoryId,
          id,
        );
        if (isDescendant) {
          throw circularReferenceError();
        }
      }
    }

    return ServiceCategoryRepository.update(tenantId, id, data);
  }

  /**
   * Delete service category
   * Requirements: 9.1
   */
  static async delete(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    // Verify category exists
    const existing = await ServiceCategoryRepository.getById(tenantId, id);
    if (!existing) {
      throw categoryNotFoundError(id);
    }

    // Check for children
    const childCount = await ServiceCategoryRepository.getChildCount(
      tenantId,
      id,
    );
    if (childCount > 0) {
      throw hasChildrenError(id, childCount);
    }

    // Check for rate list items
    const itemCount = await ServiceCategoryRepository.getItemCount(
      tenantId,
      id,
    );
    if (itemCount > 0) {
      throw hasItemsError(id, itemCount);
    }

    await ServiceCategoryRepository.delete(tenantId, id);
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /**
   * Check if potentialDescendant is a descendant of ancestorId
   */
  private static async isDescendant(
    tenantId: string,
    potentialDescendant: string,
    ancestorId: string,
  ): Promise<boolean> {
    let currentId: string | null = potentialDescendant;

    while (currentId) {
      const category = await ServiceCategoryRepository.getById(
        tenantId,
        currentId,
      );
      if (!category) break;

      if (category.parentCategoryId === ancestorId) {
        return true;
      }

      currentId = category.parentCategoryId;
    }

    return false;
  }
}
