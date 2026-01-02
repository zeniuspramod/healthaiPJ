# HealthAI Database Package

This package contains all Prisma schemas and database clients for the HealthAI platform.

## Structure

```
prisma/
├── management/          # Management database (control plane)
│   ├── schema.prisma
│   ├── migrations/
│   └── README.md
├── diagnostic/          # Diagnostic center database
│   ├── schema.prisma
│   ├── migrations/
│   └── README.md
└── application/         # Hospital/clinic database
    ├── schema.prisma
    ├── migrations/
    └── README.md
```

## Databases

### 1. Management Database (`healthai_super_admin`)
- **Purpose**: Platform control plane
- **Contains**: Tenants, subscriptions, super admins, platform integrations
- **Schema**: `prisma/management/schema.prisma`
- **Env Var**: `MANAGEMENT_DATABASE_URL`

### 2. Diagnostic Database (`healthai_diagnostic`)
- **Purpose**: Diagnostic center operations (shared deployment)
- **Contains**: Patients, lab orders, imaging orders, test results
- **Schema**: `prisma/diagnostic/schema.prisma`
- **Env Var**: `DIAGNOSTIC_DATABASE_URL`

### 3. Application Database (`healthai_shared` or isolated)
- **Purpose**: Hospital/clinic operations
- **Contains**: Patients, appointments, admissions, medical records
- **Schema**: `prisma/application/schema.prisma`
- **Env Var**: `APPLICATION_DATABASE_URL`

## Commands

### Generate All Clients
```bash
npm run db:generate
```

### Generate Individual Clients
```bash
npm run generate:management
npm run generate:diagnostic
npm run generate:application
```

### Create Migrations

**Management:**
```bash
npx prisma migrate dev --name my_migration --schema=./prisma/management/schema.prisma
```

**Diagnostic:**
```bash
npx prisma migrate dev --name my_migration --schema=./prisma/diagnostic/schema.prisma
```

**Application:**
```bash
npx prisma migrate dev --name my_migration --schema=./prisma/application/schema.prisma
```

### Apply Migrations (Production)

**Management:**
```bash
npx prisma migrate deploy --schema=./prisma/management/schema.prisma
```

**Diagnostic:**
```bash
npx prisma migrate deploy --schema=./prisma/diagnostic/schema.prisma
```

**Application:**
```bash
npx prisma migrate deploy --schema=./prisma/application/schema.prisma
```

## Migration Safety Checklist

Before running ANY migration:

- [ ] **Backup created** - Database backed up successfully
- [ ] **Correct schema** - Using the right schema file for the target database
- [ ] **Migration reviewed** - Generated SQL reviewed and understood
- [ ] **No unexpected drops** - No tables being dropped that shouldn't be
- [ ] **Staging tested** - Migration tested in staging environment
- [ ] **Rollback plan** - Know how to restore from backup if needed

## Important Rules

### ⚠️ NEVER Mix Schemas

- Management migrations → Management database ONLY
- Diagnostic migrations → Diagnostic database ONLY
- Application migrations → Application database ONLY

### ⚠️ NEVER Use `migrate dev` in Production

- Development: `prisma migrate dev` (can be destructive)
- Production: `prisma migrate deploy` (safer, only applies pending migrations)

### ⚠️ ALWAYS Review Migration SQL

```bash
# Generate migration without applying
npx prisma migrate dev --create-only --name my_change --schema=./prisma/management/schema.prisma

# Review the SQL
cat prisma/management/migrations/XXXXXX_my_change/migration.sql

# If safe, apply
npx prisma migrate deploy --schema=./prisma/management/schema.prisma
```

## Database Separation

Each database should ONLY contain its intended tables:

**Management Database:**
- ✅ tenants, super_admins, subscriptions, platform_integrations
- ❌ patients, lab_orders, users, appointments

**Diagnostic Database:**
- ✅ patients, lab_orders, imaging_orders, users
- ❌ tenants, super_admins, subscriptions

**Application Database:**
- ✅ patients, appointments, admissions, users
- ❌ tenants, super_admins, subscriptions

## Troubleshooting

### Schema drift detected
```bash
# Check what's different
npx prisma migrate diff \
  --from-schema-datamodel ./prisma/management/schema.prisma \
  --to-schema-datasource ./prisma/management/schema.prisma \
  --script
```

### Wrong tables in database
If you find tables in the wrong database, **DO NOT run migrations** until you understand why they're there. Contact the team lead.

### Migration failed
1. Restore from backup
2. Review migration SQL
3. Fix schema issues
4. Try again in staging first
