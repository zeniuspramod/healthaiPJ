-- Migration: Add queueDate field and composite unique constraint to imaging_orders
-- This fixes the queue token collision issue by scoping uniqueness to tenant+date
--
-- IMPORTANT: Run this migration during low-traffic period
-- IMPORTANT: Backup your database before running

-- Step 1: Add queueDate column (nullable initially)
ALTER TABLE "imaging_orders" 
ADD COLUMN IF NOT EXISTS "queueDate" TIMESTAMP(3);

-- Step 2: Backfill queueDate for existing records
-- Set queueDate to the date portion of createdAt for existing orders
UPDATE "imaging_orders"
SET "queueDate" = DATE_TRUNC('day', "createdAt")
WHERE "queueDate" IS NULL;

-- Step 3: Drop the old global unique constraint on queueToken
ALTER TABLE "imaging_orders" 
DROP CONSTRAINT IF EXISTS "imaging_orders_queueToken_key";

-- Step 4: Add composite unique constraint (tenant + token + date)
ALTER TABLE "imaging_orders"
ADD CONSTRAINT "unique_imaging_queue_token_per_day" 
UNIQUE ("tenantId", "queueToken", "queueDate");

-- Step 5: Verify the migration
-- Check that the new constraint exists
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conname = 'unique_imaging_queue_token_per_day';

-- Step 6: Verify no duplicate tokens per tenant per day
SELECT 
    "tenantId",
    "queueToken",
    DATE("queueDate") as queue_date,
    COUNT(*) as count
FROM "imaging_orders"
WHERE "queueToken" IS NOT NULL
GROUP BY "tenantId", "queueToken", DATE("queueDate")
HAVING COUNT(*) > 1;
-- Expected: 0 rows

-- Step 7: Test token generation
-- This should now allow same token for different tenants or different days
-- Example: Tenant A can have I001 today, Tenant B can have I001 today
-- Example: Tenant A can have I001 today and I001 tomorrow

-- ROLLBACK INSTRUCTIONS (if needed):
-- 
-- -- Remove composite constraint
-- ALTER TABLE "imaging_orders" 
-- DROP CONSTRAINT IF EXISTS "unique_imaging_queue_token_per_day";
-- 
-- -- Add back global unique constraint
-- ALTER TABLE "imaging_orders"
-- ADD CONSTRAINT "imaging_orders_queueToken_key" 
-- UNIQUE ("queueToken");
-- 
-- -- Remove queueDate column
-- ALTER TABLE "imaging_orders" 
-- DROP COLUMN IF EXISTS "queueDate";
