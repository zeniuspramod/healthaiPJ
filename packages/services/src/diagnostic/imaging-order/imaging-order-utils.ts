/**
 * Imaging Order Utilities
 *
 * Shared helper functions for imaging order operations
 * All functions are pure (no side effects) except getUserDisplayName
 */

/**
 * Generate unique imaging order number
 * Format: IMG-{timestamp}-{random}
 */
export function generateOrderNumber(): string {
  return `IMG-${Date.now()}-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
}

/**
 * Calculate total amount from items
 */
export function calculateTotalAmount(items: Array<{ price: number }>): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}

/**
 * Get user display name from user ID
 * Returns "Unknown" if user not found
 */
export async function getUserDisplayName(
  db: any,
  userId: string | null,
): Promise<string> {
  if (!userId) return "Unknown";

  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        firstName: true,
        lastName: true,
      },
    });
    if (user) {
      return `${user.firstName} ${user.lastName}`.trim();
    }
  } catch (error) {
    console.error("Error fetching user:", error);
  }

  return "Unknown";
}

/**
 * Build where clause for imaging order queries
 */
export function buildOrderWhereClause(
  tenantId: string,
  options?: {
    status?: string | string[];
    patientId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
  },
): any {
  const where: any = { tenantId };

  if (options?.status) {
    if (Array.isArray(options.status)) {
      where.status = { in: options.status };
    } else {
      where.status = options.status;
    }
  }

  if (options?.patientId) {
    where.patientId = options.patientId;
  }

  if (options?.dateFrom || options?.dateTo) {
    where.createdAt = {};
    if (options.dateFrom) {
      where.createdAt.gte = options.dateFrom;
    }
    if (options.dateTo) {
      where.createdAt.lte = options.dateTo;
    }
  }

  if (options?.search) {
    where.OR = [
      { orderNumber: { contains: options.search, mode: "insensitive" } },
      {
        patient: {
          firstName: { contains: options.search, mode: "insensitive" },
        },
      },
      {
        patient: {
          lastName: { contains: options.search, mode: "insensitive" },
        },
      },
      { patient: { mrn: { contains: options.search, mode: "insensitive" } } },
    ];
  }

  return where;
}
