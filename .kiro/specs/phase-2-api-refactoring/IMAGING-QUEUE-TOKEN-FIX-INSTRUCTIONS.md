# Imaging Queue Token Fix - Complete Instructions

**Issue:** Queue token unique constraint is global, but should be scoped to tenant+date  
**Root Cause:** Schema has `queueToken String? @unique` instead of composite unique constraint  
**Solution:** Add `queueDate` field and composite unique constraint like lab orders

---

## The Problem

### Current Schema (Wrong):

```prisma
model ImagingOrder {
  queueToken String? @unique  // ❌ Global uniqueness!
}
```

**This means:**

- Only ONE "I001" can exist across ALL tenants and ALL days
- Tenant A creates I001 today → OK
- Tenant B tries I001 today → ❌ COLLISION
- Tenant A tries I001 tomorrow → ❌ COLLISION

### Correct Schema (Like Lab Orders):

```prisma
model ImagingOrder {
  queueToken String?
  queueDate  DateTime?

  @@unique([tenantId, queueToken, queueDate], name: "unique_imaging_queue_token_per_day")
}
```

**This allows:**

- Tenant A: I001 today → OK
- Tenant B: I001 today → OK ✅ (different tenant)
- Tenant A: I001 tomorrow → OK ✅ (different date)

---

## Fix Steps

### Step 1: Run Database Migration

**File:** `add-imaging-queue-date-migration.sql`

```bash
# Connect to your database
psql -U your_user -d your_database

# Run the migration
\i .kiro/specs/phase-2-api-refactoring/add-imaging-queue-date-migration.sql
```

**What it does:**

1. Adds `queueDate` column
2. Backfills existing records with date from `createdAt`
3. Drops global unique constraint
4. Adds composite unique constraint (tenant + token + date)

### Step 2: Regenerate Prisma Client

The schema has been updated, now regenerate the Prisma client:

```bash
cd packages/database
npx prisma generate
```

**Or from root:**

```bash
npm run db:generate
# or
pnpm db:generate
```

### Step 3: Restart Your Application

```bash
# Stop the dev server
# Restart it
npm run dev
# or
pnpm dev
```

### Step 4: Test

Try creating an imaging order again:

1. Go to queue registration
2. Select imaging test
3. Register patient
4. Should work without collision error!

---

## Verification

### Check Schema Migration

```sql
-- Verify queueDate column exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'imaging_orders'
  AND column_name = 'queueDate';

-- Verify composite constraint exists
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conname = 'unique_imaging_queue_token_per_day';

-- Verify old constraint is gone
SELECT conname
FROM pg_constraint
WHERE conname = 'imaging_orders_queueToken_key';
-- Should return 0 rows
```

### Test Token Generation

```sql
-- These should all succeed now:

-- Tenant A, Today, I001
INSERT INTO imaging_orders (id, "tenantId", "queueToken", "queueDate", ...)
VALUES ('test1', 'tenant-a', 'I001', CURRENT_DATE, ...);

-- Tenant B, Today, I001 (same token, different tenant) ✅
INSERT INTO imaging_orders (id, "tenantId", "queueToken", "queueDate", ...)
VALUES ('test2', 'tenant-b', 'I001', CURRENT_DATE, ...);

-- Tenant A, Tomorrow, I001 (same token, different date) ✅
INSERT INTO imaging_orders (id, "tenantId", "queueToken", "queueDate", ...)
VALUES ('test3', 'tenant-a', 'I001', CURRENT_DATE + INTERVAL '1 day', ...);
```

---

## Files Modified

### 1. Schema

**File:** `packages/database/prisma/diagnostic/schema.prisma`

**Changes:**

- Added `queueDate DateTime?` field
- Removed `@unique` from `queueToken`
- Added `@@unique([tenantId, queueToken, queueDate])`

### 2. Service

**File:** `packages/services/src/diagnostic/imaging-order-service.ts`

**Changes:**

- Added `queueDate` to order creation
- Changed query to use `DATE("queueDate")` instead of `DATE("createdAt")`
- Removed retry loop (no longer needed with proper constraint)

### 3. Migration

**File:** `add-imaging-queue-date-migration.sql`

**Purpose:** Database migration to add field and constraint

---

## Comparison with Lab Orders

| Feature           | Lab Orders  | Imaging Orders (Before) | Imaging Orders (After) |
| ----------------- | ----------- | ----------------------- | ---------------------- |
| queueDate field   | ✅ Yes      | ❌ No                   | ✅ Yes                 |
| Unique constraint | Composite   | Global                  | Composite              |
| Scope             | Tenant+Date | Global                  | Tenant+Date            |
| Token reuse       | ✅ Allowed  | ❌ Blocked              | ✅ Allowed             |
| Daily reset       | ✅ Yes      | ❌ No                   | ✅ Yes                 |

---

## Troubleshooting

### Error: "queueDate does not exist in type"

**Cause:** Prisma client not regenerated

**Fix:**

```bash
cd packages/database
npx prisma generate
```

### Error: "column queueDate does not exist"

**Cause:** Migration not run

**Fix:**

```bash
psql -U user -d database -f add-imaging-queue-date-migration.sql
```

### Error: "unique constraint violation"

**Cause:** Old constraint still exists

**Fix:**

```sql
-- Drop old constraint
ALTER TABLE "imaging_orders"
DROP CONSTRAINT IF EXISTS "imaging_orders_queueToken_key";

-- Add new constraint
ALTER TABLE "imaging_orders"
ADD CONSTRAINT "unique_imaging_queue_token_per_day"
UNIQUE ("tenantId", "queueToken", "queueDate");
```

---

## Rollback (If Needed)

If you need to rollback:

```sql
-- Remove composite constraint
ALTER TABLE "imaging_orders"
DROP CONSTRAINT IF EXISTS "unique_imaging_queue_token_per_day";

-- Add back global unique constraint
ALTER TABLE "imaging_orders"
ADD CONSTRAINT "imaging_orders_queueToken_key"
UNIQUE ("queueToken");

-- Remove queueDate column
ALTER TABLE "imaging_orders"
DROP COLUMN IF EXISTS "queueDate";
```

Then regenerate Prisma client and restart.

---

## Summary

**Before:**

- ❌ Global unique constraint on queueToken
- ❌ Collisions across tenants and days
- ❌ Tokens never reset

**After:**

- ✅ Composite unique constraint (tenant + token + date)
- ✅ No collisions between tenants
- ✅ Tokens reset daily per tenant
- ✅ Matches lab orders pattern

**Status:** Ready to deploy after running migration and regenerating Prisma client

---

**Created:** January 25, 2026  
**Priority:** HIGH - Blocks imaging order creation  
**Impact:** All tenants using imaging orders
