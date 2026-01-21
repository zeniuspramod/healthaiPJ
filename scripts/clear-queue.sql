-- Clear test lab orders from today
-- WARNING: This will delete all lab orders created today!

-- First, check what will be deleted
SELECT 
    lo.id,
    lo."orderNumber",
    lo."queueToken",
    lo.status,
    p."firstName" || ' ' || p."lastName" as patient_name,
    lo."createdAt"
FROM "LabOrder" lo
LEFT JOIN "Patient" p ON lo."patientId" = p.id
WHERE lo."tenantId" = 'YOUR_TENANT_ID_HERE'
  AND lo."createdAt" >= CURRENT_DATE
  AND lo."createdAt" < CURRENT_DATE + INTERVAL '1 day'
ORDER BY lo."createdAt" DESC;

-- If you're sure, uncomment and run these DELETE statements:

-- Delete lab order items
-- DELETE FROM "LabOrderItem" 
-- WHERE "labOrderId" IN (
--     SELECT id FROM "LabOrder" 
--     WHERE "tenantId" = 'YOUR_TENANT_ID_HERE'
--       AND "createdAt" >= CURRENT_DATE
--       AND "createdAt" < CURRENT_DATE + INTERVAL '1 day'
-- );

-- Delete samples
-- DELETE FROM "Sample" 
-- WHERE "labOrderId" IN (
--     SELECT id FROM "LabOrder" 
--     WHERE "tenantId" = 'YOUR_TENANT_ID_HERE'
--       AND "createdAt" >= CURRENT_DATE
--       AND "createdAt" < CURRENT_DATE + INTERVAL '1 day'
-- );

-- Delete lab results
-- DELETE FROM "LabResult" 
-- WHERE "labOrderId" IN (
--     SELECT id FROM "LabOrder" 
--     WHERE "tenantId" = 'YOUR_TENANT_ID_HERE'
--       AND "createdAt" >= CURRENT_DATE
--       AND "createdAt" < CURRENT_DATE + INTERVAL '1 day'
-- );

-- Delete lab orders
-- DELETE FROM "LabOrder" 
-- WHERE "tenantId" = 'YOUR_TENANT_ID_HERE'
--   AND "createdAt" >= CURRENT_DATE
--   AND "createdAt" < CURRENT_DATE + INTERVAL '1 day';
