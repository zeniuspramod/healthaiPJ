# Countries and States in Diagnostic Schema

## Implementation Summary

**Date:** January 20, 2026

### Overview

Moved Country and State models from management database to diagnostic schema, created seed data, and updated the seed service to include location data.

## Changes Made

### 1. Database Schema Updates

**File:** `packages/database/prisma/diagnostic/schema.prisma`

Added Country and State models before the Patient Management section:

```prisma
// ============================================
// LOCATION DATA (COUNTRIES & STATES)
// ============================================

model Country {
  id        String   @id @default(cuid())
  code      String   @unique // ISO-2, e.g., "IN"
  name      String
  phoneCode String   // e.g., "+91"
  currency  String   // Default currency, e.g., "INR"
  states    State[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("countries")
}

model State {
  id          String   @id @default(cuid())
  code        String   // e.g., "KA"
  name        String   // e.g., "Karnataka"
  countryCode String
  country     Country  @relation(fields: [countryCode], references: [code])
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([countryCode, code])
  @@index([countryCode])
  @@map("states")
}
```

**Key Features:**

- Country model with ISO-2 code, phone code, and currency
- State model with country relationship
- Unique constraint on (countryCode, code) combination
- Index on countryCode for efficient queries

### 2. Seed Data File

**File:** `packages/services/src/diagnostic/seed-data/countries-states.ts`

Created comprehensive seed data for India:

**Countries:**

```typescript
export const COUNTRIES_SEED_DATA = [
  {
    code: "IN",
    name: "India",
    phoneCode: "+91",
    currency: "INR",
  },
];
```

**States:** All 28 states and 8 union territories of India

- Andaman and Nicobar Islands
- Andhra Pradesh
- Arunachal Pradesh
- Assam
- Bihar
- Chandigarh
- Chhattisgarh
- Dadra and Nagar Haveli and Daman and Diu
- Delhi
- Goa
- Gujarat
- Haryana
- Himachal Pradesh
- Jammu and Kashmir
- Jharkhand
- Karnataka
- Kerala
- Ladakh
- Lakshadweep
- Madhya Pradesh
- Maharashtra
- Manipur
- Meghalaya
- Mizoram
- Nagaland
- Odisha
- Puducherry
- Punjab
- Rajasthan
- Sikkim
- Tamil Nadu
- Telangana
- Tripura
- Uttar Pradesh
- Uttarakhand
- West Bengal

**Total:** 36 states/UTs with proper state codes

### 3. Seed Service Updates

**File:** `packages/services/src/diagnostic/seed-service.ts`

**Added Import:**

```typescript
import {
  COUNTRIES_SEED_DATA,
  STATES_SEED_DATA,
} from "./seed-data/countries-states";
```

**Added Method:**

```typescript
static async seedCountriesAndStates(prisma: DiagnosticClient) {
    console.log(`\n🌍 Seeding countries and states...`)

    // Seed Countries
    let countryCount = 0
    for (const country of COUNTRIES_SEED_DATA) {
        try {
            await prisma.country.upsert({
                where: { code: country.code },
                update: country,
                create: country
            })
            countryCount++
        } catch (error) {
            console.error(`  ❌ Error seeding country ${country.code}:`, error)
        }
    }
    console.log(`  ✅ Seeded ${countryCount} countries`)

    // Seed States
    let stateCount = 0
    for (const state of STATES_SEED_DATA) {
        try {
            await prisma.state.upsert({
                where: {
                    countryCode_code: {
                        countryCode: state.countryCode,
                        code: state.code
                    }
                },
                update: { name: state.name },
                create: state
            })
            stateCount++
        } catch (error) {
            console.error(`  ❌ Error seeding state ${state.code}:`, error)
        }
    }
    console.log(`  ✅ Seeded ${stateCount} states`)
}
```

**Updated seedAll() Method:**

```typescript
static async seedAll(tenantId: string) {
    const context = await getDiagnosticTenantContext(tenantId)
    const prisma = context.db

    console.log(`🌱 [SeedService] Starting full seed for tenant: ${tenantId}`)

    try {
        await this.seedCountriesAndStates(prisma)  // ← Added first
        await this.seedEquipment(tenantId, prisma)
        await this.seedImagingServices(tenantId, prisma)
        await this.seedLabTests(tenantId, prisma)
        await this.seedPackages(tenantId, prisma)

        console.log(`\n🎉 [SeedService] Successfully seeded all data for tenant: ${tenantId}`)
    } catch (error) {
        console.error(`❌ [SeedService] Seed failed:`, error)
        throw error
    }
}
```

### 4. API Endpoint Update

**File:** `apps/diagnostic-center/app/api/states/route.ts`

**Changed From:**

```typescript
import { getManagementContext } from "@healthai/database";
const { db } = await getManagementContext();
```

**Changed To:**

```typescript
import { getDiagnosticTenantContext } from "@healthai/database";
import { getCurrentUser } from "@/lib/auth";

const user = await getCurrentUser();
const { db } = await getDiagnosticTenantContext(user.tenantId);
```

**Key Changes:**

- Now uses diagnostic database instead of management database
- Requires authentication (user must be logged in)
- Tenant-aware (uses user's tenantId)
- Same caching strategy (1 hour cache)

## Seed Execution Order

When `SeedService.seedAll(tenantId)` is called:

1. **Countries and States** (global data)
2. **Equipment** (tenant-specific)
3. **Imaging Services** (tenant-specific)
4. **Lab Tests** (tenant-specific)
5. **Packages** (tenant-specific)

## Benefits

### 1. Data Locality

- Location data stored in same database as patient data
- No cross-database queries needed
- Better performance and simpler architecture

### 2. Tenant Isolation

- Each tenant database has its own copy of location data
- Can customize states/countries per tenant if needed
- Follows existing tenant isolation pattern

### 3. Consistency

- Follows same pattern as equipment, imaging, lab tests
- Uses same seed service infrastructure
- Consistent upsert logic (idempotent)

### 4. Extensibility

- Easy to add more countries
- Can add cities in the future
- Can add custom location data per tenant

## Database Migration Required

After these changes, you need to:

1. **Generate Prisma Client:**

```bash
cd packages/database
npx prisma generate --schema=prisma/diagnostic/schema.prisma
```

2. **Create Migration:**

```bash
npx prisma migrate dev --name add_countries_states --schema=prisma/diagnostic/schema.prisma
```

3. **Run Seed:**

```typescript
import { SeedService } from "@healthai/services";

await SeedService.seedAll(tenantId);
```

Or run seed for specific tenant:

```bash
# In your seed script
node -e "require('@healthai/services').SeedService.seedAll('your-tenant-id')"
```

## Testing Checklist

### Database

- [ ] Prisma client generated successfully
- [ ] Migration created and applied
- [ ] Country table created
- [ ] State table created
- [ ] Foreign key relationship works

### Seed Service

- [ ] Countries seed successfully
- [ ] States seed successfully
- [ ] Upsert logic works (re-running doesn't duplicate)
- [ ] All 36 Indian states/UTs seeded
- [ ] Seed runs before other data

### API Endpoint

- [ ] GET /api/states returns Indian states
- [ ] States sorted alphabetically
- [ ] Authentication required
- [ ] Caching works
- [ ] Error handling works

### UI Integration

- [ ] Patient registration form loads states
- [ ] State dropdown populated correctly
- [ ] All states visible in dropdown
- [ ] State selection works

## Files Modified

1. `packages/database/prisma/diagnostic/schema.prisma` - Added Country and State models
2. `packages/services/src/diagnostic/seed-data/countries-states.ts` - Created seed data
3. `packages/services/src/diagnostic/seed-service.ts` - Added seeding method
4. `apps/diagnostic-center/app/api/states/route.ts` - Updated to use diagnostic DB

## Future Enhancements

### 1. Cities

Add City model:

```prisma
model City {
  id        String   @id @default(cuid())
  name      String
  stateCode String
  state     State    @relation(fields: [stateCode], references: [code])

  @@unique([stateCode, name])
  @@index([stateCode])
  @@map("cities")
}
```

### 2. Pincodes

Add Pincode model with city/state mapping:

```prisma
model Pincode {
  code      String   @id // "560001"
  cityName  String
  stateCode String
  state     State    @relation(fields: [stateCode], references: [code])

  @@index([stateCode])
  @@map("pincodes")
}
```

### 3. Multi-Country Support

Extend seed data to include more countries:

```typescript
export const COUNTRIES_SEED_DATA = [
  { code: "IN", name: "India", phoneCode: "+91", currency: "INR" },
  { code: "US", name: "United States", phoneCode: "+1", currency: "USD" },
  { code: "GB", name: "United Kingdom", phoneCode: "+44", currency: "GBP" },
];
```

### 4. Tenant Customization

Allow tenants to add custom locations:

```typescript
model CustomLocation {
  id       String @id @default(cuid())
  tenantId String
  type     String // "state", "city", "area"
  name     String
  parentId String?

  @@index([tenantId])
}
```

## Status

✅ **COMPLETE** - Countries and States models added to diagnostic schema with seed data and service integration.
