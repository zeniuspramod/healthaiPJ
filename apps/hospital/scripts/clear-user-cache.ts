#!/usr/bin/env npx tsx
/**
 * Clear User Permission Cache Script
 *
 * Clears the Redis cache for a specific user's permissions.
 * Use this after updating roles or permissions.
 *
 * Usage:
 *   npx tsx scripts/clear-user-cache.ts <tenantId> <userId>
 *   npx tsx scripts/clear-user-cache.ts <tenantId> --all
 */

import { getRedisClient } from "@healthai/services";

const RBAC_CACHE_KEY_PREFIX = "rbac:permissions:";

async function clearUserCache(tenantId: string, userId: string): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:${userId}`;

  const result = await redis.del(cacheKey);

  if (result === 1) {
    console.log(`✅ Cleared cache for user: ${userId}`);
  } else {
    console.log(`ℹ️  No cache found for user: ${userId}`);
  }
}

async function clearAllTenantCaches(tenantId: string): Promise<void> {
  const redis = getRedisClient();
  const pattern = `${RBAC_CACHE_KEY_PREFIX}${tenantId}:*`;

  console.log(`🔍 Searching for keys matching: ${pattern}`);

  const keys = await redis.keys(pattern);

  if (keys.length === 0) {
    console.log("ℹ️  No cache keys found");
    return;
  }

  console.log(`📋 Found ${keys.length} cache keys`);

  const pipeline = redis.pipeline();
  for (const key of keys) {
    pipeline.del(key);
  }
  await pipeline.exec();

  console.log(`✅ Cleared ${keys.length} cache keys`);
}

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  const userIdOrFlag = process.argv[3];

  if (!tenantId || !userIdOrFlag) {
    console.error("Usage:");
    console.error("  npx tsx scripts/clear-user-cache.ts <tenantId> <userId>");
    console.error("  npx tsx scripts/clear-user-cache.ts <tenantId> --all");
    console.error("\nExamples:");
    console.error("  npx tsx scripts/clear-user-cache.ts tenant_123 user_456");
    console.error("  npx tsx scripts/clear-user-cache.ts tenant_123 --all");
    process.exit(1);
  }

  try {
    console.log(`[Cache Clear] Starting for tenant: ${tenantId}\n`);

    if (userIdOrFlag === "--all") {
      await clearAllTenantCaches(tenantId);
    } else {
      await clearUserCache(tenantId, userIdOrFlag);
    }

    console.log("\n[Cache Clear] ✅ Complete");
  } catch (error) {
    console.error(
      "[Cache Clear] ❌ Failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

main();
