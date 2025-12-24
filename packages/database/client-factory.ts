import { PrismaClient as ManagementClient } from './src/generated/management-client';
import { PrismaClient as ApplicationClient } from './src/generated/application-client';

// Global Management Client (Control Plane)
// Always connects to MANAGEMENT_DATABASE_URL
export const managementDb = new ManagementClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL || process.env.DATABASE_URL
        }
    }
});

// Global Shared Application Client (Data Plane)
// Connects to "Middle/Shared" Database
// Used for "Shared" tenants
export const sharedApplicationDb = new ApplicationClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL
        }
    }
});

// Cache for Isolated Tenant Clients
const tenantClients = new Map<string, ApplicationClient>();

export type TenantContext = {
    db: ApplicationClient;    // Data Plane (Users, Patients)
    management: ManagementClient; // Control Plane (Tenants, Licenses)
    isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
};

/**
 * Retrieves the correct database context for a given tenant.
 */
export async function getTenantContext(tenantId: string): Promise<TenantContext> {
    // 1. Fetch Config from Management DB
    const tenant = await managementDb.tenant.findUnique({
        where: { id: tenantId },
        select: {
            id: true,
            deploymentModel: true,
            databaseHost: true,
            databasePort: true,
            databaseName: true,
            databaseUsername: true,
            databasePassword: true,
            databaseSSL: true
        }
    });

    if (!tenant) {
        throw new Error(`Tenant ${tenantId} not found`);
    }

    // 2. Determine Data Plane Client
    let dbClient: ApplicationClient;

    if (tenant.deploymentModel !== 'isolated') {
        // Shared Mode: Use shared app DB
        dbClient = sharedApplicationDb;
    } else {
        // Isolated Mode: Check cache or create new
        if (tenantClients.has(tenantId)) {
            dbClient = tenantClients.get(tenantId)!;
        } else {
            console.log(`[DB Factory] Initializing Isolated Client for Tenant ${tenantId}`);

            const { databaseHost, databasePort, databaseName, databaseUsername, databasePassword, databaseSSL } = tenant;

            if (!databaseHost || !databaseName || !databaseUsername || !databasePassword) {
                throw new Error(`Tenant ${tenantId} is configured for ISOLATED but missing DB credentials`);
            }

            const url = `postgresql://${databaseUsername}:${databasePassword}@${databaseHost}:${databasePort}/${databaseName}?sslmode=${databaseSSL ? 'require' : 'disable'}`;

            dbClient = new ApplicationClient({
                datasources: {
                    db: {
                        url: url
                    }
                }
            });
            tenantClients.set(tenantId, dbClient);
        }
    }

    return {
        db: dbClient,
        management: managementDb,
        isIsolated: tenant.deploymentModel === 'isolated'
    };
}
