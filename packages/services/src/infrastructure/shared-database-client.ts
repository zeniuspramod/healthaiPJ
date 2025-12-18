/**
 * Shared Database Client
 * 
 * Provides a raw PostgreSQL client for the shared Tenant-Patient database
 * Used for shared deployment model operations
 * 
 * Note: We use raw PostgreSQL client instead of Prisma because the super-admin-portal
 * Prisma client is configured for the super-admin schema, not the tenant-patient schema
 */

import { Pool, PoolClient } from 'pg'

// Create a connection pool for the shared database
const sharedDbPool = new Pool({
    connectionString: process.env.TENANT_PATIENT_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient',
    max: 10, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
})

// Ensure proper cleanup on process exit
process.on('beforeExit', async () => {
    await sharedDbPool.end()
})

export { sharedDbPool }

/**
 * Get a client from the pool for executing queries
 */
export async function getSharedDbClient(): Promise<PoolClient> {
    return sharedDbPool.connect()
}

/**
 * Execute a query on the shared database
 */
export async function querySharedDb(text: string, params?: any[]): Promise<any> {
    const client = await getSharedDbClient()
    try {
        const result = await client.query(text, params)
        return result
    } finally {
        client.release()
    }
}

export default sharedDbPool
