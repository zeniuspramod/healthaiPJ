#!/usr/bin/env npx tsx
/**
 * Clear Rate Limit Cache Script
 *
 * Clears rate limit counters from Redis for a specific IP or all rate limits.
 *
 * Usage:
 *   npx tsx scripts/clear-rate-limit.ts --all
 *   npx tsx scripts/clear-rate-limit.ts --ip <ip-address>
 */

import { getRedisClient } from "@healthai/services";

async function clearAllRateLimits(): Promise<void> {
  const redis = getRedisClient();
  const pattern = "ratelimit:*";

  console.log(`🔍 Searching for rate limit keys matching: ${pattern}`);

  const keys = await redis.keys(pattern);

  if (keys.length === 0) {
    console.log("ℹ️  No rate limit keys found");
    return;
  }

  console.log(`📋 Found ${keys.length} rate limit keys`);

  const pipeline = redis.pipeline();
  for (const key of keys) {
    pipeline.del(key);
  }
  await pipeline.exec();

  console.log(`✅ Cleared ${keys.length} rate limit keys`);
}

async function clearIpRateLimit(ip: string): Promise<void> {
  const redis = getRedisClient();
  const pattern = `ratelimit:*:${ip}`;

  console.log(`🔍 Searching for rate limit keys for IP: ${ip}`);

  const keys = await redis.keys(pattern);

  if (keys.length === 0) {
    console.log(`ℹ️  No rate limit keys found for IP: ${ip}`);
    return;
  }

  console.log(`📋 Found ${keys.length} rate limit keys`);

  const pipeline = redis.pipeline();
  for (const key of keys) {
    pipeline.del(key);
  }
  await pipeline.exec();

  console.log(`✅ Cleared ${keys.length} rate limit keys for IP: ${ip}`);
}

async function main(): Promise<void> {
  const flag = process.argv[2];
  const value = process.argv[3];

  if (!flag) {
    console.error("Usage:");
    console.error("  npx tsx scripts/clear-rate-limit.ts --all");
    console.error("  npx tsx scripts/clear-rate-limit.ts --ip <ip-address>");
    console.error("\nExamples:");
    console.error("  npx tsx scripts/clear-rate-limit.ts --all");
    console.error("  npx tsx scripts/clear-rate-limit.ts --ip 127.0.0.1");
    process.exit(1);
  }

  try {
    console.log("[Rate Limit Clear] Starting...\n");

    if (flag === "--all") {
      await clearAllRateLimits();
    } else if (flag === "--ip" && value) {
      await clearIpRateLimit(value);
    } else {
      console.error("❌ Invalid arguments");
      process.exit(1);
    }

    console.log("\n[Rate Limit Clear] ✅ Complete");
  } catch (error) {
    console.error(
      "[Rate Limit Clear] ❌ Failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

main();
