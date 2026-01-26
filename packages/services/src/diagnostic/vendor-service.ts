import {
  getDiagnosticTenantContext,
  DiagnosticTypes,
} from "@healthai/database";

type Vendor = DiagnosticTypes.Vendor;

/**
 * Vendor data for creation
 */
export interface CreateVendorData {
  name: string;
  code: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
  creditDays?: number;
  paymentTerms?: string;
}

/**
 * Vendor Service
 *
 * Handles all vendor-related business logic and database operations.
 * Follows service layer pattern (ADR-001).
 *
 * @example
 * ```typescript
 * const vendors = await VendorService.findMany(tenantId)
 * ```
 */
export class VendorService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find all vendors
   *
   * @param tenantId - Tenant ID
   * @param filter - Optional filter object (e.g., { isActive: true })
   * @returns Array of vendors
   */
  static async findMany(
    tenantId: string,
    filter: { isActive?: boolean } = {},
  ): Promise<Vendor[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.vendor.findMany({
      where: {
        tenantId,
        ...filter,
      },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Find vendor by ID
   *
   * @param tenantId - Tenant ID
   * @param id - Vendor ID
   * @returns Vendor or null
   */
  static async findById(tenantId: string, id: string): Promise<Vendor | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.vendor.findFirst({
      where: { id, tenantId },
    });
  }

  /**
   * Find vendor by ID with related data
   *
   * @param tenantId - Tenant ID
   * @param id - Vendor ID
   * @returns Vendor with purchase orders and inventory items
   */
  static async findByIdWithRelations(
    tenantId: string,
    id: string,
  ): Promise<
    | (Vendor & {
        purchaseOrders: any[];
        inventoryItems: any[];
      })
    | null
  > {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.vendor.findFirst({
      where: { id, tenantId },
      include: {
        purchaseOrders: {
          orderBy: { orderDate: "desc" },
          take: 10, // Latest 10 POs
          select: {
            id: true,
            poNumber: true,
            orderDate: true,
            total: true,
            status: true,
          },
        },
        inventoryItems: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            sku: true,
            category: true,
            currentStock: true,
            unit: true,
          },
        },
      },
    });
  }

  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create vendor
   *
   * @param tenantId - Tenant ID
   * @param data - Vendor data
   * @returns Created vendor
   *
   * Business Logic:
   * - Validates vendor code uniqueness
   * - Validates GST number format (if provided)
   * - Validates PAN number format (if provided)
   * - Validates phone number format (if provided)
   * - Validates pincode format (if provided)
   */
  static async create(
    tenantId: string,
    data: CreateVendorData,
  ): Promise<Vendor> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Business logic: Validate vendor code uniqueness
    const existing = await db.vendor.findFirst({
      where: { tenantId, code: data.code },
    });

    if (existing) {
      throw new Error(`Vendor code '${data.code}' already exists`);
    }

    // Business logic: Validate GST number format (if provided)
    if (data.gstNumber && !this.isValidGSTNumber(data.gstNumber)) {
      throw new Error(
        "Invalid GST number format. Must be 15 characters (e.g., 22AAAAA0000A1Z5)",
      );
    }

    // Business logic: Validate PAN number format (if provided)
    if (data.panNumber && !this.isValidPANNumber(data.panNumber)) {
      throw new Error(
        "Invalid PAN number format. Must be 10 characters (e.g., AAAAA0000A)",
      );
    }

    // Business logic: Validate phone number (if provided)
    if (data.phone && !this.isValidIndianPhone(data.phone)) {
      throw new Error("Invalid phone number. Must be 10 digits");
    }

    // Business logic: Validate pincode (if provided)
    if (data.pincode && !this.isValidPincode(data.pincode)) {
      throw new Error("Invalid pincode. Must be 6 digits");
    }

    return db.vendor.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone,
        address: data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        gstNumber: data.gstNumber,
        panNumber: data.panNumber,
        creditDays: data.creditDays || 0,
        paymentTerms: data.paymentTerms,
      },
    });
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update vendor
   *
   * @param tenantId - Tenant ID
   * @param id - Vendor ID
   * @param data - Partial vendor data
   * @returns Updated vendor
   *
   * Business Logic:
   * - Verifies vendor exists
   * - Validates GST number format (if provided)
   * - Validates PAN number format (if provided)
   * - Validates phone number format (if provided)
   * - Validates pincode format (if provided)
   */
  static async update(
    tenantId: string,
    id: string,
    data: Partial<CreateVendorData>,
  ): Promise<Vendor> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify vendor exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Vendor not found");
    }

    // Validate GST number if provided
    if (data.gstNumber && !this.isValidGSTNumber(data.gstNumber)) {
      throw new Error("Invalid GST number format");
    }

    // Validate PAN number if provided
    if (data.panNumber && !this.isValidPANNumber(data.panNumber)) {
      throw new Error("Invalid PAN number format");
    }

    // Validate phone if provided
    if (data.phone && !this.isValidIndianPhone(data.phone)) {
      throw new Error("Invalid phone number");
    }

    // Validate pincode if provided
    if (data.pincode && !this.isValidPincode(data.pincode)) {
      throw new Error("Invalid pincode");
    }

    return db.vendor.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.contactPerson !== undefined && {
          contactPerson: data.contactPerson,
        }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.state !== undefined && { state: data.state }),
        ...(data.pincode !== undefined && { pincode: data.pincode }),
        ...(data.gstNumber !== undefined && { gstNumber: data.gstNumber }),
        ...(data.panNumber !== undefined && { panNumber: data.panNumber }),
        ...(data.creditDays !== undefined && { creditDays: data.creditDays }),
        ...(data.paymentTerms !== undefined && {
          paymentTerms: data.paymentTerms,
        }),
      },
    });
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete vendor (soft delete)
   *
   * @param tenantId - Tenant ID
   * @param id - Vendor ID
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify vendor exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Vendor not found");
    }

    // Soft delete
    await db.vendor.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Get vendor statistics
   *
   * @param tenantId - Tenant ID
   * @param vendorId - Vendor ID
   * @returns Vendor statistics
   *
   * Business Logic:
   * - Calculates total purchase orders
   * - Calculates total purchase value
   * - Counts pending orders
   * - Finds last order date
   */
  static async getStatistics(
    tenantId: string,
    vendorId: string,
  ): Promise<{
    totalPurchaseOrders: number;
    totalPurchaseValue: number;
    pendingOrders: number;
    lastOrderDate: Date | null;
  }> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const purchaseOrders = await db.purchaseOrder.findMany({
      where: { tenantId, vendorId },
    });

    const totalPurchaseOrders = purchaseOrders.length;
    const totalPurchaseValue = purchaseOrders.reduce(
      (sum, po) => sum + po.total,
      0,
    );
    const pendingOrders = purchaseOrders.filter(
      (po) =>
        po.status === "PENDING_APPROVAL" ||
        po.status === "APPROVED" ||
        po.status === "SENT",
    ).length;

    const lastOrder = purchaseOrders.sort(
      (a, b) => b.orderDate.getTime() - a.orderDate.getTime(),
    )[0];

    return {
      totalPurchaseOrders,
      totalPurchaseValue,
      pendingOrders,
      lastOrderDate: lastOrder?.orderDate || null,
    };
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * Validate GST number format
   * Format: 2 digits (state code) + 10 chars (PAN) + 1 digit + 1 char + 1 char
   * Example: 22AAAAA0000A1Z5
   */
  private static isValidGSTNumber(gst: string): boolean {
    const gstRegex =
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstRegex.test(gst);
  }

  /**
   * Validate PAN number format
   * Format: 5 letters + 4 digits + 1 letter
   * Example: AAAAA0000A
   */
  private static isValidPANNumber(pan: string): boolean {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(pan);
  }

  /**
   * Validate Indian phone number (10 digits)
   */
  private static isValidIndianPhone(phone: string): boolean {
    const phoneRegex = /^[0-9]{10}$/;
    return phoneRegex.test(phone.replace(/\s/g, ""));
  }

  /**
   * Validate Indian pincode (6 digits)
   */
  private static isValidPincode(pincode: string): boolean {
    const pincodeRegex = /^[0-9]{6}$/;
    return pincodeRegex.test(pincode);
  }
}
