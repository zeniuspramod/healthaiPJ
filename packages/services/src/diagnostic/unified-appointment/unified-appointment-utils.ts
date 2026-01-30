/**
 * Unified Appointment Utilities
 *
 * Shared helper functions for unified appointment operations
 * All functions are pure (no side effects) except generateAppointmentNumber
 */

/**
 * Generate unique appointment number with timestamp
 * Format: APT-{YYYYMMDD}-{timestamp}
 */
export async function generateAppointmentNumber(
  db: any,
  tenantId: string,
): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const timestamp = now.getTime().toString().slice(-6); // Last 6 digits of timestamp

  // Use timestamp-based number to avoid race conditions
  return `APT-${year}${month}${day}-${timestamp}`;
}

/**
 * Calculate payment amounts and status
 */
export function calculatePaymentAmounts(
  tests: Array<{ price: number }> | undefined,
  payment: { amount: number } | undefined,
  bookingType: string,
): {
  totalAmount: number | null;
  advanceAmount: number;
  paidAmount: number;
  balanceAmount: number | null;
  paymentStatus: string;
  paymentTiming: string;
} {
  const totalAmount = tests ? tests.reduce((sum, t) => sum + t.price, 0) : null;

  const advanceAmount = payment?.amount || 0;
  const paidAmount = advanceAmount;
  const balanceAmount = totalAmount ? totalAmount - paidAmount : null;

  // Determine payment status
  let paymentStatus = "PENDING";
  if (paidAmount > 0 && paidAmount < (totalAmount || 0)) {
    paymentStatus = "PARTIAL";
  } else if (paidAmount >= (totalAmount || 0) && totalAmount) {
    paymentStatus = "PAID";
  }

  // Determine payment timing
  let paymentTiming = "on_service";
  if (bookingType === "walk_in") {
    paymentTiming = "advance";
  } else if (payment && payment.amount > 0) {
    paymentTiming = "advance";
  }

  return {
    totalAmount,
    advanceAmount,
    paidAmount,
    balanceAmount,
    paymentStatus,
    paymentTiming,
  };
}

/**
 * Build where clause for appointment queries
 */
export function buildAppointmentWhereClause(
  tenantId: string,
  filters?: {
    date?: Date;
    status?: string | string[];
    patientId?: string;
    bookingType?: string | string[];
  },
): any {
  const where: any = { tenantId };

  if (filters?.date) {
    // Create start and end of day for the filter date
    const year = filters.date.getFullYear();
    const month = filters.date.getMonth();
    const day = filters.date.getDate();

    const startOfDay = new Date(year, month, day, 0, 0, 0, 0);
    const endOfDay = new Date(year, month, day + 1, 0, 0, 0, 0); // Start of next day

    where.appointmentDate = {
      gte: startOfDay,
      lt: endOfDay, // Less than start of next day
    };
  }

  if (filters?.status) {
    if (Array.isArray(filters.status)) {
      where.status = { in: filters.status };
    } else {
      where.status = filters.status;
    }
  }

  if (filters?.patientId) {
    where.patientId = filters.patientId;
  }

  // Filter by booking type
  if (filters?.bookingType) {
    if (Array.isArray(filters.bookingType)) {
      where.bookingType = { in: filters.bookingType };
    } else {
      where.bookingType = filters.bookingType;
    }
  }

  return where;
}

/**
 * Parse stored tests from chiefComplaint field
 */
export function parseStoredTests(chiefComplaint: string | null): any[] {
  if (!chiefComplaint) return [];

  try {
    const parsed = JSON.parse(chiefComplaint);
    return parsed.tests || [];
  } catch (e) {
    console.warn("Could not parse appointment tests:", e);
    return [];
  }
}
