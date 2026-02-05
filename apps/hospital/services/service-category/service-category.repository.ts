/**
 * Service Category Repository
 * Location: apps/hospital/services/service-category/service-category.repository.ts
 * Requirements: 9.1-9.3
 *
 * Data access layer for Service Category.
 * All queries enforce tenant isolation.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateServiceCategoryRequest,
  UpdateServiceCategoryRequest,
  QueryServiceCategoryParams,
  ServiceCategoryResponse,
  ServiceCategoryListResponse,
  ServiceCategoryTreeNode,
} from "./service-category.contract";

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

export class ServiceCategoryRepository {
  /**
   * Create a new service category
   */
  static async create(
    tenantId: string,
    data: CreateServiceCategoryRequest,
  ): Promise<ServiceCategoryResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    // Calculate level based on parent
    let level = 1;
    if (data.parentCategoryId) {
      const parent = await db.serviceCategory.findUnique({
        where: { id: data.parentCategoryId },
        select: { level: true },
      });
      if (parent) {
        level = parent.level + 1;
      }
    }

    const category = await db.serviceCategory.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        description: data.description,
        parentCategoryId: data.parentCategoryId,
        level,
        hsnCode: data.hsnCode,
        gstRate: data.gstRate,
        isTaxable: data.isTaxable,
        taxCategory: data.taxCategory,
      },
      include: {
        parentCategory: { select: { name: true } },
        _count: { select: { subCategories: true, rateListItems: true } },
      },
    });

    return this.mapToResponse(category);
  }

  /**
   * Get service category by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<ServiceCategoryResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const category = await db.serviceCategory.findFirst({
      where: { id, tenantId },
      include: {
        parentCategory: { select: { name: true } },
        _count: { select: { subCategories: true, rateListItems: true } },
      },
    });

    if (!category) return null;

    return this.mapToResponse(category);
  }

  /**
   * List service categories with pagination and filtering
   */
  static async list(
    tenantId: string,
    params: QueryServiceCategoryParams,
  ): Promise<ServiceCategoryListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const where = {
      tenantId,
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: "insensitive" as const } },
          { code: { contains: params.search, mode: "insensitive" as const } },
        ],
      }),
      ...(params.isActive !== undefined && { isActive: params.isActive }),
      ...(params.parentCategoryId !== undefined && {
        parentCategoryId: params.parentCategoryId,
      }),
      ...(params.level !== undefined && { level: params.level }),
    };

    const [categories, total] = await Promise.all([
      db.serviceCategory.findMany({
        where,
        include: {
          parentCategory: { select: { name: true } },
          _count: { select: { subCategories: true, rateListItems: true } },
        },
        orderBy: { [params.sortBy]: params.sortOrder },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      db.serviceCategory.count({ where }),
    ]);

    const totalPages = Math.ceil(total / params.pageSize);

    return {
      data: categories.map((c) => this.mapToResponse(c)),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages,
        hasNext: params.page < totalPages,
        hasPrevious: params.page > 1,
      },
    };
  }

  /**
   * Get category tree (hierarchical structure)
   */
  static async getTree(
    tenantId: string,
    rootOnly: boolean = true,
  ): Promise<ServiceCategoryTreeNode[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const categories = await db.serviceCategory.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(rootOnly && { parentCategoryId: null }),
      },
      include: {
        subCategories: {
          where: { isActive: true },
          include: {
            subCategories: {
              where: { isActive: true },
              include: {
                subCategories: { where: { isActive: true } },
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return categories.map((c) => this.mapToTreeNode(c));
  }

  /**
   * Update service category
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateServiceCategoryRequest,
  ): Promise<ServiceCategoryResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    // Calculate new level if parent changed
    let level: number | undefined;
    if (data.parentCategoryId !== undefined) {
      if (data.parentCategoryId === null) {
        level = 1;
      } else {
        const parent = await db.serviceCategory.findUnique({
          where: { id: data.parentCategoryId },
          select: { level: true },
        });
        if (parent) {
          level = parent.level + 1;
        }
      }
    }

    const category = await db.serviceCategory.update({
      where: { id },
      data: {
        ...data,
        ...(level !== undefined && { level }),
        updatedAt: new Date(),
      },
      include: {
        parentCategory: { select: { name: true } },
        _count: { select: { subCategories: true, rateListItems: true } },
      },
    });

    return this.mapToResponse(category);
  }

  /**
   * Delete service category
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    await db.serviceCategory.delete({
      where: { id },
    });
  }

  /**
   * Check if code exists
   */
  static async codeExists(
    tenantId: string,
    code: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);

    const existing = await db.serviceCategory.findFirst({
      where: {
        tenantId,
        code,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true },
    });

    return !!existing;
  }

  /**
   * Get child count
   */
  static async getChildCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);

    return db.serviceCategory.count({
      where: { tenantId, parentCategoryId: id },
    });
  }

  /**
   * Get item count
   */
  static async getItemCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);

    return db.rateListItem.count({
      where: { tenantId, categoryId: id },
    });
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  private static mapToResponse(category: {
    id: string;
    tenantId: string;
    name: string;
    code: string;
    description: string | null;
    parentCategoryId: string | null;
    parentCategory?: { name: string } | null;
    level: number;
    hsnCode: string | null;
    gstRate: number;
    isTaxable: boolean;
    taxCategory: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count: { subCategories: number; rateListItems: number };
  }): ServiceCategoryResponse {
    return {
      id: category.id,
      tenantId: category.tenantId,
      name: category.name,
      code: category.code,
      description: category.description,
      parentCategoryId: category.parentCategoryId,
      parentCategoryName: category.parentCategory?.name || null,
      level: category.level,
      hsnCode: category.hsnCode,
      gstRate: category.gstRate,
      isTaxable: category.isTaxable,
      taxCategory: category.taxCategory,
      isActive: category.isActive,
      childCount: category._count.subCategories,
      itemCount: category._count.rateListItems,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  private static mapToTreeNode(category: {
    id: string;
    name: string;
    code: string;
    level: number;
    isActive: boolean;
    subCategories?: Array<{
      id: string;
      name: string;
      code: string;
      level: number;
      isActive: boolean;
      subCategories?: Array<{
        id: string;
        name: string;
        code: string;
        level: number;
        isActive: boolean;
        subCategories?: Array<{
          id: string;
          name: string;
          code: string;
          level: number;
          isActive: boolean;
        }>;
      }>;
    }>;
  }): ServiceCategoryTreeNode {
    return {
      id: category.id,
      name: category.name,
      code: category.code,
      level: category.level,
      isActive: category.isActive,
      children: category.subCategories?.map((c) => this.mapToTreeNode(c)) || [],
    };
  }
}
