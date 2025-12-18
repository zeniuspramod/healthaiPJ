import { getTenantContext, sharedApplicationDb, ApplicationClient } from '@healthai/database'

// Re-export the shared client for valid static usages (if any)
// But encourage using getDbClient for tenant-aware operations
export const db = sharedApplicationDb
export const prisma = sharedApplicationDb

/**
 * Retrieves the database client for a specific tenant.
 * Uses the centralized client-factory to handle shared vs isolated logic.
 */
export async function getDbClient(tenantId: string): Promise<ApplicationClient> {
  const context = await getTenantContext(tenantId)
  return context.db
}

// Helper to get tenant context easily (includes settings, etc.)
export { getTenantContext }

export default prisma
