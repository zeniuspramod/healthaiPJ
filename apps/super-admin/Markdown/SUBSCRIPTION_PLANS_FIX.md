# Subscription Plans Fix - Database Integration

## Issue
The licenses tab in the tenant onboarding wizard was displaying hardcoded subscription plans instead of fetching them from the database.

## Changes Made

### 1. Database Schema Update
Added a new `SubscriptionPlan` model to store subscription plan templates:

```prisma
model SubscriptionPlan {
  id           String   @id @default(cuid())
  name         String   @unique
  description  String
  billingCycle String
  price        Float
  currency     String   @default("USD")
  features     Json
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([isActive])
  @@map("subscription_plans")
}
```

### 2. API Route Update
Updated `/api/subscription-plans/route.ts` to fetch plans from the database:

**Before:**
- Hardcoded array of 4 subscription plans
- Plans were static and couldn't be managed

**After:**
- Fetches active plans from the `subscription_plans` table
- Plans are ordered by price (ascending)
- Fully dynamic and manageable through the database

### 3. Seed Data Update
Updated `prisma/seed.ts` to populate the subscription plans table with:
- Basic Plan ($99/month)
- Professional Plan ($299/month)
- Enterprise Plan ($999/month)
- Trial Plan ($0/month)

Each plan includes:
- Name and description
- Billing cycle
- Price and currency
- Features list (stored as JSON)
- Active status

### 4. Migration Applied
Created and applied migration: `20251209084839_add_subscription_plans`

## Testing
1. Migration applied successfully
2. Seed data populated 4 subscription plans
3. API route compiles without errors
4. Prisma client regenerated with new model

## Benefits
- Subscription plans can now be managed through the database
- Plans can be added, updated, or deactivated without code changes
- Consistent with the rest of the application's data-driven architecture
- Supports future admin UI for managing subscription plans

## Next Steps (Optional)
Consider adding:
1. Admin UI page to manage subscription plans (CRUD operations)
2. Plan versioning or history tracking
3. Plan-to-license mappings (which licenses are included in each plan)
4. Promotional pricing or discount support
