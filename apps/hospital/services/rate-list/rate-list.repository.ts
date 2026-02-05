/**
 * Rate List Repository
 * Location: apps/hospital/services/rate-list/rate-list.repository.ts
 * Requirements: 9.4-9.11
 *
 * Data access layer for Rate List and Rate List Items.
 * All queries enforce tenant isolation.
 */

import { getHospitalTenantContext } from "@healthai/database";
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
// RATE LIST REPOSITORY
// =============================================================================

export class RateListRepository {
  /**
   * Create a new rate list
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateRateListRequest,
  ): Promise<RateListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const rateList = await db.rateList.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        description: data.description,
        applicableFor: data.applicableFor,
        roomCategory: data.roomCategory,
        priority: data.priority,
        effectiveFrom: data.effectiveFrom,
        effectiveTo: data.effectiveTo,
        isDefault: data.isDefault,
        createdBy: userId,
      },
      include: {
        _count: { select: { items: true } },
      },
    });

    return this.mapToResponse(rateList);
  }

  /**
   * Get rate list by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<RateListResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const rateList = await db.rateList.findFirst({
      where: { id, tenantId },
      include: {
        _count: { select: { items: true } },
      },
    });

    if (!rateList) return null;

    return this.mapToResponse(rateList);
  }

  /**
   * List rate lists with pagination
   */
  static async list(
    tenantId: string,
    params: QueryRateListParams,
  ): Promise<RateListListResponse> {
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
      ...(params.isDefault !== undefined && { isDefault: params.isDefault }),
      ...(params.applicableFor && {
        applicableFor: { has: params.applicableFor },
      }),
      ...(params.roomCategory && { roomCategory: params.roomCategory }),
      ...(params.effectiveDate && {
        effectiveFrom: { lte: params.effectiveDate },
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: params.effectiveDate } },
        ],
      }),
    };

    const [rateLists, total] = await Promise.all([
      db.rateList.findMany({
        where,
        include: {
          _count: { select: { items: true } },
        },
        orderBy: { [params.sortBy]: params.sortOrder },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      db.rateList.count({ where }),
    ]);

    const totalPages = Math.ceil(total / params.pageSize);

    return {
      data: rateLists.map((r) => this.mapToResponse(r)),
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
   * Update rate list
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateRateListRequest,
  ): Promise<RateListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const rateList = await db.rateList.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        _count: { select: { items: true } },
      },
    });

    return this.mapToResponse(rateList);
  }

  /**
   * Delete rate list
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    await db.rateList.delete({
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

    const existing = await db.rateList.findFirst({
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
   * Get item count
   */
  static async getItemCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);

    return db.rateListItem.count({
      where: { tenantId, rateListId: id },
    });
  }

  /**
   * Get current default rate list
   */
  static async getDefault(tenantId: string): Promise<RateListResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const rateList = await db.rateList.findFirst({
      where: { tenantId, isDefault: true, isActive: true },
      include: {
        _count: { select: { items: true } },
      },
    });

    if (!rateList) return null;

    return this.mapToResponse(rateList);
  }

  /**
   * Unset current default
   */
  static async unsetDefault(tenantId: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    await db.rateList.updateMany({
      where: { tenantId, isDefault: true },
      data: { isDefault: false },
    });
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  private static mapToResponse(rateList: {
    id: string;
    tenantId: string;
    name: string;
    code: string;
    description: string | null;
    applicableFor: string[];
    roomCategory: string | null;
    priority: number;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    isDefault: boolean;
    isActive: boolean;
    approvedBy: string | null;
    approvedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    _count: { items: number };
  }): RateListResponse {
    return {
      id: rateList.id,
      tenantId: rateList.tenantId,
      name: rateList.name,
      code: rateList.code,
      description: rateList.description,
      applicableFor: rateList.applicableFor,
      roomCategory: rateList.roomCategory,
      priority: rateList.priority,
      effectiveFrom: rateList.effectiveFrom,
      effectiveTo: rateList.effectiveTo,
      isDefault: rateList.isDefault,
      isActive: rateList.isActive,
      itemCount: rateList._count.items,
      approvedBy: rateList.approvedBy,
      approvedAt: rateList.approvedAt,
      createdAt: rateList.createdAt,
      updatedAt: rateList.updatedAt,
    };
  }
}

// =============================================================================
// RATE LIST ITEM REPOSITORY
// =============================================================================

export class RateListItemRepository {
  /**
   * Create a new rate list item
   */
  static async create(
    tenantId: string,
    data: CreateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const item = await db.rateListItem.create({
      data: {
        tenantId,
        rateListId: data.rateListId,
        serviceName: data.serviceName,
        serviceCode: data.serviceCode,
        categoryId: data.categoryId,
        description: data.description,
        basePrice: data.basePrice,
        generalPrice: data.generalPrice,
        semiPrivatePrice: data.semiPrivatePrice,
        privatePrice: data.privatePrice,
        deluxePrice: data.deluxePrice,
        superDeluxePrice: data.superDeluxePrice,
        icuPrice: data.icuPrice,
        unit: data.unit,
        quantity: data.quantity,
        isTaxable: data.isTaxable,
        gstRate: data.gstRate,
        hsnCode: data.hsnCode,
      },
      include: {
        category: { select: { name: true } },
      },
    });

    return this.mapToResponse(item);
  }

  /**
   * Get rate list item by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<RateListItemResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const item = await db.rateListItem.findFirst({
      where: { id, tenantId },
      include: {
        category: { select: { name: true } },
      },
    });

    if (!item) return null;

    return this.mapToResponse(item);
  }

  /**
   * List rate list items with pagination
   */
  static async list(
    tenantId: string,
    params: QueryRateListItemParams,
  ): Promise<RateListItemListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const where = {
      tenantId,
      ...(params.rateListId && { rateListId: params.rateListId }),
      ...(params.search && {
        OR: [
          {
            serviceName: {
              contains: params.search,
              mode: "insensitive" as const,
            },
          },
          {
            serviceCode: {
              contains: params.search,
              mode: "insensitive" as const,
            },
          },
        ],
      }),
      ...(params.categoryId && { categoryId: params.categoryId }),
      ...(params.isActive !== undefined && { isActive: params.isActive }),
    };

    const [items, total] = await Promise.all([
      db.rateListItem.findMany({
        where,
        include: {
          category: { select: { name: true } },
        },
        orderBy: { [params.sortBy]: params.sortOrder },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      db.rateListItem.count({ where }),
    ]);

    const totalPages = Math.ceil(total / params.pageSize);

    return {
      data: items.map((i) => this.mapToResponse(i)),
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
   * Update rate list item
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateRateListItemRequest,
  ): Promise<RateListItemResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const item = await db.rateListItem.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        category: { select: { name: true } },
      },
    });

    return this.mapToResponse(item);
  }

  /**
   * Delete rate list item
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    await db.rateListItem.delete({
      where: { id },
    });
  }

  /**
   * Check if service code exists in rate list
   */
  static async serviceCodeExists(
    tenantId: string,
    rateListId: string,
    serviceCode: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);

    const existing = await db.rateListItem.findFirst({
      where: {
        tenantId,
        rateListId,
        serviceCode,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true },
    });

    return !!existing;
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  private static mapToResponse(item: {
    id: string;
    tenantId: string;
    rateListId: string;
    serviceName: string;
    serviceCode: string;
    categoryId: string | null;
    category?: { name: string } | null;
    description: string | null;
    basePrice: number;
    generalPrice: number | null;
    semiPrivatePrice: number | null;
    privatePrice: number | null;
    deluxePrice: number | null;
    superDeluxePrice: number | null;
    icuPrice: number | null;
    unit: string;
    quantity: number;
    isTaxable: boolean;
    gstRate: number;
    hsnCode: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): RateListItemResponse {
    return {
      id: item.id,
      tenantId: item.tenantId,
      rateListId: item.rateListId,
      serviceName: item.serviceName,
      serviceCode: item.serviceCode,
      categoryId: item.categoryId,
      categoryName: item.category?.name || null,
      description: item.description,
      basePrice: item.basePrice,
      generalPrice: item.generalPrice,
      semiPrivatePrice: item.semiPrivatePrice,
      privatePrice: item.privatePrice,
      deluxePrice: item.deluxePrice,
      superDeluxePrice: item.superDeluxePrice,
      icuPrice: item.icuPrice,
      unit: item.unit,
      quantity: item.quantity,
      isTaxable: item.isTaxable,
      gstRate: item.gstRate,
      hsnCode: item.hsnCode,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
}
