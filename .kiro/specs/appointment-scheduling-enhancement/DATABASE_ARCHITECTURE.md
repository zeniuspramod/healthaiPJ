# Database Architecture - Appointment Scheduling Enhancement

## Database Separation Overview

The HealthAI platform uses **three separate databases**:

```
┌─────────────────────────────────────────────────────────────────┐
│                    HealthAI Platform                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐ │
│  │   Management DB  │  │  Diagnostic DB   │  │ Application DB│ │
│  │ (Control Plane)  │  │ (Diagnostic Ctr) │  │ (Tenant Data) │ │
│  ├──────────────────┤  ├──────────────────┤  ├───────────────┤ │
│  │ • Tenants        │  │ • Lab Orders     │  │ • Appointments│ │
│  │ • Subscriptions  │  │ • Test Results   │  │ • Patients    │ │
│  │ • Super Admins   │  │ • Imaging Orders │  │ • Doctors     │ │
│  │ • Licenses       │  │ • Samples        │  │ • Schedules   │ │
│  │ • Integrations   │  │ • Equipment      │  │ • Payments    │ │
│  └──────────────────┘  └──────────────────┘  └───────────────┘ │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Appointment Scheduling Schema Location

### ✅ Application Database (Tenant Data)

**All appointment scheduling changes go here:**

- **Database Name**: `healthai_shared` (shared) or tenant-specific isolated DB
- **Schema File**: `packages/database/prisma/application/schema.prisma`
- **Environment Variable**: `APPLICATION_DATABASE_URL`

**New Models Added:**

1. ✅ `DoctorSchedule` - Weekly recurring schedules
2. ✅ `DoctorAvailability` - Date-specific availability overrides
3. ✅ `AppointmentSlot` - Generated time slots
4. ✅ `AppointmentPayment` - Payment records
5. ✅ `PaymentMethodConfig` - Payment method configuration

**Updated Models:**

1. ✅ `User` (Doctor) - Add consultation fee, slot duration, buffer time
2. ✅ `Appointment` - Add slot reference, payment status

### ❌ Management Database (Control Plane)

**NO changes here** - This database is for platform-level data only:

- Tenants
- Subscriptions
- Super Admins
- Platform Licenses
- Platform Integrations

### ❌ Diagnostic Database

**NO changes here** - This database is for diagnostic center operations only:

- Lab Orders
- Test Results
- Imaging Orders
- Sample Management

## Migration Commands

### Development (Create Migration)

```bash
# Navigate to database package
cd packages/database

# Create migration for Application database
npx prisma migrate dev \
  --name appointment_scheduling_enhancement \
  --schema=./prisma/application/schema.prisma
```

### Production (Apply Migration)

```bash
# Navigate to database package
cd packages/database

# Apply migration to Application database
npx prisma migrate deploy \
  --schema=./prisma/application/schema.prisma
```

### Generate Prisma Client

```bash
# Generate all clients
npm run db:generate

# Or generate Application client only
npm run generate:application
```

## Safety Checklist

Before running migrations:

- [ ] ✅ Confirmed schema file is `prisma/application/schema.prisma`
- [ ] ✅ Confirmed environment variable is `APPLICATION_DATABASE_URL`
- [ ] ✅ Reviewed generated migration SQL
- [ ] ✅ Backed up Application database
- [ ] ✅ Tested migration in development/staging first
- [ ] ❌ NOT touching Management database
- [ ] ❌ NOT touching Diagnostic database

## Why Application Database?

**Appointments are tenant-specific clinical data:**

- Each tenant (hospital/clinic) has their own doctors
- Each tenant has their own schedules and availability
- Each tenant has their own patients and appointments
- Each tenant has their own payment configurations

**This data should NOT be in:**

- ❌ Management DB - That's for platform-level tenant management
- ❌ Diagnostic DB - That's for diagnostic center operations (lab tests, imaging)

## Multi-Tenancy Support

The Application database supports both deployment models:

### Shared Deployment

- Single database: `healthai_shared`
- All tenants share the same database
- Data isolated by `tenantId` field
- All new models include `tenantId` field

### Isolated Deployment

- Each tenant has their own database
- Database name: `healthai_tenant_{tenantId}`
- Complete data isolation
- Same schema, different database instance

**Our schema supports both models** - All models include `tenantId` for shared deployment, and work perfectly in isolated deployment too.

## File Locations

```
packages/database/
├── prisma/
│   ├── application/              ← ALL CHANGES HERE
│   │   ├── schema.prisma         ← Edit this file
│   │   ├── migrations/           ← Migrations created here
│   │   └── README.md
│   ├── management/               ← NO CHANGES
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── diagnostic/               ← NO CHANGES
│       ├── schema.prisma
│       └── migrations/
└── src/
    └── generated/
        ├── application-client/   ← Generated Prisma client
        ├── management-client/
        └── diagnostic-client/
```

## Common Mistakes to Avoid

### ❌ WRONG: Adding to Management schema

```prisma
// packages/database/prisma/management/schema.prisma
model DoctorSchedule {  // ❌ WRONG DATABASE!
  // ...
}
```

### ❌ WRONG: Adding to Diagnostic schema

```prisma
// packages/database/prisma/diagnostic/schema.prisma
model AppointmentSlot {  // ❌ WRONG DATABASE!
  // ...
}
```

### ✅ CORRECT: Adding to Application schema

```prisma
// packages/database/prisma/application/schema.prisma
model DoctorSchedule {  // ✅ CORRECT!
  id       String @id @default(cuid())
  tenantId String  // ✅ Multi-tenancy support
  // ...
}
```

## Verification

After running migrations, verify:

```bash
# Connect to Application database
psql $APPLICATION_DATABASE_URL

# Check new tables exist
\dt doctor_schedules
\dt doctor_availabilities
\dt appointment_slots
\dt appointment_payments
\dt payment_method_configs

# Verify tenantId columns exist
\d doctor_schedules

# Exit
\q
```

## Rollback Plan

If migration fails:

1. **Restore from backup**

   ```bash
   pg_restore -d healthai_shared backup.dump
   ```

2. **Mark migration as rolled back**

   ```bash
   npx prisma migrate resolve --rolled-back MIGRATION_NAME \
     --schema=./prisma/application/schema.prisma
   ```

3. **Fix schema issues**

4. **Try again in staging first**

## Questions?

- **Q: Can I add fields to User model?**
  - A: Yes! User model is in Application database. Add fields related to doctors (consultationFee, slotDuration, etc.)

- **Q: Can I add fields to Appointment model?**
  - A: Yes! Appointment model is in Application database. Add fields for slot reference and payment status.

- **Q: Should I add tenantId to new models?**
  - A: Yes! All models in Application database should have tenantId for multi-tenancy support.

- **Q: What if I need to query across databases?**
  - A: You can't with Prisma. Use separate queries and join in application code, or use raw SQL with proper connection management.
