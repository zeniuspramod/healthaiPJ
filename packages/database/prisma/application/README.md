# Application Database

This folder contains the schema and migrations for the **Application Database** (`healthai_shared` or isolated tenant databases).

## Purpose

The application database stores operational data for hospitals, clinics, and practices. It contains:
- Patients
- Appointments
- Admissions and wards
- Departments and staff
- Lab and imaging orders
- Prescriptions and medications
- Surgeries and operations
- Insurance and billing
- Medical records

## Schema File

`schema.prisma` - Prisma schema for the application database

## Migrations

`migrations/` - All migrations for the application database

## Databases

- **Shared**: `healthai_shared` (for shared deployment model)
- **Isolated**: Individual databases per tenant (for isolated deployment model)
- **Environment Variable**: `APPLICATION_DATABASE_URL`
- **Used By**: Hospitals, clinics, practices

## Commands

```bash
# Generate Prisma client
npm run generate:application

# Create a new migration
npx prisma migrate dev --name my_migration --schema=./prisma/application/schema.prisma

# Apply migrations (production)
npx prisma migrate deploy --schema=./prisma/application/schema.prisma

# View database in Prisma Studio
npx prisma studio --schema=./prisma/application/schema.prisma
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
- Hospital/clinic operational data
- Medical records
- Billing and insurance data
