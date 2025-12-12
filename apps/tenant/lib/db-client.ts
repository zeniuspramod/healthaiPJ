import { PrismaClient } from '@prisma/client'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'
import { auth } from '@/auth'

/**
 * Get database client for the current authenticated tenant
 * This replaces the old static prisma import
 */
export async function getDbClient(): Promise<PrismaClient> {
  const session = await auth()
  
  if (!session?.user?.tenantId) {
    throw new Error('No authenticated tenant found')
  }

  return dbConnectionManager.getClient(session.user.tenantId)
}

/**
 * Get database client for a specific tenant
 * Used in API routes where tenant ID is known
 */
export async function getDbClientForTenant(tenantId: string): Promise<PrismaClient> {
  return dbConnectionManager.getClient(tenantId)
}

/**
 * Check if tenant requires tenant ID filtering
 * Returns true for shared deployments, false for isolated
 */
export async function requiresTenantFilter(tenantId: string): Promise<boolean> {
  return dbConnectionManager.requiresTenantFilter(tenantId)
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