-- Fix database instance username by removing trailing space
-- This fixes the "invalid domain character in database URL" error
-- Run with: psql -U postgres -d healthai_super_admin -f scripts/fix-username.sql

UPDATE "DatabaseInstance"
SET username = TRIM(username)
WHERE database = 'tenant_cmjlk8uxq000lzd7p1hznvvai'
  AND username != TRIM(username);

-- Verify the fix
SELECT id, username, database, LENGTH(username) as username_length
FROM "DatabaseInstance"
WHERE database = 'tenant_cmjlk8uxq000lzd7p1hznvvai';
