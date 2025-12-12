import { PrismaClient } from '../node_modules/.prisma/client-tenant-patient'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

/**
 * Get database client for the current authenticated patient's tenant
 * This replaces the old static prisma import
 */
export async function getDbClient(tenantId?: string): Promise<PrismaClient> {
  if (!tenantId) {
    // For patient portal, we'll need to get tenantId from session or subdomain
    // This will be implemented in the authentication system
    throw new Error('No tenant ID provided - patient authentication required')
  }

  return dbConnectionManager.getClient(tenantId)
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
  async getClient(tenantId?: string) {
    return getDbClient(tenantId)
  }
}

// Default export for backward compatibility
export default db