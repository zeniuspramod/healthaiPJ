import { ApplicationClient } from '@healthai/database'
import { getDbClient as getClientFromDb, getTenantContext } from './db'
import { auth } from '@/auth'

/**
 * Get database client for the current authenticated tenant
 * This replaces the old static prisma import
 */
export async function getDbClient(): Promise<ApplicationClient> {
  const session = await auth()

  if (!session?.user?.tenantId) {
    throw new Error('No authenticated tenant found')
  }

  return getClientFromDb(session.user.tenantId)
}

/**
 * Get database client for a specific tenant
 * Used in API routes where tenant ID is known
 */
export async function getDbClientForTenant(tenantId: string): Promise<ApplicationClient> {
  return getClientFromDb(tenantId)
}

/**
 * Check if tenant requires tenant ID filtering
 * Returns true for shared deployments, false for isolated
 */
export async function requiresTenantFilter(tenantId: string): Promise<boolean> {
  const context = await getTenantContext(tenantId)
  // If undefined (error case handled by getTenantContext usually), assume shared/safe default? 
  // getTenantContext throws if not found.
  return !context.isIsolated
}

/**
 * Legacy export for backward compatibility
 * @deprecated Use getDbClient() instead
 */
export const db = {
  async getClient() {
    return getDbClient()
  }
}

// Default export for backward compatibility
export default db
