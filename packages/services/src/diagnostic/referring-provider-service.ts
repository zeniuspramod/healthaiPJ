import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input types for service methods
 */
export interface CreateReferringProviderInput {
  type?: "doctor" | "hospital" | "clinic";
  name: string;
  phone: string;
  email?: string;
  hospitalName?: string;
  address?: string;
  city?: string;
  state?: string;
  commissionType?: "percentage" | "fixed";
  commissionValue?: number;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  panNumber?: string;
}

export interface UpdateReferringProviderInput {
  type?: "doctor" | "hospital" | "clinic";
  name?: string;
  phone?: string;
  email?: string;
  hospitalName?: string;
  address?: string;
  city?: string;
  state?: string;
  commissionType?: "percentage" | "fixed";
  commissionValue?: number;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  panNumber?: string;
}

export interface ReferringProviderFilters {
  type?: string;
  isActive?: boolean;
  search?: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * ReferringProviderService
 *
 * Purpose: Manage referring providers (doctors, hospitals, clinics)
 *
 * Responsibilities:
 * - Provider CRUD operations
 * - Provider search and filtering
 * - Commission tracking
 * - Provider statistics
 *
 * Business Rules:
 * - Providers must be associated with a tenant
 * - Search requires minimum 3 characters
 * - Soft delete preferred (isActive flag)
 */
export class ReferringProviderService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get referring providers with optional filtering
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options including search query
   * @returns Array of referring providers
   *
   * Business Logic:
   * - If search query provided and >= 3 chars, performs name search with limited fields
   * - Otherwise returns full provider list with order counts
   * - Search returns: id, name, type, phone, hospitalName
   * - List returns: all fields plus order counts and totalReferrals
   *
   * Validations:
   * - Search query must be >= 3 characters to activate search mode
   * - Only returns active providers in search mode
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getReferringProviders(
    tenantId: string,
    filters: ReferringProviderFilters = {},
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Search mode: query provided and >= 3 characters
    if (filters.search && filters.search.length >= 3) {
      const providers = await db.referringProvider.findMany({
        where: {
          tenantId,
          isActive: true,
          name: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
          name: true,
          type: true,
          phone: true,
          hospitalName: true,
        },
        take: 10,
        orderBy: { name: "asc" },
      });

      return providers;
    }

    // List mode: return full details with counts
    const where: any = {
      tenantId,
    };

    // Apply optional filters
    if (filters.type !== undefined) {
      where.type = filters.type;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const providers = await db.referringProvider.findMany({
      where,
      include: {
        _count: {
          select: {
            orders: true,
            imagingOrders: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return providers.map((provider: any) => ({
      ...provider,
      totalReferrals: provider._count.orders + provider._count.imagingOrders,
    }));
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new referring provider
   *
   * @param tenantId - Tenant identifier
   * @param data - Provider data
   * @returns Created referring provider
   *
   * Business Logic:
   * - Associates provider with tenant
   * - Sets isActive to true by default
   * - Applies default values: type='doctor', commissionType='percentage', commissionValue=0
   *
   * Validations:
   * - name is required (enforced by database)
   * - phone is required (enforced by database)
   * - type must be 'doctor', 'hospital', or 'clinic'
   * - commissionType must be 'percentage' or 'fixed'
   *
   * Side Effects:
   * - Creates new provider record in database
   */
  static async createReferringProvider(
    tenantId: string,
    data: CreateReferringProviderInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Create provider with defaults applied for required fields
    const provider = await db.referringProvider.create({
      data: {
        tenantId,
        type: data.type ?? "doctor",
        name: data.name,
        phone: data.phone,
        email: data.email,
        hospitalName: data.hospitalName,
        address: data.address,
        city: data.city,
        state: data.state,
        commissionType: data.commissionType ?? "percentage",
        commissionValue: data.commissionValue ?? 0,
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode,
        panNumber: data.panNumber,
        isActive: true,
      },
    });

    return provider;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update an existing referring provider
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID to update
   * @param data - Update data (partial)
   * @returns Updated referring provider
   *
   * Business Logic:
   * - Verifies tenant ownership before update
   * - Applies only provided fields (partial update)
   * - Updates updatedAt timestamp automatically
   *
   * Validations:
   * - Provider must exist
   * - Provider must belong to tenant
   * - If type provided, must be 'doctor', 'hospital', or 'clinic'
   * - If commissionType provided, must be 'percentage' or 'fixed'
   *
   * Side Effects:
   * - Updates provider record in database
   */
  static async updateProvider(
    tenantId: string,
    providerId: string,
    data: UpdateReferringProviderInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify provider exists and belongs to tenant
    const existingProvider = await db.referringProvider.findFirst({
      where: {
        id: providerId,
        tenantId,
      },
    });

    if (!existingProvider) {
      throw new Error("Provider not found or access denied");
    }

    // Build update data object with only provided fields
    const updateData: any = {};

    if (data.type !== undefined) updateData.type = data.type;
    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.hospitalName !== undefined)
      updateData.hospitalName = data.hospitalName;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.commissionType !== undefined)
      updateData.commissionType = data.commissionType;
    if (data.commissionValue !== undefined)
      updateData.commissionValue = data.commissionValue;
    if (data.bankName !== undefined) updateData.bankName = data.bankName;
    if (data.accountNumber !== undefined)
      updateData.accountNumber = data.accountNumber;
    if (data.ifscCode !== undefined) updateData.ifscCode = data.ifscCode;
    if (data.panNumber !== undefined) updateData.panNumber = data.panNumber;

    // Update provider with provided fields
    const updatedProvider = await db.referringProvider.update({
      where: { id: providerId },
      data: updateData,
    });

    return updatedProvider;
  }

  // ==========================================================================
  // ADDITIONAL OPERATIONS
  // ==========================================================================

  /**
   * Get provider statistics
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID
   * @returns Provider with statistics
   */
  static async getProviderStats(tenantId: string, providerId: string) {
    // Get database client ONCE for all queries
    const { db } = await getDiagnosticTenantContext(tenantId);

    const provider = await db.referringProvider.findFirst({
      where: {
        id: providerId,
        tenantId,
      },
    });

    if (!provider) {
      throw new Error("Provider not found");
    }

    // Get lab orders count and revenue (reuse same db client)
    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
      select: {
        totalAmount: true,
        netAmount: true,
      },
    });

    // Get imaging orders count and revenue (reuse same db client)
    const imagingOrders = await db.imagingOrder.findMany({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
      select: {
        amount: true,
      },
    });

    // Calculate totals
    const totalLabOrders = labOrders.length;
    const totalImagingOrders = imagingOrders.length;
    const totalLabRevenue = labOrders.reduce(
      (sum, order) => sum + order.netAmount,
      0,
    );
    const totalImagingRevenue = imagingOrders.reduce(
      (sum, order) => sum + order.amount,
      0,
    );
    const totalRevenue = totalLabRevenue + totalImagingRevenue;

    // Get commission data from ledger (reuse same db client)
    const commissions = await db.commissionLedger.findMany({
      where: {
        tenantId,
        providerId,
      },
      select: {
        netPayable: true,
        status: true,
      },
    });

    // Separate commissions by status
    const totalCommissionPending = commissions
      .filter((c) => c.status === "pending")
      .reduce((sum, c) => sum + c.netPayable, 0);

    const totalCommissionPayable = commissions
      .filter((c) => c.status === "payable")
      .reduce((sum, c) => sum + c.netPayable, 0);

    const totalCommissionPaid = commissions
      .filter((c) => c.status === "paid")
      .reduce((sum, c) => sum + c.netPayable, 0);

    const stats = {
      totalReferrals: totalLabOrders + totalImagingOrders,
      totalLabOrders,
      totalImagingOrders,
      totalRevenue,
      totalLabRevenue,
      totalImagingRevenue,
      totalCommissionPending,
      totalCommissionPayable,
      totalCommissionPaid,
    };

    return { provider, stats };
  }

  /**
   * Get recent referrals for a provider
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID
   * @param page - Page number (1-based)
   * @param pageSize - Number of items per page
   * @returns Paginated list of recent referrals
   */
  static async getProviderReferrals(
    tenantId: string,
    providerId: string,
    page: number = 1,
    pageSize: number = 10,
  ) {
    // Get database client ONCE for all queries
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify provider exists and belongs to tenant
    const provider = await db.referringProvider.findFirst({
      where: {
        id: providerId,
        tenantId,
      },
    });

    if (!provider) {
      throw new Error("Provider not found");
    }

    const skip = (page - 1) * pageSize;

    // Get lab orders (reuse same db client)
    const labOrders = await db.labOrder.findMany({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: pageSize,
    });

    // Get imaging orders (reuse same db client)
    const imagingOrders = await db.imagingOrder.findMany({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: pageSize,
    });

    // Combine and sort by date
    const allReferrals = [
      ...labOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        patientName: `${order.patient.firstName} ${order.patient.lastName}`,
        mrn: order.patient.mrn,
        orderDate: order.createdAt,
        amount: order.netAmount,
        commissionAmount: this.calculateCommission(order.netAmount, provider),
        status: order.status,
        type: "lab" as const,
      })),
      ...imagingOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        patientName: `${order.patient.firstName} ${order.patient.lastName}`,
        mrn: order.patient.mrn,
        orderDate: order.createdAt,
        amount: order.amount,
        commissionAmount: this.calculateCommission(order.amount, provider),
        status: order.status,
        type: "imaging" as const,
      })),
    ]
      .sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime())
      .slice(0, pageSize);

    // Get total count for pagination (reuse same db client)
    const totalLabCount = await db.labOrder.count({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
    });

    const totalImagingCount = await db.imagingOrder.count({
      where: {
        tenantId,
        referringProviderId: providerId,
      },
    });

    const totalCount = totalLabCount + totalImagingCount;
    const totalPages = Math.ceil(totalCount / pageSize);

    return {
      referrals: allReferrals,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages,
      },
    };
  }

  /**
   * Calculate commission for an order amount
   *
   * @param amount - Order amount
   * @param provider - Provider with commission settings
   * @returns Commission amount
   */
  private static calculateCommission(amount: number, provider: any): number {
    if (provider.commissionType === "percentage") {
      return (amount * provider.commissionValue) / 100;
    } else {
      return provider.commissionValue;
    }
  }

  /**
   * Deactivate a referring provider (soft delete)
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID to deactivate
   * @returns Updated provider
   */
  static async deactivateProvider(tenantId: string, providerId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify provider exists and belongs to tenant
    const existingProvider = await db.referringProvider.findFirst({
      where: {
        id: providerId,
        tenantId,
      },
    });

    if (!existingProvider) {
      throw new Error("Provider not found or access denied");
    }

    // Soft delete by setting isActive to false
    const updatedProvider = await db.referringProvider.update({
      where: { id: providerId },
      data: { isActive: false },
    });

    return updatedProvider;
  }
}
