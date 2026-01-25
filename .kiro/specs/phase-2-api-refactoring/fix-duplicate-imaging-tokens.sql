-- Fix duplicate imaging queue tokens
-- This script reassigns unique tokens to duplicate records
-- 
-- IMPORTANT: Review the duplicates first using check-duplicate-imaging-tokens.sql
-- IMPORTANT: Backup your database before running this script
-- IMPORTANT: Test in development environment first

-- Step 1: Identify duplicates and assign new tokens
-- This creates a temporary table with new token assignments

CREATE TEMP TABLE token_reassignments AS
WITH duplicates AS (
    SELECT 
        "id",
        "tenantId",
        "queueToken",
        "createdAt",
        ROW_NUMBER() OVER (
            PARTITION BY "tenantId", "queueToken" 
            ORDER BY "createdAt" ASC
        ) as row_num
    FROM "imaging_orders"
    WHERE "queueToken" IS NOT NULL
),
needs_reassignment AS (
    SELECT 
        "id",
        "tenantId",
        "queueToken" as old_token,
        "createdAt"
    FROM duplicates
    WHERE row_num > 1  -- Keep first occurrence, reassign others
),
max_tokens AS (
    SELECT 
        "tenantId",
        MAX(
            CAST(
                SUBSTRING("queueToken" FROM 'I(\d+)') AS INTEGER
            )
        ) as max_token_num
    FROM "imaging_orders"
    WHERE "queueToken" LIKE 'I%'
    GROUP BY "tenantId"
)
SELECT 
    n."id",
    n."tenantId",
    n.old_token,
    'I' || LPAD(
        (m.max_token_num + ROW_NUMBER() OVER (
            PARTITION BY n."tenantId" 
            ORDER BY n."createdAt"
        ))::TEXT,
        3,
        '0'
    ) as new_token
FROM needs_reassignment n
JOIN max_tokens m ON n."tenantId" = m."tenantId";

-- Step 2: Show what will be changed (REVIEW THIS BEFORE PROCEEDING)
SELECT 
    "id",
    "tenantId",
    old_token,
    new_token,
    'Will change ' || old_token || ' to ' || new_token as change_description
FROM token_reassignments
ORDER BY "tenantId", old_token;

-- Step 3: Apply the changes (UNCOMMENT TO EXECUTE)
-- WARNING: This will modify your database!
-- 
-- UPDATE "imaging_orders" io
-- SET "queueToken" = tr.new_token
-- FROM token_reassignments tr
-- WHERE io."id" = tr."id";

-- Step 4: Verify no duplicates remain (RUN AFTER UPDATE)
-- 
-- SELECT 
--     "tenantId",
--     "queueToken",
--     COUNT(*) as count
-- FROM "imaging_orders"
-- WHERE "queueToken" IS NOT NULL
-- GROUP BY "tenantId", "queueToken"
-- HAVING COUNT(*) > 1;
-- 
-- Expected result: 0 rows (no duplicates)

-- Step 5: Clean up temp table
DROP TABLE IF EXISTS token_reassignments;

-- USAGE INSTRUCTIONS:
-- 1. Run check-duplicate-imaging-tokens.sql first to see if you have duplicates
-- 2. Backup your database
-- 3. Run this script up to Step 2 to see what will change
-- 4. Review the changes carefully
-- 5. Uncomment Step 3 to apply changes
-- 6. Run Step 4 to verify
-- 7. Test your application
