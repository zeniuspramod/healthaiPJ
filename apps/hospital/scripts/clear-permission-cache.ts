#!/usr/bin/env npx tsx
/**
 * Clear Permission Cache Script
 *
 * Clears the Redis permission cache for a specific user or all users.
 * Useful after updating permissions or roles.
 *
 * Usage:
 *   npx tsx scripts/clear-permission-cache.ts <tenantId> [userId]
 *   npx tsx scripts/clear-permission-cache.ts <tenantId> all
 */

import { getRedisClient } from "@healthai/services";

const RBAC_CACHE_KEY_PREFIX = "rbac:permissions:";

async function clearPermissionCache(
  tenantId: string,
  userId?: string,
): Promise<void> {
  const redis = getRedisClient();

  if (userId && userId !== "all") {
    // Clear cache for specific user
    const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;
    const deleted = await redis.del(cacheKey);
    console.log(
      `[Permission Cache] ${deleted ? "✅ Cleared" : "⏭️  Not found"} cache for user: ${userId}`,
    );
  } else {
    // Clear cache for all users in tenant
    const pattern = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:*`;
    const keys = await redis.keys(pattern);

    if (keys.length === 0) {
      console.log(
        `[Permission Cache] No cached permissions found for tenant: ${tenantId}`,
      );
      return;
    }

    const deleted = await redis.del(...keys);
    console.log(
      `[Permission Cache] ✅ Cleared ${deleted} permission cache entries for tenant: ${tenantId}`,
    );
  }
}

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  const userId = process.argv[3];

  if (!tenantId) {
    console.error(
      "Usage: npx tsx scripts/clear-permission-cache.ts <tenantId> [userId|all]",
    );
    console.error("\nExamples:");
    console.error(
      "  Clear for specific user:  npx tsx scripts/clear-permission-cache.ts <tenantId> <userId>",
    );
    console.error(
      "  Clear for all users:      npx tsx scripts/clear-permission-cache.ts <tenantId> all",
    );
    process.exit(1);
  }

  try {
    console.log(`[Permission Cache] Starting for tenant: ${tenantId}`);
    await clearPermissionCache(tenantId, userId);
    console.log("[Permission Cache] Done");
    process.exit(0);
  } catch (error) {
    console.error("[Permission Cache] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
