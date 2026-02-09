import { PrismaClient as HospitalClient } from "../generated/hospital-client";
import { managementDb } from "./client-factory";

// Connection pool configuration for hospital clients
const HOSPITAL_POOL_CONFIG = {
  connection_limit: 5,
  pool_timeout: 20,
  idle_timeout: 60,
};

/**
 * Builds a PostgreSQL connection URL with connection pool parameters
 */
function buildConnectionUrl(
  baseUrl: string,
  config = HOSPITAL_POOL_CONFIG,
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
    const dummyUrl = "postgresql://user:password@localhost:5432/dummy_hospital_db";
    console.warn(
      `[Hospital DB Factory] Warning: ${varName} not set. Using dummy value for build. ` +
        `Ensure ${varName} is set before running the application.`,
    );
    return dummyUrl;
  }
  return value;
}

// Global Shared Hospital Client (Data Plane)
// Connects to "Shared Hospital" Database
// Used for "Shared" hospital tenants
export const sharedHospitalDb = new HospitalClient({
  datasources: {
    db: {
      url: buildConnectionUrl(
        validateEnvVar(
          "HOSPITAL_DATABASE_URL",
          process.env.HOSPITAL_DATABASE_URL,
        ),
      ),
    },
  },
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

// Apply tenant isolation middleware
sharedHospitalDb.$use(async (params, next) => {
  // This middleware will be enhanced to enforce tenant isolation
  // For now, it's a placeholder for future implementation
  return next(params);
});

// Cache for Isolated Hospital Tenant Clients
const hospitalClients = new Map<string, HospitalClient>();

export type HospitalTenantContext = {
  db: HospitalClient; // Data Plane (Patients, Appointments, Insurance, TPA, etc.)
  management: typeof managementDb; // Control Plane (Tenants, Licenses)
  isIsolated: boolean; // Whether using isolated DB (true) or shared DB (false)
  tenantId: string; // Tenant ID for context
};

/**
 * Retrieves the correct database context for a hospital tenant.
 *
 * This function provides access to the India-first hospital schema with comprehensive
 * support for multi-tier pricing, TPA/insurance workflows, government schemes,
 * ABDM compliance, GST compliance, and operational features.
 *
 * @param tenantId - The unique identifier for the hospital tenant
 * @returns HospitalTenantContext with database client and metadata
 *
 * @example
 * ```typescript
 * const { db, management, isIsolated } = await getHospitalTenantContext(tenantId);
 *
 * // Query patients for this tenant
 * const patients = await db.patient.findMany({
 *   where: { tenantId }
 * });
 *
 * // Query insurance claims
 * const claims = await db.insuranceClaim.findMany({
 *   where: { tenantId, status: 'PRE_AUTH_PENDING' }
 * });
 * ```
 */
export async function getHospitalTenantContext(
  tenantId: string,
): Promise<HospitalTenantContext> {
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
      `[HOSPITAL_CONTEXT] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
    );
  }

  // 2. Determine Data Plane Client
  let dbClient: HospitalClient;

  if (tenant.deploymentModel !== "isolated") {
    // Shared Mode: Use shared hospital DB
    dbClient = sharedHospitalDb;
  } else {
    // Isolated Mode: Check cache or create new
    if (hospitalClients.has(tenantId)) {
      dbClient = hospitalClients.get(tenantId)!;
    } else {
      console.log(
        `[Hospital DB Factory] Initializing Isolated Hospital Client for Tenant ${tenantId}`,
      );

      // Use DatabaseConfigurationService to get properly decrypted credentials
      const { DatabaseConfigurationService } =
        await import("@healthai/services");

      const config =
        await DatabaseConfigurationService.getConfiguration(tenantId);

      if (!config) {
        throw new Error(
          `[HOSPITAL_CONTEXT] Tenant ${tenantId} is configured for ISOLATED deployment but missing database configuration. Ensure database provisioning completed successfully and connection details are stored.`,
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
      const url = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}/${config.database}?sslmode=${sslMode}&connection_limit=${HOSPITAL_POOL_CONFIG.connection_limit}&pool_timeout=${HOSPITAL_POOL_CONFIG.pool_timeout}&connect_timeout=10`;

      dbClient = new HospitalClient({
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

      hospitalClients.set(tenantId, dbClient);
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
 * Disconnects all hospital database clients
 * Should be called on application shutdown
 */
export async function disconnectHospitalClients() {
  console.log("[Hospital DB Factory] Disconnecting all hospital clients...");

  // Disconnect shared client
  await sharedHospitalDb.$disconnect();

  // Disconnect tenant-specific clients
  for (const [tenantId, client] of Array.from(hospitalClients.entries())) {
    await client.$disconnect();
    console.log(
      `[Hospital DB Factory] Disconnected Hospital client for tenant ${tenantId}`,
    );
  }

  // Clear cache
  hospitalClients.clear();

  console.log("[Hospital DB Factory] All hospital clients disconnected");
}

/**
 * Registers process termination handlers for hospital clients
 * Should be called once during application startup
 *
 * @example
 * ```typescript
 * // In your app's main entry point (e.g., server.ts or app startup)
 * import { registerHospitalDisconnectHandlers } from '@healthai/database'
 * registerHospitalDisconnectHandlers()
 * ```
 */
export function registerHospitalDisconnectHandlers() {
  if (typeof process === "undefined") return;

  process.on("beforeExit", async () => {
    await disconnectHospitalClients();
  });

  process.on("SIGINT", async () => {
    await disconnectHospitalClients();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await disconnectHospitalClients();
    process.exit(0);
  });
}
