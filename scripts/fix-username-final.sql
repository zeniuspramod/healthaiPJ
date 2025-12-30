-- Fix username with trailing space in DatabaseInstance table
UPDATE "DatabaseInstance" 
SET username = TRIM(username) 
WHERE database = 'tenant_cmjlk8uxq000lzd7p1hznvvai';

-- Also update the Tenant table fields
UPDATE "Tenant"
SET "databaseUsername" = TRIM("databaseUsername")
WHERE id = 'cmjlk8uxq000lzd7p1hznvvai';

-- Verify the fix
SELECT 
    'DatabaseInstance' as table_name,
    username, 
    LENGTH(username) as username_length,
    database
FROM "DatabaseInstance"
WHERE database = 'tenant_cmjlk8uxq000lzd7p1hznvvai'
UNION ALL
SELECT 
    'Tenant' as table_name,
    "databaseUsername" as username,
    LENGTH("databaseUsername") as username_length,
    "databaseName" as database
FROM "Tenant"
WHERE id = 'cmjlk8uxq000lzd7p1hznvvai';
