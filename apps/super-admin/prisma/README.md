# Database Seeding

This directory contains the database schema and seed file for the Super Admin Portal.

## Seed File

The `seed.ts` file creates initial data for the Super Admin Portal, including:

- **Super Admin User**: Default admin account for accessing the portal
- **Specialties**: Medical specialties for tenant categorization
- **License Types**: Available license modules and features
- **Integration Templates**: Pre-configured integration options

## Running the Seed

### First Time Setup

1. Install dependencies (if not already done):
   ```bash
   npm install
   ```

2. Generate Prisma Client:
   ```bash
   npx prisma generate
   ```

3. Run migrations:
   ```bash
   npx prisma migrate dev
   ```

4. Run the seed:
   ```bash
   npm run db:seed
   ```

### Using the Seed Script

```bash
# Run seed only
npm run db:seed

# Reset database and run seed (WARNING: Deletes all data!)
npm run db:reset
```

## Default Super Admin Credentials

After seeding, you can log in with:

- **Email**: `admin@healthai.com`
- **Password**: `SuperAdmin123!`

⚠️ **IMPORTANT**: Change this password immediately after first login!

## What Gets Seeded

### 1. Super Admin User
- Email: admin@healthai.com
- Role: super_admin
- Status: Active

### 2. Medical Specialties (8)
- Cardiology
- Neurology
- Orthopedics
- Pediatrics
- Oncology
- Dermatology
- Psychiatry
- General Practice

### 3. License Types (10)
**Modules:**
- Inpatient Management
- Outpatient Management
- Pharmacy Management
- Laboratory Management
- Radiology Management
- Billing & Insurance

**Features:**
- Telehealth
- Patient Portal

**Capacity:**
- User Seats
- Storage (GB)

### 4. Integration Templates (4)
- OpenAI GPT-4 (LLM)
- Twilio SMS
- SendGrid Email
- Stripe Payments

## Customizing the Seed

To customize the seed data:

1. Edit `prisma/seed.ts`
2. Modify the data arrays (specialties, licenseTypes, integrationTemplates)
3. Run `npm run db:seed` again

The seed uses `upsert` operations, so it's safe to run multiple times without creating duplicates.

## Troubleshooting

### Error: "tsx: command not found"
```bash
npm install
```

### Error: "Prisma Client not generated"
```bash
npx prisma generate
```

### Error: "Database connection failed"
Check your `.env` file and ensure `DATABASE_URL` is correctly set.

### Reset Everything
```bash
npm run db:reset
```
This will:
1. Drop all tables
2. Run all migrations
3. Run the seed file

## Production Considerations

⚠️ **DO NOT** use the default credentials in production!

Before deploying to production:
1. Change the super admin password
2. Consider removing or modifying the seed file
3. Use environment variables for sensitive data
4. Implement proper password policies
5. Enable MFA for super admin accounts
