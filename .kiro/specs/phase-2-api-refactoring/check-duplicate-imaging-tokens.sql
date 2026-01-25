-- Check for duplicate imaging queue tokens
-- Run this query to identify any existing duplicate tokens in the database

-- Find duplicate tokens
SELECT 
    "tenantId",
    "queueToken",
    COUNT(*) as duplicate_count,
    STRING_AGG("id", ', ') as order_ids,
    MIN("createdAt") as first_created,
    MAX("createdAt") as last_created
FROM "imaging_orders"
WHERE "queueToken" IS NOT NULL
GROUP BY "tenantId", "queueToken"
HAVING COUNT(*) > 1
ORDER BY "tenantId", "queueToken";

-- Count total duplicates by tenant
SELECT 
    "tenantId",
    COUNT(DISTINCT "queueToken") as unique_duplicate_tokens,
    SUM(duplicate_count - 1) as total_duplicate_records
FROM (
    SELECT 
        "tenantId",
        "queueToken",
        COUNT(*) as duplicate_count
    FROM "imaging_orders"
    WHERE "queueToken" IS NOT NULL
    GROUP BY "tenantId", "queueToken"
    HAVING COUNT(*) > 1
) duplicates
GROUP BY "tenantId";

-- Show all imaging orders for today (to see current state)
SELECT 
    "id",
    "tenantId",
    "queueToken",
    "orderNumber",
    "status",
    "createdAt"
FROM "imaging_orders"
WHERE DATE("createdAt") = CURRENT_DATE
ORDER BY "tenantId", "queueToken";
