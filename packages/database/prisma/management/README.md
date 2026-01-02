# Management Database

This folder contains the schema and migrations for the **Management Database** (`healthai_super_admin`).

## Purpose

The management database is the control plane for the entire HealthAI platform. It stores:
- Super Admin accounts
- Tenants (organizations)
- Subscriptions and licenses
- Platform integrations
- Billing information
- Audit logs

## Schema File

`schema.prisma` - Prisma schema for the management database

## Migrations

`migrations/` - All migrations for the management database

## Database

- **Name**: `healthai_super_admin`
- **Environment Variable**: `MANAGEMENT_DATABASE_URL`

## Commands

```bash
# Generate Prisma client
npm run generate:management

# Create a new migration
npx prisma migrate dev --name my_migration --schema=./prisma/management/schema.prisma

# Apply migrations (production)
npx prisma migrate deploy --schema=./prisma/management/schema.prisma

# View database in Prisma Studio
npx prisma studio --schema=./prisma/management/schema.prisma
```

## Important Notes

⚠️ **This database should NEVER contain:**
- Patient data
- Lab orders
- Imaging orders
- Diagnostic center operational data
- Hospital/clinic operational data

These belong in the diagnostic or application databases.
