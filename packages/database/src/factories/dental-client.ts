import { PrismaClient as DentalClient } from "../generated/dental-client";
import { managementDb } from "./client-factory";

// Connection pool configuration for dental clients
const DENTAL_POOL_CONFIG = {
  connection_limit: 5,
  pool_timeout: 20,
  idle_timeout: 60,
};

/**
 * Builds a PostgreSQL connection URL with connection pool parameters
 */
function buildConnectionUrl(
  baseUrl: string,
  config = DENTAL_POOL_CONFIG,
): string {
  const url = new URL(baseUrl);
  url.searchParams.set("connection_limit", config.connection_limit.toString());
  url.searchParams.set("pool_timeout", config.pool_timeout.toString());
  url.searchParams.set("connect_timeout", "10");
  return url.toString();
}

/**
 * Validates that a required environment variable is set
 * For build time, provides a dummy default to allow compilation
 */
function validateEnvVar(varName: string, value: string | undefined): string {
  if (!value) {
    // During build time, use a dummy connection string
    // This allows the build to succeed without actual database credentials
    // At runtime, proper credentials must be provided
    const dummyUrl = "postgresql://user:password@localhost:5432/dummy_dental_db";
    console.warn(
      `[Dental DB Factory] Warning: ${varName} not set. Using dummy value for build. ` +
        `Ensure ${varName} is set before running the application.`,
    );
    return dummyUrl;
  }
  return value;
}

// Global Shared Dental Client (Data Plane)
// Connects to "Shared Dental" Database
// Used for "Shared" dental practice tenants
export const sharedDentalDb = new DentalClient({
  datasources: {
    db: {
      url: buildConnectionUrl(
        validateEnvVar("DENTAL_DATABASE_URL", process.env.DENTAL_DATABASE_URL),
      ),
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Apply tenant isolation middleware
sharedDentalDb.$use(async (params, next) => {
  // This middleware will be enhanced to enforce tenant isolation
  // For now, it's a placeholder for future implementation
  return next(params);
});

// Cache for Isolated Dental Tenant Clients
const dentalClients = new Map<string, DentalClient>();

export type DentalTenantContext = {
  db: DentalClient; // Data Plane (Patients, Tooth Charts, Treatment Plans)
  management: typeof managementDb; // Control Plane (Tenants, Licenses)
  isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
  tenantId: string; // Tenant ID for context
};

/**
 * Retrieves the correct database context for a dental practice tenant.
 *
 * @param tenantId - The unique identifier for the dental practice tenant
 * @returns DentalTenantContext with database client and metadata
 *
 * @example
 * ```typescript
 * const { db, management, isIsolated } = await getDentalTenantContext(tenantId);
 *
 * // Query patients for this tenant
 * const patients = await db.patient.findMany({
 *   where: { tenantId }
 * });
 * ```
 */
export async function getDentalTenantContext(
  tenantId: string,
): Promise<DentalTenantContext> {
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
      `[DENTAL_CONTEXT] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
    );
  }

  // 2. Determine Data Plane Client
  let dbClient: DentalClient;

  if (tenant.deploymentModel !== "isolated") {
    // Shared Mode: Use shared dental DB
    dbClient = sharedDentalDb;
  } else {
    // Isolated Mode: Check cache or create new
    if (dentalClients.has(tenantId)) {
      dbClient = dentalClients.get(tenantId)!;
    } else {
      console.log(
        `[Dental DB Factory] Initializing Isolated Dental Client for Tenant ${tenantId}`,
      );

      // Use DatabaseConfigurationService to get properly decrypted credentials
      const { DatabaseConfigurationService } =
        await import("@healthai/services");

      const config =
        await DatabaseConfigurationService.getConfiguration(tenantId);

      if (!config) {
        throw new Error(
          `[DENTAL_CONTEXT] Tenant ${tenantId} is configured for ISOLATED deployment but missing database configuration. Ensure database provisioning completed successfully and connection details are stored.`,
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
      const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}&connection_limit=${DENTAL_POOL_CONFIG.connection_limit}&pool_timeout=${DENTAL_POOL_CONFIG.pool_timeout}&connect_timeout=10`;

      dbClient = new DentalClient({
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

      // Apply tenant isolation middleware for isolated clients
      dbClient.$use(async (params, next) => {
        // Tenant isolation will be enforced here
        return next(params);
      });

      dentalClients.set(tenantId, dbClient);
    }
  }

  return {
    db: dbClient,
    management: managementDb,
    isIsolated: tenant.deploymentModel === "isolated",
    tenantId,
  };
}

/**
 * Disconnects all dental database clients
 * Should be called on application shutdown
 */
export async function disconnectDentalClients() {
  console.log("[Dental DB Factory] Disconnecting all dental clients...");

  // Disconnect shared client
  await sharedDentalDb.$disconnect();

  // Disconnect tenant-specific clients
  for (const [tenantId, client] of Array.from(dentalClients.entries())) {
    await client.$disconnect();
    console.log(
      `[Dental DB Factory] Disconnected Dental client for tenant ${tenantId}`,
    );
  }

  // Clear cache
  dentalClients.clear();

  console.log("[Dental DB Factory] All dental clients disconnected");
}

/**
 * Registers process termination handlers for dental clients
 * Should be called once during application startup
 *
 * @example
 * ```typescript
 * // In your app's main entry point (e.g., server.ts or app startup)
 * import { registerDentalDisconnectHandlers } from '@healthai/database'
 * registerDentalDisconnectHandlers()
 * ```
 */
export function registerDentalDisconnectHandlers() {
  if (typeof process === "undefined") return;

  process.on("beforeExit", async () => {
    await disconnectDentalClients();
  });

  process.on("SIGINT", async () => {
    await disconnectDentalClients();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await disconnectDentalClients();
    process.exit(0);
  });
}
