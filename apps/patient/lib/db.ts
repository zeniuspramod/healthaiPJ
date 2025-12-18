import { ApplicationClient, getTenantContext } from '@healthai/database'

export async function getDbClient(tenantId?: string): Promise<ApplicationClient> {
  if (!tenantId) {
    throw new Error('Tenant ID is required to get database client')
  }
  const context = await getTenantContext(tenantId)
  return context.db
}

export { getTenantContext }

