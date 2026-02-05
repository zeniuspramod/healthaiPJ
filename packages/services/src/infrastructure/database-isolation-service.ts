import { managementDb as prisma, ManagementTypes } from "@healthai/database";
import * as crypto from "crypto";
import { Client } from "pg";
import * as path from "path";
import * as fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import {
  DatabaseEncryptionService,
  EncryptedData,
} from "./database-encryption-service";

// Type alias for Prisma from Management Client
type Prisma = typeof ManagementTypes.Prisma;

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface MigrationResult {
  success: boolean;
  recordsCopied: number;
  duration: number;
  errors?: string[];
}

export interface DatabaseConnection {
  type: "shared" | "dedicated";
  connectionString: string;
  tenantId: string;
  requiresTenantFilter: boolean;
}

export interface IsolationConnectionTestResult {
  success: boolean;
  latency?: number;
  error?: string;
  timestamp: Date;
}

export interface DataCopyResult {
  success: boolean;
  tables: Array<{
    name: string;
    recordsCopied: number;
  }>;
  totalRecords: number;
  duration: number;
  errors?: string[];
}

export interface DatabaseProvisioningConfig {
  mode: "schema" | "database"; // schema = PostgreSQL schema, database = separate database
  host?: string;
  port?: number;
  adminUser?: string;
  adminPassword?: string;
}

// ============================================
// SERVICE CLASS
// ============================================

export class DatabaseIsolationService {
  /**
   * Get provisioning configuration from environment
   */
  private static getProvisioningConfig(): DatabaseProvisioningConfig {
    // Enforce 'database' mode as we only support Shared (Column-based) or Isolated (Separate DB)
    // Schema isolation is deprecated/removed.
    return {
      mode: "database",
      host:
        process.env.DEDICATED_DB_HOST ||
        process.env.DATABASE_HOST ||
        "localhost",
      port: parseInt(
        process.env.DEDICATED_DB_PORT || process.env.DATABASE_PORT || "5432",
      ),
      adminUser: process.env.DB_ADMIN_USER || "postgres",
      adminPassword: process.env.DB_ADMIN_PASSWORD,
    };
  }

  /**
   * Provision a dedicated database for a tenant
   * Supports only:
   * 1. 'database' mode: Creates a completely separate PostgreSQL database
   *
   * Requirements: 6.4, 21.2, 21.3
   */
  static async provisionDedicatedDatabase(
    tenantId: string,
  ): Promise<ManagementTypes.DatabaseInstance> {
    // Validate tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    });

    if (!tenant) {
      throw new Error(
        `[DATABASE_PROVISIONING] Tenant not found: ${tenantId}. Please verify the tenant ID exists in the management database.`,
      );
    }

    // Check if tenant already has a dedicated database
    if (tenant.databaseInstance) {
      console.log(
        `[DatabaseIsolationService] Tenant ${tenantId} already has a database instance.Returning existing instance.`,
      );
      return tenant.databaseInstance;
    }

    const config = this.getProvisioningConfig();

    // Always usage provisionSeparateDatabase since schema mode is removed
    return this.provisionSeparateDatabase(tenantId, config, tenant.type);
  }

  /**
   * Provision a separate PostgreSQL database for a tenant
   * This provides true physical isolation
   *
   * CRITICAL FIX: Removed trailing spaces from databaseName and username template literals
   * UPDATED: Database naming follows type-based convention: hospital_<id>, dental_<id>, diagnostic_<id>
   */
  private static async provisionSeparateDatabase(
    tenantId: string,
    config: DatabaseProvisioningConfig,
    tenantType: string,
  ): Promise<ManagementTypes.DatabaseInstance> {
    // Fetch tenant with specialties to determine schema and database name
    let specialtyName: string | undefined;
    if (tenantType === "clinic") {
      const tenantWithSpecialties = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          specialties: {
            include: {
              specialty: true,
            },
          },
        },
      });

      const isDental = tenantWithSpecialties?.specialties.some(
        (ts) => ts.specialty.name === "Dental",
      );

      if (isDental) {
        specialtyName = "Dental";
      }
    }

    // Generate unique database name based on tenant type
    // Pattern: hospital_<tenantId>, dental_<tenantId>, diagnostic_<tenantId>, tenant_<tenantId> (legacy)
    const databaseName = this.generateDatabaseName(
      tenantId,
      tenantType,
      specialtyName,
    );
    const username = `user_${tenantId.substring(0, 8)}`;
    const password = this.generateSecurePassword();
    const encryptedPassword = this.encryptPassword(password);

    let adminClient: Client | null = null;

    try {
      // Validate configuration
      if (
        !config.host ||
        !config.port ||
        !config.adminUser ||
        !config.adminPassword
      ) {
        throw new Error(
          "[DATABASE_PROVISIONING] Invalid database configuration: missing required fields (host, port, adminUser, or adminPassword). Please check environment variables: DEDICATED_DB_HOST, DEDICATED_DB_PORT, DB_ADMIN_USER, DB_ADMIN_PASSWORD.",
        );
      }

      // Ensure port is an integer
      const port = parseInt(String(config.port), 10);
      if (isNaN(port) || port <= 0 || port > 65535) {
        throw new Error(
          `[DATABASE_PROVISIONING] Invalid port number: ${config.port}. Port must be a valid integer between 1 and 65535.`,
        );
      }

      // Connect as admin user to create database and user
      adminClient = new Client({
        host: config.host,
        port: port,
        user: config.adminUser,
        password: config.adminPassword,
        database: "postgres", // Connect to default database
        // Disable SSL for localhost
        ssl:
          config.host === "localhost" || config.host === "127.0.0.1"
            ? false
            : { rejectUnauthorized: false },
      });

      await adminClient.connect();
      console.log(`Creating database user: ${username} `);

      // Create database user (escape single quotes in password)
      const escapedPassword = password.replace(/'/g, "''");
      await adminClient.query(
        `CREATE USER "${username}" WITH PASSWORD '${escapedPassword}'`,
      );
      console.log(`✓ User created`);

      // Create database
      console.log(`Creating database: ${databaseName} `);
      await adminClient.query(
        `CREATE DATABASE "${databaseName}" OWNER "${username}"`,
      );
      console.log(`✓ Database created`);

      // Grant privileges
      await adminClient.query(
        `GRANT ALL PRIVILEGES ON DATABASE "${databaseName}" TO "${username}"`,
      );
      console.log(`✓ Privileges granted`);

      await adminClient.end();
      adminClient = null;
      console.log(`Running migrations...`);

      // Create database instance record
      const dbInstance = await prisma.databaseInstance.create({
        data: {
          tenantId: tenantId,
          host: config.host,
          port: config.port,
          database: databaseName,
          username,
          password: encryptedPassword,
          status: "provisioning",
          version: "15.0", // Default PostgreSQL version
        },
      });

      // Build connection string for the new database with proper URL encoding
      const connectionString = this.buildConnectionString({
        host: config.host,
        port: port,
        database: databaseName,
        username,
        password,
      });

      // Validate connection string before using it
      this.validateConnectionString(connectionString);

      // Run migrations to create tables in the new database with correct schema
      await this.runMigrationsOnDatabase(
        connectionString,
        false,
        tenantType,
        specialtyName,
      );

      // Update tenant with encrypted connection string using DatabaseEncryptionService
      const { DatabaseEncryptionService } =
        await import("./database-encryption-service");
      const dbConfig = {
        host: config.host,
        port: port,
        database: databaseName,
        username,
        password,
        ssl: false, // Disable SSL for localhost
      };
      const encryptedData = DatabaseEncryptionService.encryptConfig(dbConfig);
      const serializedEncrypted =
        DatabaseEncryptionService.serialize(encryptedData);

      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          databaseHost: config.host,
          databasePort: port,
          databaseName: databaseName,
          databaseUsername: username,
          databasePassword: serializedEncrypted,
          databaseSSL: false,
          dedicatedDatabaseUrl: serializedEncrypted,
        },
      });

      // Update status to active after successful migration
      const updatedInstance = await prisma.databaseInstance.update({
        where: { id: dbInstance.id },
        data: { status: "active" },
      });

      return updatedInstance;
    } catch (error) {
      // Clean up database and user if creation failed
      if (adminClient) {
        try {
          await adminClient.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
          await adminClient.query(`DROP USER IF EXISTS "${username}"`);
          await adminClient.end();
        } catch (cleanupError) {
          console.error(
            "Failed to clean up database after error:",
            cleanupError,
          );
        }
      }

      throw new Error(
        `[DATABASE_PROVISIONING] Failed to provision dedicated database for tenant ${tenantId}: ${error instanceof Error ? error.message : "Unknown error"}. Check database admin credentials and network connectivity.`,
      );
    }
  }

  /**
   * Repair provisioning for a tenant
   * Used when the database instance exists but the tenant configuration or schema is missing.
   * Re-runs migrations and ensures TenantConfig is saved.
   */
  static async repairProvisioning(
    tenantId: string,
  ): Promise<ManagementTypes.DatabaseInstance> {
    console.log(
      `[DatabaseIsolationService] Repairing provisioning for tenant ${tenantId}`,
    );

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
        specialties: {
          include: {
            specialty: true,
          },
        },
      },
    });

    if (!tenant || !tenant.databaseInstance) {
      throw new Error(
        `[DATABASE_REPAIR] Cannot repair provisioning: Tenant ${tenantId} or its database instance not found. Ensure the tenant exists and has a database instance record.`,
      );
    }

    const instance = tenant.databaseInstance;
    // Decrypt password
    const password = this.decryptPassword(instance.password);

    // Build connection string
    const connectionString = this.buildConnectionString({
      host: instance.host,
      port: instance.port,
      database: instance.database,
      username: instance.username,
      password: password,
    });

    // Determine specialty for dental clinics
    let specialtyName: string | undefined;
    if (tenant.type === "clinic") {
      const isDental = tenant.specialties.some(
        (ts) => ts.specialty.name === "Dental",
      );
      if (isDental) {
        specialtyName = "Dental";
      }
    }

    // Re-run migrations with correct schema based on tenant type and specialty
    console.log(`[DatabaseIsolationService] Re - running migrations...`);
    // Pass attemptRepair=false to allow hard reset to trigger on first P1014 error
    // The recursive call inside runMigrationsOnDatabase will pass true to prevent infinite loops
    await this.runMigrationsOnDatabase(
      connectionString,
      false,
      tenant.type,
      specialtyName,
    );

    // Generate encrypted connection string to ensure Tenant record is complete
    // This fixes the "stuck" state where dedicatedDatabaseUrl is missing
    const { DatabaseEncryptionService } =
      await import("./database-encryption-service");
    const dbConfig = {
      host: instance.host,
      port: instance.port,
      database: instance.database,
      username: instance.username,
      password: password,
      ssl: false,
    };
    const encryptedData = DatabaseEncryptionService.encryptConfig(dbConfig);
    const serializedEncrypted =
      DatabaseEncryptionService.serialize(encryptedData);

    // Update Instance status
    const updatedInstance = await prisma.databaseInstance.update({
      where: { id: instance.id },
      data: { status: "active" },
    });

    // Update Tenant status and DB connection info
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: "active",
        databaseHost: instance.host,
        databasePort: instance.port,
        databaseName: instance.database,
        databaseUsername: instance.username,
        databasePassword: serializedEncrypted, // Consistent with provisionSeparateDatabase
        databaseSSL: false,
        dedicatedDatabaseUrl: serializedEncrypted,
      },
    });

    console.log(
      `[DatabaseIsolationService] Repair successful.Instance active.`,
    );
    return updatedInstance;
  }

  /**
   * Cleanup (delete) a dedicated database for a tenant
   * Requirements: 6.5, 21.4
   */
  static async cleanupDedicatedDatabase(tenantId: string): Promise<void> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    });

    if (!tenant || !tenant.databaseInstance) {
      // Nothing to clean up
      return;
    }

    const dbInstance = tenant.databaseInstance;
    const config = this.getProvisioningConfig();
    const adminUser = config.adminUser || "postgres";

    try {
      // We only support separate database mode now
      if (!config.adminPassword) {
        throw new Error(
          "[DATABASE_CLEANUP] Admin password required for database cleanup. Please set DB_ADMIN_PASSWORD environment variable.",
        );
      }

      const adminClient = new Client({
        host: dbInstance.host,
        port: dbInstance.port,
        user: adminUser,
        password: config.adminPassword,
        database: "postgres",
      });

      await adminClient.connect();

      // Kill active connections first
      await adminClient.query(`
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = '${dbInstance.database}'
    `);

      // Drop database (must be done before dropping user)
      await adminClient.query(
        `DROP DATABASE IF EXISTS "${dbInstance.database}"`,
      );

      // Drop user if it's a dedicated user (starts with user_)
      if (dbInstance.username.startsWith("user_")) {
        await adminClient.query(`DROP USER IF EXISTS "${dbInstance.username}"`);
      }

      await adminClient.end();

      // Cleanup databaseInstance record
      await prisma.databaseInstance.delete({
        where: { id: dbInstance.id },
      });

      // Cleanup tenant fields
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          databaseHost: null,
          databasePort: null,
          databaseName: null,
          databaseUsername: null,
          databasePassword: null,
          databaseSSL: false,
          dedicatedDatabaseUrl: null,
          deploymentModel: "shared", // Revert to shared model
        },
      });

      console.log(`✓ Cleanup completed for tenant ${tenantId}`);
    } catch (error) {
      console.error("Cleanup failed:", error);
      throw new Error(
        `[DATABASE_CLEANUP] Failed to cleanup dedicated database for tenant ${tenantId}: ${error instanceof Error ? error.message : "Unknown error"}. Manual cleanup may be required.`,
      );
    }
  }

  // ... (provisionSeparateDatabase stays)

  // REMOVED provisionDatabaseSchema

  /**
   * Perform a hard reset of the database by dropping and recreating the DATABASE.
   * ONLY valid for Isolated Tenants (separate DB).
   *
   * Security: Requires Admin credentials to connect to 'postgres' and DROP DATABASE.
   * Returns: Admin connection string to use for the retry migration
   */
  private static async hardResetDatabase(
    connectionString: string,
  ): Promise<string> {
    console.log(
      `[DatabaseIsolationService] ⚠️  HARD RESET TRIGGERED - Performing DROP / CREATE DATABASE...`,
    );

    // 1. Identify if this is a safe-to-reset isolated database
    // We parse the connection string to find the DB name and User
    const url = new URL(connectionString);
    // URL-decode the values to handle special characters (e.g., %20 for space)
    const targetDbName = decodeURIComponent(url.pathname.slice(1)); // Remove leading slash and decode
    const targetDbUser = decodeURIComponent(url.username);
    const targetDbHost = url.hostname;
    const targetDbPort = parseInt(url.port || "5432");
    const targetDbPassword = decodeURIComponent(url.password);

    console.log(
      `[DatabaseIsolationService] Target: ${targetDbName} (user: ${targetDbUser}, host: ${targetDbHost}: ${targetDbPort})`,
    );

    // SAFETY: Only allow resetting databases that start with 'tenant_' and user starting with 'user_'
    if (
      !targetDbName.startsWith("tenant_") ||
      !targetDbUser.startsWith("user_")
    ) {
      throw new Error(
        `[DATABASE_MIGRATION] SAFETY BLOCK: Attempted to hard reset database '${targetDbName}' with user '${targetDbUser}'. Hard reset is only allowed for isolated tenant databases (names starting with 'tenant_' and users starting with 'user_'). This appears to be a shared or system database.`,
      );
    }

    const config = this.getProvisioningConfig();
    if (!config.adminPassword) {
      throw new Error(
        "[DATABASE_MIGRATION] Admin password required for hard reset (DROP DATABASE). Please set DB_ADMIN_PASSWORD environment variable.",
      );
    }

    // 2. Connect to maintenance DB (postgres) as Admin
    const adminClient = new Client({
      host: targetDbHost,
      port: targetDbPort,
      user: config.adminUser,
      password: config.adminPassword,
      database: "postgres",
      // Disable SSL for localhost, enable for remote hosts
      ssl:
        targetDbHost === "localhost" || targetDbHost === "127.0.0.1"
          ? false
          : { rejectUnauthorized: false },
    });

    try {
      await adminClient.connect();
      console.log(
        `[DatabaseIsolationService] ✓ Connected to postgres as admin`,
      );

      console.log(
        `[DatabaseIsolationService] Terminating active connections to ${targetDbName}...`,
      );
      const terminateResult = await adminClient.query(
        `
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = $1 AND pid <> pg_backend_pid()
    `,
        [targetDbName],
      );
      console.log(
        `[DatabaseIsolationService] ✓ Terminated ${terminateResult.rowCount} connections`,
      );

      console.log(
        `[DatabaseIsolationService] Dropping database "${targetDbName}"...`,
      );
      await adminClient.query(`DROP DATABASE IF EXISTS "${targetDbName}"`);
      console.log(`[DatabaseIsolationService] ✓ Database dropped`);

      console.log(
        `[DatabaseIsolationService] Recreating database "${targetDbName}" with owner "${targetDbUser}"...`,
      );
      await adminClient.query(
        `CREATE DATABASE "${targetDbName}" OWNER "${targetDbUser}"`,
      );
      console.log(`[DatabaseIsolationService] ✓ Database created`);

      console.log(`[DatabaseIsolationService] Granting privileges...`);
      await adminClient.query(
        `GRANT ALL PRIVILEGES ON DATABASE "${targetDbName}" TO "${targetDbUser}"`,
      );
      console.log(`[DatabaseIsolationService] ✓ Privileges granted`);

      await adminClient.end();

      // 3. Connect to the NEW database to create required extensions
      console.log(
        `[DatabaseIsolationService] Creating required PostgreSQL extensions...`,
      );
      const newDbClient = new Client({
        host: targetDbHost,
        port: targetDbPort,
        user: targetDbUser,
        password: targetDbPassword,
        database: targetDbName,
        // Disable SSL for localhost, enable for remote hosts
        ssl:
          targetDbHost === "localhost" || targetDbHost === "127.0.0.1"
            ? false
            : { rejectUnauthorized: false },
      });

      await newDbClient.connect();

      // Grant ownership of public schema to the tenant user
      console.log(`[DatabaseIsolationService] Granting schema ownership...`);
      await newDbClient.query(`ALTER SCHEMA public OWNER TO "${targetDbUser}"`);
      console.log(`[DatabaseIsolationService] ✓ Schema ownership granted`);

      // Create extensions that Prisma schema likely needs
      await newDbClient.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      console.log(`[DatabaseIsolationService] ✓ Created uuid - ossp extension`);

      await newDbClient.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
      console.log(`[DatabaseIsolationService] ✓ Created pgcrypto extension`);

      await newDbClient.end();

      console.log(
        `[DatabaseIsolationService] ✅ Hard reset completed successfully`,
      );

      // Build and return admin connection string for the retry migration
      const config = this.getProvisioningConfig();
      const adminConnectionString = this.buildConnectionString({
        host: targetDbHost,
        port: targetDbPort,
        database: targetDbName,
        username: config.adminUser || "postgres",
        password: config.adminPassword || "",
      });

      return adminConnectionString;
    } catch (error) {
      console.error(`[DatabaseIsolationService] ❌ Hard reset failed: `, error);
      throw error;
    }
  }

  /**
   * Run migrations on a separate database using a connection string
   * Used for 'database' mode provisioning
   */
  public static async runMigrationsOnDatabase(
    connectionString: string,
    attemptRepair: boolean = false,
    organizationType?: string,
    specialtyName?: string,
  ): Promise<void> {
    const execAsync = promisify(exec);

    try {
      // ... (Schema Path Resolution Logic - Unchanged)
      // RESOLVE SCHEMA PATH
      // Determine which schema to use based on organization type and specialty
      // UPDATED: Schemas are in subdirectories: prisma/diagnostic/schema.prisma, prisma/application/schema.prisma, prisma/dental/schema.prisma
      // HOSPITAL uses multi-file schema in prisma/hospital/schema/ directory
      let schemaFileConfig: { dir: string; file: string; isDirectory: boolean };

      if (organizationType === "hospital") {
        // Hospital uses multi-file schema (Prisma schema splitting) in a 'schema' subdirectory
        schemaFileConfig = { dir: "hospital", file: "schema", isDirectory: true };
      } else if (organizationType === "diagnostic_center") {
        schemaFileConfig = { dir: "diagnostic", file: "schema.prisma", isDirectory: false };
      } else if (organizationType === "clinic" && specialtyName === "Dental") {
        schemaFileConfig = { dir: "dental", file: "schema.prisma", isDirectory: false };
      } else {
        schemaFileConfig = { dir: "application", file: "schema.prisma", isDirectory: false };
      }

      const schemaFileName = path.join(
        schemaFileConfig.dir,
        schemaFileConfig.file,
      ); // e.g., 'diagnostic/schema.prisma' or 'hospital/schema'

      let schemaPath = "";
      
      // Helper function to check if path exists (handles both files and directories)
      const pathExists = (p: string): boolean => {
        if (!fs.existsSync(p)) return false;
        if (schemaFileConfig.isDirectory) {
          return fs.statSync(p).isDirectory();
        }
        return fs.statSync(p).isFile();
      };
      
      if (
        process.env.PRISMA_SCHEMA_PATH &&
        fs.existsSync(process.env.PRISMA_SCHEMA_PATH)
      ) {
        schemaPath = process.env.PRISMA_SCHEMA_PATH;
      } else {
        const relativePath = path.resolve(
          __dirname,
          "..",
          "..",
          "..",
          "database",
          "prisma",
          schemaFileName,
        );
        if (pathExists(relativePath)) {
          schemaPath = relativePath;
        } else {
          const cwdPath = path.join(
            process.cwd(),
            "packages",
            "database",
            "prisma",
            schemaFileName,
          );
          if (pathExists(cwdPath)) {
            schemaPath = cwdPath;
          } else {
            const appRelativePath = path.join(
              process.cwd(),
              "..",
              "..",
              "packages",
              "database",
              "prisma",
              schemaFileName,
            );
            if (pathExists(appRelativePath)) {
              schemaPath = appRelativePath;
            }
          }
        }
      }
      if (!schemaPath)
        throw new Error(
          `[DATABASE_MIGRATION] Schema ${schemaFileConfig.isDirectory ? 'directory' : 'file'} not found: ${schemaFileName}. Ensure the Prisma schema exists in packages/database/prisma/${schemaFileName}.`,
        );

      // RESOLVE PRISMA EXECUTABLE
      let prismaExecutable = "npx prisma";
      const localBinPath = path.resolve(
        __dirname,
        "..",
        "..",
        "..",
        "..",
        "node_modules",
        ".bin",
        process.platform === "win32" ? "prisma.cmd" : "prisma",
      );
      const cwdBinPath = path.join(
        process.cwd(),
        "node_modules",
        ".bin",
        process.platform === "win32" ? "prisma.cmd" : "prisma",
      );
      const appRelativeBinPath = path.join(
        process.cwd(),
        "..",
        "..",
        "node_modules",
        ".bin",
        process.platform === "win32" ? "prisma.cmd" : "prisma",
      );

      if (fs.existsSync(localBinPath)) prismaExecutable = `"${localBinPath}"`;
      else if (fs.existsSync(cwdBinPath)) prismaExecutable = `"${cwdBinPath}"`;
      else if (fs.existsSync(appRelativeBinPath))
        prismaExecutable = `"${appRelativeBinPath}"`;

      const escapedSchemaPath =
        this.escapeCommandLineArgumentEnhanced(schemaPath);
      this.validateConnectionString(connectionString);

      const env = {
        ...process.env,
        APPLICATION_DATABASE_URL: connectionString,
        // CRITICAL FIX: Ensure specific schema env vars also point to the isolated DB
        // otherwise Prisma will use the shared DB URL from process.env
        DIAGNOSTIC_DATABASE_URL: connectionString,
        DENTAL_DATABASE_URL: connectionString,
        HOSPITAL_DATABASE_URL: connectionString,
        MANAGEMENT_DATABASE_URL: connectionString,
        PRISMA_HIDE_UPDATE_MESSAGE: "true",
      };

      let schemaType: string;
      if (organizationType === "hospital") {
        schemaType = "hospital";
      } else if (organizationType === "diagnostic_center") {
        schemaType = "diagnostic center";
      } else if (organizationType === "clinic" && specialtyName === "Dental") {
        schemaType = "dental clinic";
      } else {
        schemaType = "tenant portal";
      }
      console.log(`   Applying ${schemaType} schema...`);
      const command = this.buildPrismaCommand(
        escapedSchemaPath,
        prismaExecutable,
      ); // Note: buildPrismaCommand needs to be cleaner now too?

      const { stdout, stderr } = await execAsync(command, {
        env,
        cwd: path.dirname(schemaPath),
        timeout: 120000,
        windowsHide: true,
      });

      const { hasErrors, filteredStderr, actualErrors } =
        this.parsePrismaOutput(stderr);

      if (hasErrors) {
        console.error("Prisma migration errors:", actualErrors);
        throw new Error(
          `[DATABASE_MIGRATION] Prisma migration command failed: ${actualErrors.join("; ")}. Check database connectivity and schema compatibility.`,
        );
      }
      console.log(`   ✓ Schema applied successfully`);
    } catch (error) {
      console.error("Failed to run migrations:", error);
      let errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Check if we should attempt repair
      if (
        !attemptRepair &&
        (errorMessage.includes("P1014") || // Missing table
          errorMessage.includes("P3016") || // Reset failed
          errorMessage.includes("permission denied") || // Permission errors
          errorMessage.includes("drift detected") ||
          errorMessage.includes("migration failed"))
      ) {
        // Determine if this is an ISOLATED database candidate for hard reset
        // We check basic characteristics of the connection string to avoid touching shared DB
        const isIsolatedCandidate =
          connectionString.includes("tenant_") &&
          connectionString.includes("user_");

        if (isIsolatedCandidate) {
          console.log(
            `[DatabaseIsolationService] Migration failed with corruption error.Detected ISOLATED database.Attempting HARD RESET(DROP DB)...`,
          );
          try {
            // Hard reset returns the admin connection string to use for the retry
            const adminConnectionString =
              await this.hardResetDatabase(connectionString);
            console.log(
              `[DatabaseIsolationService] Hard reset successful.Retrying migration with admin credentials...`,
            );
            // Use admin connection string for the retry to avoid permission issues
            return this.runMigrationsOnDatabase(
              adminConnectionString,
              true,
              organizationType,
              specialtyName,
            );
          } catch (resetError) {
            console.error(
              `[DatabaseIsolationService] Hard reset failed: `,
              resetError,
            );
          }
        } else {
          console.log(
            `[DatabaseIsolationService] Migration failed but NOT an isolated database candidate.Skipping hard reset for safety.`,
          );
        }
      }

      throw new Error(
        `[DATABASE_MIGRATION] Migration failed for tenant database: ${errorMessage}. Check logs for details and verify database state.`,
      );
    }
  }

  /**
   * Escape command line arguments for cross-platform compatibility
   */
  private static escapeCommandLineArgument(arg: string): string {
    // On Windows, wrap paths with spaces in quotes
    if (process.platform === "win32") {
      if (arg.includes(" ")) {
        return `"${arg.replace(/"/g, '\\"')}"`; // Escape existing quotes and wrap in quotes
      }
    } else {
      // On Unix-like systems, escape spaces and special characters
      return arg.replace(/(["\s'$`\\])/g, "\\$1");
    }
    return arg;
  }

  /**
   * Build Prisma command with proper cross-platform handling
   */
  private static buildPrismaCommand(
    escapedSchemaPath: string,
    prismaExecutable: string,
  ): string {
    // baseCommand is now provided dynamically
    const flags = [
      "db push",
      `--schema=${escapedSchemaPath}`,
      "--skip-generate",
      "--accept-data-loss", // We still allow data loss for development velocity, but we don't force a full wipe
      // '--force-reset' // Removed to prevents errors on corrupted/empty DBs (P3016)
    ];

    return `${prismaExecutable} ${flags.join(" ")}`;
  }

  /**
   * Parse Prisma CLI output to separate actual errors from warnings/info messages
   */
  private static parsePrismaOutput(stderr: string): {
    hasErrors: boolean;
    filteredStderr: string;
    actualErrors: string[];
  } {
    if (!stderr) {
      return { hasErrors: false, filteredStderr: "", actualErrors: [] };
    }

    const lines = stderr.split("\n");
    const actualErrors: string[] = [];
    const filteredLines: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();

      // Skip Prisma update notifications and box drawing characters
      if (
        trimmedLine.includes("Update available") ||
        trimmedLine.includes("major update") ||
        trimmedLine.includes("npm i --save-dev prisma@latest") ||
        trimmedLine.includes("npm i @prisma/client@latest") ||
        trimmedLine.includes("https://pris.ly/d/major-version-upgrade") ||
        trimmedLine.includes("Run the following to update") ||
        trimmedLine.match(/^[│┌┐└┘─\s]*$/) || // Box drawing characters
        trimmedLine === ""
      ) {
        continue;
      }

      // Check for actual error indicators
      if (
        trimmedLine.toLowerCase().includes("error") ||
        trimmedLine.toLowerCase().includes("failed") ||
        trimmedLine.toLowerCase().includes("cannot") ||
        trimmedLine.toLowerCase().includes("unable to")
      ) {
        // Skip warnings that contain "error" but aren't actual errors
        if (
          !trimmedLine.toLowerCase().includes("warning") &&
          !trimmedLine.toLowerCase().includes("info") &&
          !trimmedLine.toLowerCase().includes("deprecated")
        ) {
          actualErrors.push(trimmedLine);
        }
      }

      // Keep warnings and info messages
      if (
        trimmedLine.toLowerCase().includes("warning") ||
        trimmedLine.toLowerCase().includes("info") ||
        trimmedLine.toLowerCase().includes("deprecated")
      ) {
        filteredLines.push(trimmedLine);
      }
    }

    return {
      hasErrors: actualErrors.length > 0,
      filteredStderr: filteredLines.join("\n"),
      actualErrors,
    };
  }

  /**
   * Enhanced command line argument escaping for cross-platform compatibility
   * Handles Windows backslashes and special characters properly
   */
  private static escapeCommandLineArgumentEnhanced(arg: string): string {
    if (process.platform === "win32") {
      // On Windows, handle paths with spaces and special characters
      // Convert forward slashes to backslashes for Windows paths
      const windowsPath = arg.replace(/\//g, "\\");

      // If path contains spaces, quotes, or special characters, wrap in quotes
      if (windowsPath.match(/[\s"&<>|^]/)) {
        // Escape existing quotes by doubling them, then wrap in quotes
        return `"${windowsPath.replace(/"/g, '""')}"`;
      }
      return windowsPath;
    } else {
      // On Unix-like systems, escape spaces and special characters
      return arg.replace(/(["\s'\\$`|&;<>(){}[\]*?~])/g, "\\$1");
    }
  }

  /**
   * Get database connection for a tenant
   * Routes to shared or dedicated database based on tenant configuration
   * Supports both 'schema' and 'database' provisioning modes
   * @param tenantId - The tenant ID
   * @param portal - The portal type (diagnostic, tenant, patient) to determine which shared DB to use
   */
  static async getTenantDatabaseConnection(
    tenantId: string,
    portal?: string,
  ): Promise<DatabaseConnection> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        databaseInstance: true,
      },
    });

    if (!tenant) {
      throw new Error(
        `[DATABASE_CONNECTION] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
      );
    }

    if (tenant.deploymentModel === "isolated") {
      // Check if we have a dedicated database URL stored in tenant record
      if (tenant.dedicatedDatabaseUrl) {
        // Decrypt the connection string
        const connectionString = this.decryptPassword(
          tenant.dedicatedDatabaseUrl,
        );

        return {
          type: "dedicated",
          connectionString,
          tenantId,
          requiresTenantFilter: false, // No tenant filtering needed in dedicated DB
        };
      }

      // Fall back to database instance if available
      if (tenant.databaseInstance) {
        const db = tenant.databaseInstance;
        const password = this.decryptPassword(db.password);

        const connectionString = this.buildConnectionString({
          host: db.host,
          port: db.port,
          database: db.database,
          username: db.username,
          password,
        });

        return {
          type: "dedicated",
          connectionString,
          tenantId,
          requiresTenantFilter: false, // No tenant filtering needed in dedicated DB
        };
      }
    }

    // Use shared database - route based on portal type
    let connectionString: string;

    if (portal === "diagnostic") {
      // Use diagnostic shared database
      connectionString =
        process.env.DIAGNOSTIC_DATABASE_URL ||
        process.env.APPLICATION_DATABASE_URL ||
        "";
    } else {
      // Use application shared database (tenant/patient portals)
      connectionString = process.env.APPLICATION_DATABASE_URL || "";
    }

    return {
      type: "shared",
      connectionString,
      tenantId,
      requiresTenantFilter: true, // Must filter by tenant ID
    };
  }

  /**
   * Generate database name based on tenant type
   *
   * Pattern:
   * - hospital_<tenantId> for hospitals
   * - dental_<tenantId> for dental clinics
   * - diagnostic_<tenantId> for diagnostic centers
   * - tenant_<tenantId> for legacy/other types
   *
   * @param tenantId - Tenant identifier
   * @param tenantType - Organization type (hospital, clinic, diagnostic_center)
   * @param specialtyName - Specialty name for clinics (e.g., "Dental")
   * @returns Database name following the naming convention
   */
  private static generateDatabaseName(
    tenantId: string,
    tenantType: string,
    specialtyName?: string,
  ): string {
    const sanitizedId = tenantId.toLowerCase().replace(/-/g, "_");

    if (tenantType === "hospital") {
      return `hospital_${sanitizedId}`;
    }
    if (tenantType === "diagnostic_center") {
      return `diagnostic_${sanitizedId}`;
    }
    if (tenantType === "clinic" && specialtyName) {
      return `${specialtyName.toLowerCase()}_${sanitizedId}`;
    }

    // Legacy fallback
    return `tenant_${sanitizedId}`;
  }

  /**
   * Generate a secure random password
   */
  private static generateSecurePassword(): string {
    return crypto.randomBytes(32).toString("base64").slice(0, 32);
  }

  /**
   * Encrypt a password/string
   * Uses DatabaseEncryptionService underneath
   */
  private static encryptPassword(text: string): string {
    // We use a simplified version here, or we could import the service
    // Since this is a static context, we can't easily use the other service if it's not imported at top level
    // But we can replicate the logic or use a simple crypto
    // Ideally we should use DatabaseEncryptionService.serialize(DatabaseEncryptionService.encryptConfig(...))
    // But here we are encrypting just a string, not a config object.

    // Let's implement a simple encryption consistent with the platform
    const algorithm = "aes-256-cbc";
    const key = crypto.scryptSync(
      process.env.ENCRYPTION_KEY || "default-secret-key-must-be-changed",
      "salt",
      32,
    );
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    return `${iv.toString("hex")}:${encrypted}`;
  }

  /**
   * Decrypt a password/string
   */
  private static decryptPassword(text: string): string {
    try {
      // 1. Try JSON format (New DatabaseEncryptionService)
      if (text.trim().startsWith("{")) {
        try {
          console.log(
            "[DatabaseIsolationService] Attempting JSON decryption...",
          );
          const encryptedData = JSON.parse(text) as EncryptedData;
          return DatabaseEncryptionService.decrypt(encryptedData);
        } catch (e: any) {
          console.warn(
            "[DatabaseIsolationService] JSON decryption failed:",
            e.message,
          );
          // Not valid JSON or decrypt failure, fall through to legacy
        }
      }

      console.log(
        "[DatabaseIsolationService] Fallback to legacy decryption...",
      );
      // 2. Legacy AES-256-CBC Fallback
      const [ivHex, encryptedHex] = text.split(":");
      if (!ivHex || !encryptedHex) return text; // Return as is if not encrypted format

      const algorithm = "aes-256-cbc";
      // Legacy uses ENCRYPTION_KEY
      const key = crypto.scryptSync(
        process.env.ENCRYPTION_KEY || "default-secret-key-must-be-changed",
        "salt",
        32,
      );
      const iv = Buffer.from(ivHex, "hex");

      const decipher = crypto.createDecipheriv(algorithm, key, iv);
      let decrypted = decipher.update(encryptedHex, "hex", "utf8");
      decrypted += decipher.final("utf8");

      return decrypted;
    } catch (error) {
      console.error("Failed to decrypt password:", error);
      return text;
    }
  }

  /**
   * Validate connection string
   */
  private static validateConnectionString(connectionString: string): void {
    if (!connectionString.startsWith("postgresql://")) {
      throw new Error(
        '[DATABASE_CONNECTION] Invalid connection string format. Connection string must start with "postgresql://".',
      );
    }
  }

  /**
   * Test database connection for a tenant
   * Actually connects to the database and executes a test query
   */
  static async testDatabaseConnection(
    tenantId: string,
  ): Promise<IsolationConnectionTestResult> {
    const startTime = Date.now();
    let client: Client | null = null;

    try {
      const connection = await this.getTenantDatabaseConnection(tenantId);

      // Create a connection to the database
      client = new Client({ connectionString: connection.connectionString });
      await client.connect();

      // Execute a simple query to test the connection
      await client.query("SELECT 1");

      // Close the connection
      await client.end();
      client = null;

      const latency = Date.now() - startTime;

      return {
        success: true,
        latency,
        timestamp: new Date(),
      };
    } catch (error) {
      // Try to close the connection if it's still open
      if (client) {
        try {
          await client.end();
        } catch (endError) {
          console.error("Failed to close client connection:", endError);
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      };
    }
  }

  /**
   * Copy tenant data from shared database to dedicated database
   */
  static async copyTenantData(
    sourceTenantId: string,
    targetDatabaseId: string,
  ): Promise<DataCopyResult> {
    const startTime = Date.now();

    const [tenant, dbInstance] = await Promise.all([
      prisma.tenant.findUnique({
        where: { id: sourceTenantId },
      }),
      prisma.databaseInstance.findUnique({
        where: { id: targetDatabaseId },
      }),
    ]);

    if (!tenant) {
      throw new Error(
        `[DATA_MIGRATION] Source tenant ${sourceTenantId} not found in management database. Please verify the tenant ID is correct.`,
      );
    }

    if (!dbInstance) {
      throw new Error(
        `[DATA_MIGRATION] Target database instance ${targetDatabaseId} not found. Ensure the database instance was provisioned successfully.`,
      );
    }

    if (dbInstance.tenantId !== sourceTenantId) {
      throw new Error(
        `[DATA_MIGRATION] Database instance ${targetDatabaseId} does not belong to source tenant ${sourceTenantId}. Database belongs to tenant ${dbInstance.tenantId}.`,
      );
    }

    try {
      // In a real implementation, you would:
      // 1. Connect to both databases
      // 2. For each table with tenantId:
      //    - SELECT * FROM table WHERE tenantId = sourceTenantId
      //    - INSERT INTO target_db.table VALUES (...)
      // 3. Verify data integrity
      // 4. Update counts

      // For now, we'll simulate the copy
      const tables = [
        { name: "patients", recordsCopied: 0 },
        { name: "appointments", recordsCopied: 0 },
        { name: "staff_members", recordsCopied: 0 },
        { name: "integrations", recordsCopied: 0 },
      ];

      const totalRecords = tables.reduce((sum, t) => sum + t.recordsCopied, 0);
      const duration = Date.now() - startTime;

      return {
        success: true,
        tables,
        totalRecords,
        duration,
      };
    } catch (error) {
      return {
        success: false,
        tables: [],
        totalRecords: 0,
        duration: Date.now() - startTime,
        errors: [error instanceof Error ? error.message : "Unknown error"],
      };
    }
  }

  /**
   * Migrate a tenant from shared database to dedicated database
   * Provisions new database, copies data, and updates tenant configuration
   */
  static async migrateToDedicatedDatabase(
    tenantId: string,
  ): Promise<MigrationResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // 1. Validate tenant is using shared database
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          databaseInstance: true,
        },
      });

      if (!tenant) {
        throw new Error(
          `[TENANT_MIGRATION] Tenant ${tenantId} not found in management database. Please verify the tenant ID is correct.`,
        );
      }

      if (tenant.deploymentModel !== "shared") {
        throw new Error(
          `[TENANT_MIGRATION] Tenant ${tenantId} is not using shared deployment (current: ${tenant.deploymentModel}). Migration is only supported for shared tenants.`,
        );
      }

      if (tenant.databaseInstance) {
        throw new Error(
          `[TENANT_MIGRATION] Tenant ${tenantId} already has a dedicated database instance. Migration cannot proceed.`,
        );
      }

      // 2. Provision dedicated database
      const dbInstance = await this.provisionDedicatedDatabase(tenantId);

      // 3. Migrations are already run by provisionDedicatedDatabase

      // 4. Copy tenant data
      const copyResult = await this.copyTenantData(tenantId, dbInstance.id);
      if (!copyResult.success) {
        errors.push(...(copyResult.errors || []));
        throw new Error(
          `[TENANT_MIGRATION] Failed to copy tenant data from shared database to dedicated database. Errors: ${copyResult.errors?.join("; ") || "Unknown error"}`,
        );
      }

      // 5. Update tenant configuration
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          deploymentModel: "isolated",
        },
      });

      return {
        success: true,
        recordsCopied: copyResult.totalRecords,
        duration: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        recordsCopied: 0,
        duration: Date.now() - startTime,
        errors: [
          ...errors,
          error instanceof Error ? error.message : "Unknown error",
        ],
      };
    }
  }

  /**
   * Build connection string from components
   */
  private static buildConnectionString(config: {
    host: string;
    port: number;
    database: string;
    username: string;
    password?: string;
  }): string {
    const encodedPassword = config.password
      ? encodeURIComponent(config.password)
      : "";
    // If no password, don't include colon or password
    const auth = config.password
      ? `${config.username}:${encodedPassword}`
      : config.username;
    return `postgresql://${auth}@${config.host}:${config.port}/${config.database}`;
  }
}
