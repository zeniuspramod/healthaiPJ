# Super Admin Portal - Database Setup Guide

This guide will help you set up the Super Admin Portal database with initial seed data.

## Prerequisites

- PostgreSQL database (local or remote)
- Node.js 18+ installed
- npm or yarn package manager

## Quick Setup

### Option 1: Automated Setup (Recommended)

**On Windows (PowerShell):**
```powershell
.\scripts\setup-db.ps1
```

**On Linux/Mac:**
```bash
chmod +x scripts/setup-db.sh
./scripts/setup-db.sh
```

### Option 2: Manual Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   Create a `.env` file in the `super-admin-portal` directory:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/healthai_superadmin?schema=public"
   NEXTAUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   ```

3. **Generate Prisma Client:**
   ```bash
   npx prisma generate
   ```

4. **Run migrations:**
   ```bash
   npx prisma migrate dev
   ```

5. **Seed the database:**
   ```bash
   npm run db:seed
   ```

## Default Credentials

After seeding, log in with:

- **Email:** `admin@healthai.com`
- **Password:** `SuperAdmin123!`

⚠️ **SECURITY WARNING**: Change this password immediately after first login!

## What Gets Created

The seed file creates:

### 1. Super Admin User
- Full access to the Super Admin Portal
- Can manage tenants, subscriptions, licenses, and integrations

### 2. Medical Specialties (8)
Pre-configured specialties for tenant categorization:
- Cardiology, Neurology, Orthopedics, Pediatrics
- Oncology, Dermatology, Psychiatry, General Practice

### 3. License Types (10)
Available modules and features:
- **Modules**: Inpatient, Outpatient, Pharmacy, Laboratory, Radiology, Billing
- **Features**: Telehealth, Patient Portal
- **Capacity**: User Seats, Storage

### 4. Integration Templates (4)
Pre-configured integration options:
- OpenAI GPT-4 (AI assistance)
- Twilio SMS (notifications)
- SendGrid Email (email delivery)
- Stripe Payments (billing)

## Database Commands

### View Database in Prisma Studio
```bash
npx prisma studio
```
Opens a web interface at http://localhost:5555

### Reset Database (⚠️ Deletes all data!)
```bash
npm run db:reset
```

### Run Seed Only
```bash
npm run db:seed
```

### Create New Migration
```bash
npx prisma migrate dev --name your_migration_name
```

### Apply Migrations (Production)
```bash
npx prisma migrate deploy
```

## Troubleshooting

### Error: "Can't reach database server"

**Check:**
1. PostgreSQL is running
2. DATABASE_URL in `.env` is correct
3. Database exists
4. User has proper permissions

**Create database manually:**
```sql
CREATE DATABASE healthai_superadmin;
```

### Error: "tsx: command not found"

**Solution:**
```bash
npm install
```

### Error: "Prisma Client not generated"

**Solution:**
```bash
npx prisma generate
```

### Error: "Migration failed"

**Solution:**
```bash
# Reset and start fresh
npm run db:reset
```

### Error: "bcryptjs not found"

**Solution:**
```bash
npm install bcryptjs @types/bcryptjs
```

## Database Schema

The Super Admin Portal uses a separate database from tenant portals:

- **Super Admin DB**: Tenant metadata, subscriptions, licenses, integrations
- **Tenant DBs**: Patient data, appointments, medical records (separate per tenant)

## Environment Variables

Required environment variables:

```env
# Database
DATABASE_URL="postgresql://user:password@host:5432/database"

# Authentication
NEXTAUTH_SECRET="generate-a-secure-random-string"
NEXTAUTH_URL="http://localhost:3000"

# Optional: Tenant Portal API (for user provisioning)
TENANT_PORTAL_URL="http://localhost:3001"
```

## Production Deployment

Before deploying to production:

1. **Change default password**
2. **Use strong NEXTAUTH_SECRET**
3. **Enable SSL for database connection**
4. **Set up database backups**
5. **Configure proper access controls**
6. **Enable MFA for super admin accounts**
7. **Review and customize seed data**

### Production DATABASE_URL Example:
```env
DATABASE_URL="postgresql://user:password@host:5432/database?sslmode=require"
```

## Next Steps

After database setup:

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:3000

3. Log in with default credentials

4. **Change the password immediately!**

5. Start creating tenants and managing the platform

## Additional Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Next.js Documentation](https://nextjs.org/docs)

## Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review the Prisma logs
3. Check database connection
4. Verify environment variables
5. Consult the project documentation
