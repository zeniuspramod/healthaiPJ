-- Check tenant database configuration
SELECT 
    id,
    name,
    "deploymentModel",
    "databaseHost",
    "databasePort",
    "databaseName",
    "databaseUsername",
    LENGTH("databasePassword") as password_length,
    "databaseSSL",
    LENGTH("dedicatedDatabaseUrl") as dedicated_url_length
FROM tenants
WHERE id = 'cmjlpsm530000ydoa10mi22bf';

-- Check database instance
SELECT 
    id,
    "tenantId",
    host,
    port,
    database,
    username,
    LENGTH(password) as password_length,
    status
FROM database_instances
WHERE "tenantId" = 'cmjlpsm530000ydoa10mi22bf';
