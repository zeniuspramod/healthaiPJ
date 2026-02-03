# Schema Mismatch Fix - patientId Field

## Date

2026-02-02

## Problem

When creating an initial administrator for a dental clinic, the user creation was failing with:

```
Unknown argument `patientId`. Available options are marked with ?.
```

The error occurred in the dental database when trying to create a user with a `patientId` field that doesn't exist in the dental schema.

## Root Cause

The `UserCreationService.createProfileInTargetDb()` method was adding `patientId: input.patientId || null` to the user data for **all** database types (diagnostic, dental, and application).

However, the `patientId` field only exists in the **application schema**, not in diagnostic or dental schemas:

### Schema Comparison

**Application Schema** (`packages/database/prisma/application/schema.prisma`):

```prisma
model User {
  id        String  @id @default(cuid())
  tenantId  String
  patientId String? @unique  // ✅ EXISTS - Links to Patient record
  email     String  @unique
  // ... other fields
}
```

**Diagnostic Schema** (`packages/database/prisma/diagnostic/schema.prisma`):

```prisma
model User {
  id       String @id @default(cuid())
  tenantId String
  email    String @unique
  // ❌ NO patientId field
  // ... other fields
}
```

**Dental Schema** (`packages/database/prisma/dental/schema.prisma`):

```prisma
model User {
  id       String @id @default(cuid())
  tenantId String
  email    String @unique
  // ❌ NO patientId field
  // ... other fields
}
```

## Solution

Removed `patientId` from the dental user creation code block. The field should only be included when creating users in the application database.

### Before Fix

```typescript
// Dental Clinic User Profile
if (input.tenantId && (await this.isDentalClinic(input.tenantId))) {
  const userData = {
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    role: input.role,
    tenantId: input.tenantId,
    phone: input.phone || "",
    patientId: input.patientId || null, // ❌ Field doesn't exist in dental schema
    isActive: true,
  };

  const user = await db.user.create({
    data: userData,
  });
}
```

### After Fix

```typescript
// Dental Clinic User Profile
if (input.tenantId && (await this.isDentalClinic(input.tenantId))) {
  // NOTE: Dental schema does NOT have patientId field
  const userData = {
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    role: input.role,
    tenantId: input.tenantId,
    phone: input.phone || "",
    isActive: true,
    // patientId field does NOT exist in dental schema
  };

  const user = await db.user.create({
    data: userData,
  });
}
```

## Files Changed

1. **packages/services/src/auth/user-creation-service.ts**
   - Removed `patientId` from dental user creation (lines ~197-210)
   - Added comment explaining why patientId is excluded
   - Application user creation still includes `patientId` (correct)

## Why This Wasn't Caught Earlier

The diagnostic center user creation (lines ~150-180) doesn't use the `userData` object pattern - it directly passes fields to `db.user.create()`, and it correctly excludes `patientId`. Only the dental and application sections used the `userData` pattern, and both incorrectly included `patientId`.

## Testing

To verify the fix:

1. Create a new dental clinic tenant with initial administrator
2. Verify administrator is created successfully
3. Check logs for successful user creation in dental DB
4. Verify no Prisma validation errors about unknown `patientId` field

## Related Issues

This fix is part of the initial administrator creation fix chain:

1. ✅ Parameter mismatch - Fixed
2. ✅ Non-existent method - Fixed
3. ✅ Return type handling - Fixed
4. ✅ **Schema mismatch** - Fixed (this document)

## Status

🟢 **READY TO TEST**

The initial administrator creation should now work correctly for dental clinics.
