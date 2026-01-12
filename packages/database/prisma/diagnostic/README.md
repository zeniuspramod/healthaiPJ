# Diagnostic Database

This folder contains the schema and migrations for the **Diagnostic Database** (`healthai_diagnostic`).

## Purpose

The diagnostic database stores operational data for diagnostic centers (shared deployment model). It contains:
- Patients
- Lab tests and orders
- Imaging services and orders
- Test results
- Appointments
- Referring providers
- Commission tracking
- WhatsApp messaging

## Schema File

`schema.prisma` - Prisma schema for the diagnostic database

## Migrations

`migrations/` - All migrations for the diagnostic database

## Database

- **Name**: `healthai_diagnostic`
- **Environment Variable**: `DIAGNOSTIC_DATABASE_URL`
- **Used By**: Diagnostic centers with shared deployment model

## Commands

```bash
# Generate Prisma client
npm run generate:diagnostic

# Create a new migration
npx prisma migrate dev --name my_migration --schema=./prisma/diagnostic/schema.prisma

# Apply migrations (production)
npx prisma migrate deploy --schema=./prisma/diagnostic/schema.prisma

# View database in Prisma Studio
npx prisma studio --schema=./prisma/diagnostic/schema.prisma
```

## Important Notes

⚠️ **This database should NEVER contain:**
- Tenant configuration
- Super admin accounts
- Subscription data
- Platform integrations

These belong in the management database.

✅ **This database SHOULD contain:**
- Patient records
- Lab and imaging orders
- Test results
- Diagnostic center operational data
