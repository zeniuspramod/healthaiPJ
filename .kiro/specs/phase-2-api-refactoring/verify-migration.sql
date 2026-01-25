-- Verification queries for imaging queue token migration

-- 1. Check that queueDate column exists
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'imaging_orders' 
  AND column_name = 'queueDate';

-- Expected: 1 row showing queueDate as timestamp(3), nullable

-- 2. Check that composite unique constraint exists
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'imaging_orders'::regclass
  AND conname = 'unique_imaging_queue_token_per_day';

-- Expected: 1 row showing UNIQUE (tenantId, queueToken, queueDate)

-- 3. Check that old global unique constraint is gone
SELECT 
    conname as constraint_name
FROM pg_constraint
WHERE conrelid = 'imaging_orders'::regclass
  AND conname = 'imaging_orders_queueToken_key';

-- Expected: 0 rows (constraint should be removed)

-- 4. Show all constraints on imaging_orders table
SELECT 
    conname as constraint_name,
    contype as type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'imaging_orders'::regclass
ORDER BY contype, conname;

-- 5. Check current imaging orders with queue tokens
SELECT 
    id,
    "tenantId",
    "queueToken",
    "queueDate",
    "createdAt",
    status
FROM imaging_orders
WHERE "queueToken" IS NOT NULL
ORDER BY "tenantId", "queueDate" DESC, "queueToken"
LIMIT 20;
