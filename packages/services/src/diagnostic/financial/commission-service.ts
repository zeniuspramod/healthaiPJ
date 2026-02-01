/**
 * Commission Service
 *
 * Purpose: Manage commission ledger and payment tracking for referring providers
 *
 * Responsibilities:
 * - Retrieve commission entries by provider
 * - Calculate commission statistics
 * - Record commission payments
 * - Track payment history
 *
 * Business Rules:
 * - Commission status: "pending" → "payable" → "paid"
 * - TDS is calculated at 10% of commission amount
 * - Net payable = commission amount - TDS
 * - Payment recording updates status to "paid"
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Commission ledger entry type
 */
export interface CommissionEntry {
  id: string;
  tenantId: string;
  providerId: string;
  orderId: string | null;
  month: string;
  orderAmount: number;
  commissionAmount: number;
  tdsAmount: number;
  netPayable: number;
  status: string;
  paidAt: Date | null;
  paymentMode: string | null;
  transactionRef: string | null;
  createdAt: Date;
}

/**
 * Commission statistics type
 */
export interface CommissionStats {
  totalPending: number;
  totalPayable: number;
  totalPaid: number;
  lastPaymentDate: Date | null;
}

/**
 * Commission filters
 */
export interface CommissionFilters {
  providerId?: string;
  status?: string;
  month?: string;
}

/**
 * Record payment input
 */
export interface RecordPaymentInput {
  paidAt: string;
  paymentMode: string;
  transactionRef?: string;
  notes?: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * CommissionService
 *
 * Purpose: Manage commission ledger and payment tracking
 *
 * Responsibilities:
 * - Retrieve commission entries
 * - Calculate statistics
 * - Record payments
 *
 * Business Rules:
 * - Only "payable" commissions can be marked as paid
 * - Payment date cannot be in the future
 * - Transaction reference required for non-cash payments
 */
export class CommissionService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find commission entries by provider
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID
   * @returns Array of commission entries
   */
  static async findByProvider(
    tenantId: string,
    providerId: string,
  ): Promise<CommissionEntry[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const commissions = await db.commissionLedger.findMany({
      where: {
        tenantId,
        providerId,
      },
      orderBy: {
        month: "desc",
      },
    });

    return commissions;
  }

  /**
   * Find commission entry by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Commission entry ID
   * @returns Commission entry or null
   */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<CommissionEntry | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const commission = await db.commissionLedger.findUnique({
      where: { id, tenantId },
    });

    return commission;
  }

  /**
   * Calculate commission statistics for a provider
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID
   * @returns Commission statistics
   *
   * Business Logic:
   * - Sum net payable amounts by status
   * - Find most recent payment date
   */
  static async getProviderStats(
    tenantId: string,
    providerId: string,
  ): Promise<CommissionStats> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get all commissions for provider
    const commissions = await db.commissionLedger.findMany({
      where: {
        tenantId,
        providerId,
      },
    });

    // Calculate totals by status
    const stats = commissions.reduce(
      (acc, commission) => {
        if (commission.status === "pending") {
          acc.totalPending += commission.netPayable;
        } else if (commission.status === "payable") {
          acc.totalPayable += commission.netPayable;
        } else if (commission.status === "paid") {
          acc.totalPaid += commission.netPayable;
          // Track last payment date
          if (
            commission.paidAt &&
            (!acc.lastPaymentDate || commission.paidAt > acc.lastPaymentDate)
          ) {
            acc.lastPaymentDate = commission.paidAt;
          }
        }
        return acc;
      },
      {
        totalPending: 0,
        totalPayable: 0,
        totalPaid: 0,
        lastPaymentDate: null as Date | null,
      },
    );

    return stats;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Record commission payment
   *
   * @param tenantId - Tenant identifier
   * @param id - Commission entry ID
   * @param data - Payment data
   * @returns Updated commission entry
   *
   * Business Logic:
   * - Verify commission exists and is payable
   * - Update status to "paid"
   * - Record payment details
   *
   * Validations:
   * - Commission must be in "payable" status
   * - Payment date cannot be in future
   * - Transaction ref required for non-cash payments
   */
  static async recordPayment(
    tenantId: string,
    id: string,
    data: RecordPaymentInput,
  ): Promise<CommissionEntry> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify commission exists
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      throw new Error("Commission entry not found");
    }

    // Verify status is payable
    if (existing.status !== "payable") {
      throw new Error("Commission must be in payable status to record payment");
    }

    // Validate payment date
    const paidAt = new Date(data.paidAt);
    if (paidAt > new Date()) {
      throw new Error("Payment date cannot be in the future");
    }

    // Validate transaction reference for non-cash payments
    if (data.paymentMode !== "cash" && !data.transactionRef) {
      throw new Error(
        "Transaction reference is required for non-cash payments",
      );
    }

    // Update commission entry
    const updated = await db.commissionLedger.update({
      where: { id, tenantId },
      data: {
        status: "paid",
        paidAt,
        paymentMode: data.paymentMode,
        transactionRef: data.transactionRef || null,
      },
    });

    return updated;
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Get commissions with statistics for a provider
   *
   * @param tenantId - Tenant identifier
   * @param providerId - Provider ID
   * @returns Commissions and statistics
   *
   * Business Logic:
   * - Fetch all commission entries
   * - Calculate statistics
   * - Return combined data
   */
  static async getProviderCommissionsWithStats(
    tenantId: string,
    providerId: string,
  ): Promise<{
    commissions: CommissionEntry[];
    stats: CommissionStats;
  }> {
    const [commissions, stats] = await Promise.all([
      this.findByProvider(tenantId, providerId),
      this.getProviderStats(tenantId, providerId),
    ]);

    return {
      commissions,
      stats,
    };
  }
}
