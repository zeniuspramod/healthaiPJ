import {
    managementDb,
    sharedApplicationDb,
    getTenantContext,
    ApplicationClient,
    ManagementClient
} from '@healthai/database'

/**
 * Get the global management database client
 */
export function getManagementClient(): ManagementClient {
    return managementDb
}

/**
 * Get the application database client
 * Currently returns shared client. 
 * NOTE: For isolated tenants, use getTenantClient(tenantId) instead.
 */
export function getApplicationClient(): ApplicationClient {
    return sharedApplicationDb
}

/**
 * Get isolated client for a specific tenant
 */
export async function getTenantClient(tenantId: string): Promise<ApplicationClient> {
    const context = await getTenantContext(tenantId)
    return context.db
}

export async function querySharedDb(text: string, params: any[]) {
    const client = getApplicationClient()
    const rows = await client.$queryRawUnsafe(text, ...params) as any[]
    return { rows }
}

export { managementDb, sharedApplicationDb }
