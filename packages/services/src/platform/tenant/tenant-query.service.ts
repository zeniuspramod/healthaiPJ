/**
 * Tenant Query Service
 *
 * Responsibility: Retrieve tenant records
 *
 * Business Rules:
 * - Supports filtering by status, type, search
 * - Supports pagination
 * - Returns tenant with details (counts, specialties)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { managementDb } from "@healthai/database";
import type { Tenant, TenantWithDetails, TenantFilters } from "./tenant-types";

/**
 * TenantQueryService
 *
 * Purpose: Handle tenant retrieval operations
 *
 * Responsibilities:
 * - Find tenants by ID
 * - Find tenants by subdomain
 * - List tenants with filters and pagination
 */
export class TenantQueryService {
  /**
   * Find tenant by ID
   *
   * @param id - Tenant ID
   * @returns Tenant with details or null
   */
  static async findById(id: string): Promise<TenantWithDetails | null> {
    return managementDb.tenant.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            childTenants: true,
          },
        },
        specialties: {
          include: {
            specialty: true,
          },
        },
      },
    });
  }

  /**
   * Find tenant by subdomain
   *
   * @param subdomain - Tenant subdomain
   * @returns Tenant or null
   */
  static async findBySubdomain(subdomain: string): Promise<Tenant | null> {
    return managementDb.tenant.findUnique({
      where: { subdomain },
    });
  }

  /**
   * Find multiple tenants with filters
   *
   * @param filters - Filter options
   * @returns Object with tenants array and total count
   */
  static async findMany(filters: TenantFilters = {}): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }> {
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 10;
    const skip = (page - 1) * pageSize;

    // Build where clause
    const where = this.buildWhereClause(filters);

    // Execute queries
    const [tenants, total] = await Promise.all([
      managementDb.tenant.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              childTenants: true,
            },
          },
        },
      }),
      managementDb.tenant.count({ where }),
    ]);

    return { tenants, total };
  }

  /**
   * Build where clause from filters
   *
   * @param filters - Filter options
   * @returns Prisma where clause
   */
  private static buildWhereClause(filters: TenantFilters): any {
    const where: any = {};

    // Search filter
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { domain: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Status filter
    if (filters.status) {
      where.status = filters.status;
    }

    // Type filter
    if (filters.type) {
      where.type = filters.type;
    }

    return where;
  }
}
