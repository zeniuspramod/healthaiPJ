/**
 * Token Lock Helper
 * Provides advisory lock functionality for queue token generation
 */

/**
 * Generate a consistent integer lock ID for PostgreSQL advisory locks
 *
 * @param tenantId - The tenant ID
 * @param tokenType - Type of token ('lab' or 'imaging')
 * @returns A positive integer to use with pg_advisory_xact_lock
 */
export function getTokenLockId(
  tenantId: string,
  tokenType: "lab" | "imaging",
): number {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const lockKey = `${tenantId}-${tokenType}-${today}`;

  // Simple hash function to convert string to integer
  // PostgreSQL advisory locks use bigint, but we'll use 32-bit for simplicity
  let hash = 0;
  for (let i = 0; i < lockKey.length; i++) {
    const char = lockKey.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Return absolute value to ensure positive integer
  return Math.abs(hash);
}
