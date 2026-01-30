/**
 * Lab Order Utilities
 *
 * Shared helper functions for lab order operations
 * All functions are pure (no side effects)
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Chain of custody metadata for sample tracking
 */
export interface ChainOfCustodyMetadata {
  notes?: string;
  priority?: string;
  fastingStatus?: string;
  actualVolume?: string;
  collectionSite?: string;
  testIds?: string[];
}

/**
 * Chain of custody object structure
 */
export interface ChainOfCustody {
  collected: {
    by: string;
    at: string;
    notes?: string;
  };
  priority?: string;
  fastingStatus?: string;
  actualVolume?: string;
  collectionSite?: string;
  testIds?: string[];
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Generate unique order number
 * Format: ORD-{timestamp}-{random}
 *
 * @returns Generated order number
 */
export function generateOrderNumber(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 11).toUpperCase();
  return `ORD-${timestamp}-${random}`;
}

/**
 * Calculate GST amount
 *
 * @param amount - Base amount
 * @param gstRate - GST rate as percentage (default: 5%)
 * @returns GST amount
 */
export function calculateGST(amount: number, gstRate: number = 5.0): number {
  return amount * (gstRate / 100);
}

/**
 * Calculate net amount (total + GST)
 *
 * @param totalAmount - Base total amount
 * @param gstAmount - GST amount
 * @returns Net amount
 */
export function calculateNetAmount(
  totalAmount: number,
  gstAmount: number,
): number {
  return totalAmount + gstAmount;
}

/**
 * Generate unique barcode for sample tracking
 * Format: BC-{timestamp}-{random}
 *
 * @returns Generated barcode
 */
export function generateBarcode(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 11).toUpperCase();
  return `BC-${timestamp}-${random}`;
}

/**
 * Build chain of custody object for sample tracking
 *
 * @param userId - User ID collecting the sample
 * @param metadata - Optional metadata fields
 * @returns Chain of custody object
 */
export function buildChainOfCustody(
  userId: string,
  metadata: ChainOfCustodyMetadata,
): ChainOfCustody {
  const chainOfCustody: ChainOfCustody = {
    collected: {
      by: userId,
      at: new Date().toISOString(),
      notes: metadata.notes,
    },
  };

  // Add optional fields
  if (metadata.priority) {
    chainOfCustody.priority = metadata.priority;
  }
  if (metadata.fastingStatus) {
    chainOfCustody.fastingStatus = metadata.fastingStatus;
  }
  if (metadata.actualVolume) {
    chainOfCustody.actualVolume = metadata.actualVolume;
  }
  if (metadata.collectionSite) {
    chainOfCustody.collectionSite = metadata.collectionSite;
  }
  if (metadata.testIds && metadata.testIds.length > 0) {
    chainOfCustody.testIds = metadata.testIds;
  }

  return chainOfCustody;
}

/**
 * Validate status transition
 *
 * @param currentStatus - Current order status
 * @param newStatus - Desired new status
 * @returns Validation result with allowed statuses
 */
export function validateStatusTransition(
  currentStatus: string,
  newStatus: string,
): { valid: boolean; allowedStatuses: string[] } {
  const validTransitions: Record<string, string[]> = {
    pending: ["collecting", "collected", "cancelled"],
    collecting: ["collected", "cancelled"],
    collected: ["processing", "cancelled"],
    processing: ["completed", "cancelled"],
    completed: ["cancelled"],
    cancelled: [],
  };

  const allowedStatuses = validTransitions[currentStatus] || [];
  return {
    valid: allowedStatuses.includes(newStatus),
    allowedStatuses,
  };
}
