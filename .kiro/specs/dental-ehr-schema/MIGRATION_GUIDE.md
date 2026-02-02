# Dental EHR Migration Guide

This guide covers database migration strategies for the Dental EHR system.

## Quick Start

### Development Environment

```bash
# 1. Set environment variable
export DENTAL_DATABASE_URL="postgresql://user:password@localhost:5432/healthai_dental"

# 2. Generate Prisma client
cd packages/database
npx prisma generate --schema=prisma/dental/schema.prisma

# 3. Push schema (no migration files)
npx prisma db push --schema=prisma/dental/schema.prisma

# 4. Seed data
npm run seed:dental
```

### Production Environment

```bash
# 1. Create migration
npx prisma migrate dev --name init_dental_schema --schema=prisma/dental/schema.prisma

# 2. Review migration SQL
cat prisma/dental/migrations/*/migration.sql

# 3. Test on staging
npx prisma migrate deploy --schema=prisma/dental/schema.prisma

# 4. Deploy to production
npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

## Migration Workflow

### Creating a New Migration

1. **Update Schema**

   ```prisma
   // Add new model or field to schema.prisma
   model ToothChart {
     id       String @id @default(cuid())
     tenantId String
     // ... fields
   }
   ```

2. **Generate Migration**

   ```bash
   npx prisma migrate dev --name add_tooth_chart --schema=prisma/dental/schema.prisma
   ```

3. **Review Generated SQL**

   ```bash
   cat prisma/dental/migrations/20240101000000_add_tooth_chart/migration.sql
   ```

4. **Test Migration**

   ```bash
   # Apply to development database
   npx prisma migrate dev --schema=prisma/dental/schema.prisma

   # Verify schema
   npx prisma db pull --schema=prisma/dental/schema.prisma
   ```

5. **Commit Migration**
   ```bash
   git add prisma/dental/migrations/
   git commit -m "feat(dental): add tooth chart model"
   ```

### Applying Migrations

#### Development

```bash
# Apply all pending migrations
npx prisma migrate dev --schema=prisma/dental/schema.prisma

# Apply specific migration
npx prisma migrate resolve --applied <migration_name> --schema=prisma/dental/schema.prisma
```

#### Production

```bash
# Check migration status
npx prisma migrate status --schema=prisma/dental/schema.prisma

# Apply pending migrations
npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

## Common Migration Scenarios

### Adding a New Model

```prisma
// schema.prisma
model ToothChart {
  id        String   @id @default(cuid())
  tenantId  String
  patientId String
  chartDate DateTime @default(now())

  @@index([tenantId])
  @@index([patientId])
  @@map("tooth_charts")
}
```

```bash
npx prisma migrate dev --name add_tooth_chart_model --schema=prisma/dental/schema.prisma
```

### Adding a Field

```prisma
// Add field to existing model
model Patient {
  // ... existing fields
  middleName String? // New optional field
}
```

```bash
npx prisma migrate dev --name add_patient_middle_name --schema=prisma/dental/schema.prisma
```

### Adding an Index

```prisma
model Patient {
  // ... fields

  @@index([tenantId, email]) // New composite index
}
```

```bash
npx prisma migrate dev --name add_patient_email_index --schema=prisma/dental/schema.prisma
```

### Adding an Enum

```prisma
enum ToothStatus {
  present
  missing
  extracted
  impacted
}

model ToothChart {
  status ToothStatus
}
```

```bash
npx prisma migrate dev --name add_tooth_status_enum --schema=prisma/dental/schema.prisma
```

### Renaming a Field

```prisma
// Before
model Patient {
  name String
}

// After
model Patient {
  firstName String @map("name") // Preserve column name
}
```

```bash
npx prisma migrate dev --name rename_patient_name_to_first_name --schema=prisma/dental/schema.prisma
```

### Adding a Relation

```prisma
model Patient {
  id         String      @id @default(cuid())
  toothCharts ToothChart[]
}

model ToothChart {
  id        String  @id @default(cuid())
  patientId String
  patient   Patient @relation(fields: [patientId], references: [id])
}
```

```bash
npx prisma migrate dev --name add_patient_tooth_chart_relation --schema=prisma/dental/schema.prisma
```

## Data Migrations

For complex data transformations, create a separate TypeScript migration script:

```typescript
// migrations/scripts/20240101_migrate_patient_names.ts
import { sharedDentalDb } from "../../src/dental-client";

async function migratePatientNames() {
  const patients = await sharedDentalDb.patient.findMany();

  for (const patient of patients) {
    // Split full name into first and last
    const [firstName, ...lastNameParts] = patient.name.split(" ");
    const lastName = lastNameParts.join(" ");

    await sharedDentalDb.patient.update({
      where: { id: patient.id },
      data: { firstName, lastName },
    });
  }
}

migratePatientNames()
  .then(() => console.log("Migration completed"))
  .catch(console.error)
  .finally(() => sharedDentalDb.$disconnect());
```

Run data migration:

```bash
npx ts-node migrations/scripts/20240101_migrate_patient_names.ts
```

## Multi-Tenant Migrations

### Shared Database

For shared database deployments, migrations apply to all tenants:

```bash
# Apply migration to shared database
DENTAL_DATABASE_URL="postgresql://..." npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

### Isolated Databases

For isolated deployments, apply migrations to each tenant database:

```typescript
// scripts/migrate-all-tenants.ts
import { managementDb } from "../client-factory";
import { PrismaClient as DentalClient } from "../src/generated/dental-client";

async function migrateAllTenants() {
  const tenants = await managementDb.tenant.findMany({
    where: { deploymentModel: "isolated" },
  });

  for (const tenant of tenants) {
    console.log(`Migrating tenant: ${tenant.id}`);

    const dentalDb = new DentalClient({
      datasources: {
        db: { url: tenant.databaseConnectionString },
      },
    });

    // Apply migrations programmatically
    // Note: Prisma doesn't support programmatic migrations yet
    // Use CLI with dynamic connection string instead

    await dentalDb.$disconnect();
  }
}
```

## Rollback Strategies

### Undo Last Migration

```bash
# Reset to previous migration
npx prisma migrate resolve --rolled-back <migration_name> --schema=prisma/dental/schema.prisma
```

### Full Reset (CAUTION: Deletes all data)

```bash
# Development only!
npx prisma migrate reset --schema=prisma/dental/schema.prisma
```

### Manual Rollback

1. Identify migration to rollback
2. Create reverse migration SQL
3. Apply manually:

```sql
-- Reverse migration example
DROP TABLE IF EXISTS tooth_charts;
```

```bash
psql $DENTAL_DATABASE_URL -f rollback.sql
```

## Migration Best Practices

### 1. Always Test Migrations

```bash
# Create test database
createdb healthai_dental_test

# Apply migrations
DENTAL_DATABASE_URL="postgresql://localhost/healthai_dental_test" \
  npx prisma migrate deploy --schema=prisma/dental/schema.prisma

# Verify
psql healthai_dental_test -c "\dt"
```

### 2. Backup Before Migration

```bash
# Backup production database
pg_dump $DENTAL_DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore if needed
psql $DENTAL_DATABASE_URL < backup_20240101_120000.sql
```

### 3. Use Descriptive Migration Names

✅ Good:

- `add_tooth_chart_model`
- `add_patient_insurance_fields`
- `add_appointment_status_index`

❌ Bad:

- `migration_1`
- `update_schema`
- `fix`

### 4. Review Generated SQL

Always review the SQL before applying to production:

```bash
cat prisma/dental/migrations/*/migration.sql
```

### 5. Handle Breaking Changes Carefully

For breaking changes, use a multi-step migration:

**Step 1**: Add new field (optional)

```prisma
model Patient {
  oldField String?
  newField String?
}
```

**Step 2**: Migrate data

```typescript
// Copy data from oldField to newField
```

**Step 3**: Make new field required, remove old field

```prisma
model Patient {
  newField String
}
```

## Troubleshooting

### Migration Failed

```bash
# Check migration status
npx prisma migrate status --schema=prisma/dental/schema.prisma

# Mark migration as applied (if manually fixed)
npx prisma migrate resolve --applied <migration_name> --schema=prisma/dental/schema.prisma

# Mark migration as rolled back
npx prisma migrate resolve --rolled-back <migration_name> --schema=prisma/dental/schema.prisma
```

### Schema Drift Detected

```bash
# Pull current database schema
npx prisma db pull --schema=prisma/dental/schema.prisma

# Compare with schema.prisma
# Fix discrepancies manually or create new migration
```

### Client Out of Sync

```bash
# Regenerate Prisma client
npx prisma generate --schema=prisma/dental/schema.prisma

# Restart application
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Dental Schema Migration

on:
  push:
    branches: [main]
    paths:
      - "packages/database/prisma/dental/**"

jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm ci

      - name: Run migrations
        env:
          DENTAL_DATABASE_URL: ${{ secrets.DENTAL_DATABASE_URL }}
        run: |
          cd packages/database
          npx prisma migrate deploy --schema=prisma/dental/schema.prisma
```

## References

- [Prisma Migrate Documentation](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [PostgreSQL Backup and Restore](https://www.postgresql.org/docs/current/backup.html)
- [Multi-Tenant Migration Strategies](https://www.prisma.io/docs/guides/database/multi-tenancy)
