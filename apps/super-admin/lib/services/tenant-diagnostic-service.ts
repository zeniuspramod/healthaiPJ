import { prisma } from '@/lib/db'
// Removed unused import


// Define types for the diagnostic result
export type DiagnosticState = 'clean' | 'partial_config' | 'complete_config' | 'shared'

export interface TenantDiagnosticData {
    tenant: {
        id: string
        name: string
        deploymentModel: string
        databaseHost: string | null
        databasePort: number | null
        databaseName: string | null
        databaseUsername: string | null
        databasePasswordExists: boolean
        databaseSSL: boolean
        dedicatedDatabaseUrlExists: boolean
        createdAt: Date
        updatedAt: Date
    } | null
    configHistory: Array<{
        action: string
        timestamp: Date
        changes: any
        changedByUser: {
            email: string
            firstName: string | null
            lastName: string | null
        } | null
    }>
    databaseInstance: {
        id: string
        status: string
        host: string
        port: number
        database: string
    } | null
    analysis: {
        state: DiagnosticState
        isShared: boolean
        hasPartialConfig: boolean
        hasCompleteConfig: boolean
        hasEncryptedConnectionString: boolean
    } | null
}

export class TenantDiagnosticService {
    /**
     * Check tenant database state and return diagnosis
     */
    static async checkTenantState(tenantId: string): Promise<TenantDiagnosticData> {
        try {
            const tenant = await prisma.tenant.findUnique({
                where: { id: tenantId },
                select: {
                    id: true,
                    name: true,
                    deploymentModel: true,
                    databaseHost: true,
                    databasePort: true,
                    databaseName: true,
                    databaseUsername: true,
                    databasePassword: true,
                    databaseSSL: true,
                    dedicatedDatabaseUrl: true,
                    createdAt: true,
                    updatedAt: true,
                }
            });

            if (!tenant) {
                return {
                    tenant: null,
                    configHistory: [],
                    databaseInstance: null,
                    analysis: null
                };
            }

            // Check configuration history
            const history = await prisma.databaseConfigHistory.findMany({
                where: { tenantId: tenantId },
                orderBy: { timestamp: 'desc' },
                take: 5,
                include: {
                    changedByUser: {
                        select: {
                            email: true,
                            firstName: true,
                            lastName: true,
                        }
                    }
                }
            });

            // Check database instance
            const dbInstance = await prisma.databaseInstance.findFirst({
                where: { tenantId: tenantId }
            });

            // Determine state
            const hasPartialConfig = !!(tenant.databaseHost || tenant.databasePassword || tenant.dedicatedDatabaseUrl);
            const hasCompleteConfig = !!(tenant.databaseHost && tenant.databasePort && tenant.databaseName && tenant.databaseUsername);

            let state: DiagnosticState = 'clean';
            if (tenant.deploymentModel !== 'isolated') {
                state = 'shared';
            } else if (!hasPartialConfig) {
                state = 'clean';
            } else if (hasPartialConfig && !hasCompleteConfig) {
                state = 'partial_config';
            } else if (hasCompleteConfig) {
                state = 'complete_config';
            }

            const analysis = {
                state,
                isShared: tenant.deploymentModel !== 'isolated',
                hasPartialConfig,
                hasCompleteConfig,
                hasEncryptedConnectionString: !!tenant.dedicatedDatabaseUrl
            };

            return {
                tenant: {
                    ...tenant,
                    databasePasswordExists: !!tenant.databasePassword,
                    dedicatedDatabaseUrlExists: !!tenant.dedicatedDatabaseUrl
                },
                configHistory: history,
                databaseInstance: dbInstance,
                analysis
            };

        } catch (error) {
            console.error('❌ Error checking tenant state:', error);
            throw error;
        }
    }
}
