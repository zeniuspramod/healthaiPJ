import { PrismaClient as ManagementClient } from "./src/generated/management-client";
import { PrismaClient as ApplicationClient } from "./src/generated/application-client";
import { PrismaClient as DiagnosticClient } from "./src/generated/diagnostic-client";

// Connection pool configuration
const CONNECTION_POOL_CONFIG = {
  connection_limit: 10, // Limit connections per client
  pool_timeout: 20, // Timeout for acquiring connection
};

// Global Management Client (Control Plane)
// Always connects to MANAGEMENT_DATABASE_URL
export const managementDb = new ManagementClient({
  datasources: {
    db: {
      url:
        process.env.MANAGEMENT_DATABASE_URL ||
        process.env.APPLICATION_DATABASE_URL,
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Global Shared Application Client (Data Plane)
// Connects to "Middle/Shared" Database
// Used for "Shared" tenants
export const sharedApplicationDb = new ApplicationClient({
  datasources: {
    db: {
      url: process.env.APPLICATION_DATABASE_URL,
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Global Shared Diagnostic Client (Data Plane)
// Connects to "Shared Diagnostic" Database
// Used for "Shared" diagnostic center tenants
export const sharedDiagnosticDb = new DiagnosticClient({
  datasources: {
    db: {
      url:
        process.env.DIAGNOSTIC_DATABASE_URL ||
        process.env.APPLICATION_DATABASE_URL,
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Cache for Isolated Tenant Clients
const tenantClients = new Map<string, ApplicationClient>();
const diagnosticClients = new Map<string, DiagnosticClient>();

export type TenantContext = {
  db: ApplicationClient; // Data Plane (Users, Patients)
  management: ManagementClient; // Control Plane (Tenants, Licenses)
  isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
};

export type DiagnosticTenantContext = {
  db: DiagnosticClient; // Data Plane (Patients, Lab Orders, Appointments)
  management: ManagementClient; // Control Plane (Tenants, Licenses)
  isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
};

/**
 * Retrieves the correct database context for a given tenant.
 */
export async function getTenantContext(
  tenantId: string,
): Promise<TenantContext> {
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
      databaseSSL: true,
    },
  });

  if (!tenant) {
    throw new Error(
      `[TENANT_CONTEXT] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
    );
  }

  // 2. Determine Data Plane Client
  let dbClient: ApplicationClient;

  if (tenant.deploymentModel !== "isolated") {
    // Shared Mode: Use shared app DB
    dbClient = sharedApplicationDb;
  } else {
    // Isolated Mode: Check cache or create new
    if (tenantClients.has(tenantId)) {
      dbClient = tenantClients.get(tenantId)!;
    } else {
      console.log(
        `[DB Factory] Initializing Isolated Client for Tenant ${tenantId}`,
      );

      // Use DatabaseConfigurationService to get properly decrypted credentials
      // Import dynamically to avoid circular dependencies
      const { DatabaseConfigurationService } =
        await import("@healthai/services");

      const config =
        await DatabaseConfigurationService.getConfiguration(tenantId);

      if (!config) {
        throw new Error(
          `[TENANT_CONTEXT] Tenant ${tenantId} is configured for ISOLATED deployment but missing database configuration. Ensure database provisioning completed successfully and connection details are stored.`,
        );
      }

      // For localhost, always disable SSL regardless of config.ssl setting
      const isLocalhost =
        config.host === "localhost" || config.host === "127.0.0.1";
      const sslMode = isLocalhost
        ? "disable"
        : config.ssl
          ? "require"
          : "disable";
      const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}&connection_limit=5&pool_timeout=20`;

      dbClient = new ApplicationClient({
        datasources: {
          db: {
            url: url,
          },
        },
        log:
          process.env.NODE_ENV === "development"
            ? ["error", "warn"]
            : ["error"],
      });
      tenantClients.set(tenantId, dbClient);
    }
  }

  return {
    db: dbClient,
    management: managementDb,
    isIsolated: tenant.deploymentModel === "isolated",
  };
}

/**
 * Retrieves the correct database context for a diagnostic center tenant.
 */
export async function getDiagnosticTenantContext(
  tenantId: string,
): Promise<DiagnosticTenantContext> {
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
      databaseSSL: true,
    },
  });

  if (!tenant) {
    throw new Error(
      `[DIAGNOSTIC_CONTEXT] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
    );
  }

  // 2. Determine Data Plane Client
  let dbClient: DiagnosticClient;

  if (tenant.deploymentModel !== "isolated") {
    // Shared Mode: Use shared diagnostic DB
    dbClient = sharedDiagnosticDb;
  } else {
    // Isolated Mode: Check cache or create new
    if (diagnosticClients.has(tenantId)) {
      dbClient = diagnosticClients.get(tenantId)!;
    } else {
      console.log(
        `[DB Factory] Initializing Isolated Diagnostic Client for Tenant ${tenantId}`,
      );

      // Use DatabaseConfigurationService to get properly decrypted credentials
      const { DatabaseConfigurationService } =
        await import("@healthai/services");

      const config =
        await DatabaseConfigurationService.getConfiguration(tenantId);

      if (!config) {
        throw new Error(
          `[DIAGNOSTIC_CONTEXT] Tenant ${tenantId} is configured for ISOLATED deployment but missing database configuration. Ensure database provisioning completed successfully and connection details are stored.`,
        );
      }

      // For localhost, always disable SSL regardless of config.ssl setting
      const isLocalhost =
        config.host === "localhost" || config.host === "127.0.0.1";
      const sslMode = isLocalhost
        ? "disable"
        : config.ssl
          ? "require"
          : "disable";
      const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}&connection_limit=5&pool_timeout=20`;

      dbClient = new DiagnosticClient({
        datasources: {
          db: {
            url: url,
          },
        },
        log:
          process.env.NODE_ENV === "development"
            ? ["error", "warn"]
            : ["error"],
      });
      diagnosticClients.set(tenantId, dbClient);
    }
  }

  return {
    db: dbClient,
    management: managementDb,
    isIsolated: tenant.deploymentModel === "isolated",
  };
}

/**
 * Cleanup function to disconnect all clients
 * Should be called on application shutdown
 */
export async function disconnectAll() {
  console.log("[DB Factory] Disconnecting all clients...");

  // Disconnect global clients
  await Promise.all([
    managementDb.$disconnect(),
    sharedApplicationDb.$disconnect(),
    sharedDiagnosticDb.$disconnect(),
  ]);

  // Disconnect tenant-specific clients
  /*  for (const [tenantId, client] of tenantClients.entries()) {
    await client.$disconnect();
    console.log(
      `[DB Factory] Disconnected Application client for tenant ${tenantId}`,
    );
  }"
  */
  // Disconnect tenant-specific clients
  for (const [tenantId, client] of Array.from(tenantClients.entries())) {
    await client.$disconnect();
    console.log(
      `[DB Factory] Disconnected Application client for tenant ${tenantId}`,
    );
  }

  for (const [tenantId, client] of Array.from(diagnosticClients.entries())) {
    await client.$disconnect();
    console.log(
      `[DB Factory] Disconnected Diagnostic client for tenant ${tenantId}`,
    );
  }

  // Clear caches
  tenantClients.clear();
  diagnosticClients.clear();

  console.log("[DB Factory] All clients disconnected");
}

// Handle process termination
if (typeof process !== "undefined") {
  process.on("beforeExit", async () => {
    await disconnectAll();
  });

  process.on("SIGINT", async () => {
    await disconnectAll();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await disconnectAll();
    process.exit(0);
  });
}
