import { PrismaClient as ManagementClient } from './src/generated/management-client';
import { PrismaClient as ApplicationClient } from './src/generated/application-client';
import { PrismaClient as DiagnosticClient } from './src/generated/diagnostic-client';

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

// Global Shared Diagnostic Client (Data Plane)
// Connects to "Shared Diagnostic" Database
// Used for "Shared" diagnostic center tenants
export const sharedDiagnosticDb = new DiagnosticClient({
    datasources: {
        db: {
            url: process.env.DIAGNOSTIC_DATABASE_URL || process.env.DATABASE_URL
        }
    }
});

// Cache for Isolated Tenant Clients
const tenantClients = new Map<string, ApplicationClient>();
const diagnosticClients = new Map<string, DiagnosticClient>();

export type TenantContext = {
    db: ApplicationClient;    // Data Plane (Users, Patients)
    management: ManagementClient; // Control Plane (Tenants, Licenses)
    isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
};

export type DiagnosticTenantContext = {
    db: DiagnosticClient;    // Data Plane (Patients, Lab Orders, Appointments)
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

            // Use DatabaseConfigurationService to get properly decrypted credentials
            // Import dynamically to avoid circular dependencies
            const { DatabaseConfigurationService } = await import('@healthai/services/src/infrastructure/database-configuration-service');

            const config = await DatabaseConfigurationService.getConfiguration(tenantId);

            if (!config) {
                throw new Error(`Tenant ${tenantId} is configured for ISOLATED but missing DB configuration`);
            }

            // For localhost, always disable SSL regardless of config.ssl setting
            const isLocalhost = config.host === 'localhost' || config.host === '127.0.0.1'
            const sslMode = isLocalhost ? 'disable' : (config.ssl ? 'require' : 'disable')
            const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}`;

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

/**
 * Retrieves the correct database context for a diagnostic center tenant.
 */
export async function getDiagnosticTenantContext(tenantId: string): Promise<DiagnosticTenantContext> {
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
    let dbClient: DiagnosticClient;

    if (tenant.deploymentModel !== 'isolated') {
        // Shared Mode: Use shared diagnostic DB
        dbClient = sharedDiagnosticDb;
    } else {
        // Isolated Mode: Check cache or create new
        if (diagnosticClients.has(tenantId)) {
            dbClient = diagnosticClients.get(tenantId)!;
        } else {
            console.log(`[DB Factory] Initializing Isolated Diagnostic Client for Tenant ${tenantId}`);

            // Use DatabaseConfigurationService to get properly decrypted credentials
            const { DatabaseConfigurationService } = await import('@healthai/services/src/infrastructure/database-configuration-service');

            const config = await DatabaseConfigurationService.getConfiguration(tenantId);

            if (!config) {
                throw new Error(`Tenant ${tenantId} is configured for ISOLATED but missing DB configuration`);
            }

            // For localhost, always disable SSL regardless of config.ssl setting
            const isLocalhost = config.host === 'localhost' || config.host === '127.0.0.1'
            const sslMode = isLocalhost ? 'disable' : (config.ssl ? 'require' : 'disable')
            const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}`;

            dbClient = new DiagnosticClient({
                datasources: {
                    db: {
                        url: url
                    }
                }
            });
            diagnosticClients.set(tenantId, dbClient);
        }
    }

    return {
        db: dbClient,
        management: managementDb,
        isIsolated: tenant.deploymentModel === 'isolated'
    };
}
