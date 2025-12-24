import { getDbClient } from '@/lib/db'

class DatabaseConnectionManager {
    /**
     * Get a database connection for a specific tenant
     * Returns an object compatible with the expected interface in services
     */
    /**
     * Get a database connection for a specific tenant
     */
    async getConnection(tenantId: string) {
        const client = await getDbClient(tenantId)

        // In the new architecture with shared database, we mostly use shared deployment
        // unless specific tenants are isolated. For now assuming shared.
        const isIsolated = false

        return {
            client,
            tenantId,
            deploymentModel: isIsolated ? 'isolated' : 'shared',
            requiresTenantFilter: !isIsolated
        }
    }

    /**
     * Get the Prisma client directly
     */
    async getClient(tenantId: string) {
        return getDbClient(tenantId)
    }

    /**
     * Check if tenant filter is required
     */
    async requiresTenantFilter(tenantId: string) {
        // Default to true for safety in shared environment
        return true
    }

    /**
     * Test the database connection
     */
    async testConnection(tenantId: string) {
        const start = Date.now()
        try {
            const client = await getDbClient(tenantId)
            // perform a lightweight query (e.g. check tenant exists or just 1=1)
            // We can check if the tenant record exists if we have access to it, or just count users
            await client.user.findFirst({ where: { tenantId } })

            const latency = Date.now() - start
            return {
                success: true,
                latency
            }
        } catch (error: any) {
            return {
                success: false,
                latency: Date.now() - start,
                error: error.message
            }
        }
    }

    /**
     * Get connection pool statistics
     */
    getConnectionStats() {
        return {
            totalConnections: 5, // Placeholder
            sharedConnections: 5,
            isolatedConnections: 0,
            activeCount: 1
        }
    }
}

export const dbConnectionManager = new DatabaseConnectionManager()
