/**
 * Environment Variable Loader for TurboRepo Monorepo
 *
 * This file ensures that all apps load environment variables from the ROOT .env file,
 * not from individual app directories.
 *
 * Usage: Import this at the top of next.config.ts in each app:
 * import './env-loader'
 */

import { config } from "dotenv";
import { resolve } from "path";

// Load .env from monorepo root (two levels up from apps/[app-name])
const rootEnvPath = resolve(__dirname, "../../.env");

config({ path: rootEnvPath });

console.info(`[env-loader] Loaded environment variables from: ${rootEnvPath}`);
console.info(
  `[env-loader] APPLICATION_DATABASE_URL: ${process.env.APPLICATION_DATABASE_URL ? "✓ Loaded" : "✗ Missing"}`,
);
console.info(
  `[env-loader] MANAGEMENT_DATABASE_URL: ${process.env.MANAGEMENT_DATABASE_URL ? "✓ Loaded" : "✗ Missing"}`,
);
