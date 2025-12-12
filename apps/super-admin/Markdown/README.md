# Super Admin Portal

The Super Admin Portal is a standalone Next.js application for managing the HealthAI platform. It provides centralized management of tenants, subscriptions, licenses, integrations, and system-wide operations.

## Features

- **Tenant Management**: Create, update, suspend, and manage hospital/clinic tenants
- **Subscription Management**: Manage subscription plans and billing
- **License Management**: Assign and revoke feature licenses to tenants
- **Integration Management**: Configure and assign third-party integrations
- **Audit Logging**: Track all super admin actions for compliance
- **Analytics Dashboard**: Monitor platform health and tenant metrics
- **Specialty Management**: Manage medical specialties available to tenants

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (via Prisma ORM)
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS
- **UI Components**: @healthai/shared library
- **Validation**: Zod

## Getting Started

### Quick Start

**See [QUICK_START.md](./QUICK_START.md) for the fastest way to get up and running!**

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Super Admin Database created and accessible

### Automated Setup (Recommended)

**Windows:**
```powershell
.\scripts\setup-db.ps1
```

**Linux/Mac:**
```bash
chmod +x scripts/setup-db.sh && ./scripts/setup-db.sh
```

This will:
- Install dependencies
- Generate Prisma client
- Run migrations
- Seed initial data (including super admin user)

### Manual Setup

See [DATABASE_SETUP.md](./DATABASE_SETUP.md) for detailed manual setup instructions.

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials and secrets
   ```

3. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

4. Run database migrations:
   ```bash
   npx prisma migrate dev
   ```

5. Seed initial data:
   ```bash
   npm run db:seed
   ```

### Default Credentials

After seeding, login with:
- **Email**: `admin@healthai.com`
- **Password**: `SuperAdmin123!`

⚠️ **Change this password immediately after first login!**

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
super-admin-portal/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   ├── login/             # Login page
│   └── layout.tsx         # Root layout
├── lib/                   # Utility functions and services
│   ├── auth.ts           # NextAuth configuration
│   ├── db.ts             # Prisma client
│   └── super-admin-auth.ts # Authentication helpers
├── prisma/               # Database schema and migrations
│   └── schema.prisma     # Prisma schema
├── types/                # TypeScript type definitions
└── public/               # Static assets
```

## Environment Variables

See `.env.example` for all required environment variables.

### Required Variables

- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_SECRET`: Secret for JWT signing
- `NEXTAUTH_URL`: Base URL of the portal

### Optional Variables

- `TENANT_API_BASE_URL`: URL of Tenant Portal (for metrics collection)
- `TENANT_API_KEY`: API key for Tenant Portal
- `ENCRYPTION_KEY`: Key for encrypting sensitive data
- `DATADOG_API_KEY`: DataDog monitoring (optional)

## Authentication

The portal uses NextAuth.js with credentials provider:

- Super admins authenticate with email/password
- Passwords are hashed with bcryptjs
- JWT tokens include portal-specific claims
- Session expires after 24 hours

## Database Schema

The Super Admin Database contains:

- **SuperAdmin**: Super admin user accounts
- **Tenant**: Tenant metadata (not clinical data)
- **Subscription**: Subscription plans and billing
- **LicenseType**: Available license types
- **SubscriptionLicense**: License assignments
- **IntegrationTemplate**: Integration configurations
- **IntegrationAssignment**: Integration assignments to tenants
- **Specialty**: Medical specialties
- **TenantSpecialty**: Specialty assignments
- **AuditLog**: Audit trail of all actions
- **TenantMetrics**: Cached usage metrics from tenants

## API Endpoints

### Internal APIs (for Super Admin UI)
- `/api/tenants` - Tenant CRUD operations
- `/api/subscriptions` - Subscription management
- `/api/licenses` - License management
- `/api/integrations` - Integration management

### External APIs (for Tenant/Patient Portals)
- `/api/external/tenants/:id/licenses` - Get tenant licenses
- `/api/external/tenants/:id/integrations` - Get tenant integrations
- `/api/external/tenants/:id/features` - Get tenant features

## Security

- All passwords hashed with bcryptjs (cost factor 12)
- JWT tokens with portal-specific claims
- API routes protected with `withSuperAdmin` HOC
- Audit logging for all actions
- HTTPS enforced in production
- Rate limiting (to be implemented)

## Database Management

```bash
# Seed database
npm run db:seed

# Reset database (⚠️ deletes all data!)
npm run db:reset

# Open Prisma Studio (database GUI)
npx prisma studio

# Create new migration
npx prisma migrate dev --name your_migration_name
```

See [DATABASE_SETUP.md](./DATABASE_SETUP.md) for more details.

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run property-based tests
npm test -- property

# Check code formatting
npm run format:check

# Format code
npm run format

# Lint code
npm run lint
```

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Configure environment variables
4. Deploy

### Docker

```bash
# Build image
docker build -t super-admin-portal .

# Run container
docker run -p 3000:3000 --env-file .env super-admin-portal
```

### Manual Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Start the production server:
   ```bash
   npm start
   ```

## Monitoring

The portal supports integration with:

- **DataDog**: Application performance monitoring
- **New Relic**: Performance and error tracking
- **Sentry**: Error tracking (to be configured)

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## License

Proprietary - HealthAI Platform

## Support

For issues or questions, contact the HealthAI development team.

## Documentation

- **[QUICK_START.md](./QUICK_START.md)** - Get started in 3 steps
- **[DATABASE_SETUP.md](./DATABASE_SETUP.md)** - Complete database setup guide
- **[SEED_SUMMARY.md](./SEED_SUMMARY.md)** - Details about seed data
- **[FIX_SUMMARY.md](./FIX_SUMMARY.md)** - Recent fixes and updates
- **[prisma/README.md](./prisma/README.md)** - Database schema documentation

## Related Projects

- **Tenant Portal**: Hospital/clinic management portal
- **Patient Portal**: Patient-facing portal
- **@healthai/shared**: Shared library for all portals
