-- Create a test session for Auth Gateway integration testing
-- This simulates what the Auth Gateway would create

INSERT INTO "CrossPortalSession" (
    id,
    "sessionToken",
    "userId",
    email,
    role,
    "tenantId",
    "tenantType",
    "deploymentModel",
    "databaseUrl",
    "targetPortal",
    "ipAddress",
    "userAgent",
    "expiresAt",
    "createdAt",
    "lastActivityAt"
) VALUES (
    'test-session-' || extract(epoch from now()),
    'test-token-' || extract(epoch from now()),
    'test-user-id',
    'pramod.joshi@zeniusit.com',
    'admin',
    'test-tenant-id',
    'hospital',
    'shared',
    null,
    'tenant',
    '127.0.0.1',
    'Manual Test',
    now() + interval '24 hours',
    now(),
    now()
);

-- Show the created session
SELECT 
    "sessionToken",
    email,
    "targetPortal",
    "expiresAt"
FROM "CrossPortalSession" 
WHERE email = 'pramod.joshi@zeniusit.com' 
ORDER BY "createdAt" DESC 
LIMIT 1;