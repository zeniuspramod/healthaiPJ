# How to Clear Test/Buggy Queue Items

## Quick Reference

You have 3 options to clear buggy lab orders from the queue:

### Option 1: TypeScript Script (Safest - Shows Preview)

```bash
# Step 1: Preview what will be deleted
TENANT_ID=your-tenant-id npm run clear-queue

# Step 2: If you're sure, confirm deletion
TENANT_ID=your-tenant-id CONFIRM=yes npm run clear-queue
```

**Pros:**

- Shows preview before deleting
- Requires confirmation
- Deletes in correct order (respects foreign keys)
- Safe for development

**Cons:**

- Requires Node.js environment
- Slower than SQL

---

### Option 2: Direct SQL (Fastest)

```bash
# Step 1: Connect to your database
psql -U postgres -d diagnostic_db

# Step 2: Check what will be deleted
SELECT
    lo.id,
    lo."orderNumber",
    lo."queueToken",
    lo.status,
    p."firstName" || ' ' || p."lastName" as patient_name,
    lo."createdAt"
FROM "LabOrder" lo
LEFT JOIN "Patient" p ON lo."patientId" = p.id
WHERE lo."tenantId" = 'YOUR_TENANT_ID'
  AND lo."createdAt" >= CURRENT_DATE
ORDER BY lo."createdAt" DESC;

# Step 3: If you're sure, delete them
-- Delete lab order items
DELETE FROM "LabOrderItem"
WHERE "labOrderId" IN (
    SELECT id FROM "LabOrder"
    WHERE "tenantId" = 'YOUR_TENANT_ID'
      AND "createdAt" >= CURRENT_DATE
);

-- Delete samples
DELETE FROM "Sample"
WHERE "labOrderId" IN (
    SELECT id FROM "LabOrder"
    WHERE "tenantId" = 'YOUR_TENANT_ID'
      AND "createdAt" >= CURRENT_DATE
);

-- Delete lab results
DELETE FROM "LabResult"
WHERE "labOrderId" IN (
    SELECT id FROM "LabOrder"
    WHERE "tenantId" = 'YOUR_TENANT_ID'
      AND "createdAt" >= CURRENT_DATE
);

-- Delete lab orders
DELETE FROM "LabOrder"
WHERE "tenantId" = 'YOUR_TENANT_ID'
  AND "createdAt" >= CURRENT_DATE;
```

**Pros:**

- Very fast
- Direct database access
- Can customize query easily

**Cons:**

- No preview/confirmation
- Must respect foreign key order
- Easy to make mistakes

---

### Option 3: UI Delete Button (Best for Production)

**Delete button added to Lab Orders page:**

- Shows as a trash icon next to action buttons
- Only visible for orders with `pending` status
- Requires confirmation before deleting
- Available in both Sample Collection and Processing/Results tabs

**How to use:**

1. Go to Lab Orders page (Dashboard > Orders)
2. Find the order you want to delete
3. Click the trash icon (🗑️) next to the action button
4. Confirm deletion in the popup
5. Order will be permanently deleted

**API Endpoints:**

**Cancel an order** (marks as cancelled, keeps data):

```bash
curl -X POST http://localhost:3001/api/lab-orders/{orderId}/cancel \
  -H "Content-Type: application/json" \
  -d '{"reason": "Test order - cleaning up"}'
```

**Delete an order** (permanently removes):

```bash
curl -X DELETE http://localhost:3001/api/lab-orders/{orderId}/cancel
```

**Pros:**

- Respects business logic
- Audit trail (for cancel)
- Safe for production
- Can be called from UI

**Cons:**

- Must do one at a time
- Requires authentication

---

## Finding Your Tenant ID

```bash
# Option 1: From environment
echo $TENANT_ID

# Option 2: From database
psql -U postgres -d management_db -c "SELECT id, name FROM \"Tenant\";"

# Option 3: From browser console (when logged in)
localStorage.getItem('tenantId')
```

---

## Common Scenarios

### Scenario 1: Clear All Today's Test Orders

```bash
# Use TypeScript script
TENANT_ID=cmj0y7rov0000he1q96mvj3r2 CONFIRM=yes npm run clear-queue
```

### Scenario 2: Clear Specific Orders

```sql
-- Find specific orders
SELECT id, "orderNumber", status
FROM "LabOrder"
WHERE "orderNumber" LIKE 'LO-1768%';

-- Delete specific order
DELETE FROM "LabOrderItem" WHERE "labOrderId" = 'order-id-here';
DELETE FROM "Sample" WHERE "labOrderId" = 'order-id-here';
DELETE FROM "LabResult" WHERE "labOrderId" = 'order-id-here';
DELETE FROM "LabOrder" WHERE id = 'order-id-here';
```

### Scenario 3: Clear Orders Without Tests

```sql
-- Find orders with no items
SELECT lo.id, lo."orderNumber"
FROM "LabOrder" lo
LEFT JOIN "LabOrderItem" loi ON lo.id = loi."labOrderId"
WHERE loi.id IS NULL
  AND lo."tenantId" = 'YOUR_TENANT_ID';

-- Delete them
DELETE FROM "LabOrder"
WHERE id IN (
    SELECT lo.id
    FROM "LabOrder" lo
    LEFT JOIN "LabOrderItem" loi ON lo.id = loi."labOrderId"
    WHERE loi.id IS NULL
      AND lo."tenantId" = 'YOUR_TENANT_ID'
);
```

---

## Safety Checklist

Before deleting:

- [ ] Confirmed you're in development/test environment
- [ ] Backed up database (if production)
- [ ] Verified tenant ID is correct
- [ ] Previewed what will be deleted
- [ ] Confirmed no real patient data will be lost

---

## Troubleshooting

### Error: Foreign key constraint violation

**Problem:** Trying to delete LabOrder before deleting related records

**Solution:** Delete in this order:

1. LabOrderItem
2. Sample
3. LabResult
4. LabOrder

### Error: Cannot delete order in status 'completed'

**Problem:** API prevents deletion of completed orders

**Solution:** Use SQL directly or change status first:

```sql
UPDATE "LabOrder" SET status = 'pending' WHERE id = 'order-id';
```

### Error: TENANT_ID not found

**Problem:** Environment variable not set

**Solution:**

```bash
# Set it inline
TENANT_ID=your-id npm run clear-queue

# Or export it
export TENANT_ID=your-id
npm run clear-queue
```

---

## Production Considerations

**DO NOT** use these scripts in production without:

1. Database backup
2. Approval from team
3. Understanding of data retention policies
4. Audit trail of what was deleted

**Instead:**

- Use the cancel endpoint (keeps audit trail)
- Implement soft delete (status = 'deleted')
- Add admin UI for order management
- Set up automated cleanup jobs

---

## Files Created

- `scripts/clear-test-queue.ts` - TypeScript cleanup script
- `scripts/clear-queue.sql` - SQL cleanup script
- `apps/diagnostic-center/app/api/lab-orders/[id]/cancel/route.ts` - Cancel/Delete API

---

## Next Steps

After clearing the queue:

1. Verify queue is empty in UI
2. Test creating new orders
3. Verify new orders work correctly
4. Monitor for any issues

---

## Related Documentation

- Task 2: Fix Test Information Not Being Stored
- Task 12: Fix Queue Token Generation Race Condition
- DATABASE_CONNECTION_FIX.md
