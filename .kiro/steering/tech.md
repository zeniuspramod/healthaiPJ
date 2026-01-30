# Technology Stack

## Build System

**Monorepo**: TurboRepo with npm workspaces managing multiple apps and shared packages.

**Package Manager**: npm@10.2.4

## Frontend Stack

- **Framework**: Next.js 16 (App Router)
- **React**: v19.2.1
- **TypeScript**: v5.7.2
- **Styling**: Tailwind CSS 3.4 + tailwindcss-animate
- **UI Components**: Radix UI primitives + shadcn/ui patterns (via `@healthai/ui`)
- **Forms**: react-hook-form + zod validation
- **State Management**: Server Components by default, SWR for client-side data fetching
- **Icons**: lucide-react

## Backend Stack

- **Runtime**: Node.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js v4/v5 (varies by app)
- **Session Storage**: Redis (ioredis)
- **Queue System**: BullMQ
- **Real-time**: Socket.io + WebSockets
- **Validation**: Zod schemas

## Database Architecture

Three Prisma schemas in `packages/database/prisma/`:

- **Management Schema**: Global control plane (`Tenant`, `AuthIdentity`, `Subscription`)
- **Application Schema**: Tenant-specific hospital data (`Patient`, `Doctor`, `Appointment`)
- **Diagnostic Schema**: Lab-specific data (`LabOrder`, `TestResult`, `Sample`)

## Shared Packages

- `@healthai/database` - Prisma clients and connection management
- `@healthai/services` - Business logic and cross-cutting concerns
- `@healthai/ui` - Shared React component library
- `@healthai/integrations` - Third-party API integrations
- `@healthai/config` - Shared configuration
- `@healthai/proxy` - Proxy utilities
- `@healthai/testing` - Testing utilities and setup

## Testing

- **Framework**: Vitest
- **UI Testing**: @testing-library/react + jsdom
- **Property-Based Testing**: fast-check (super-admin)

## Code Quality

- **Linting**: ESLint 9 with TypeScript plugin
- **Formatting**: Prettier 3.4
- **Git Hooks**: Husky + lint-staged
- **Type Checking**: Strict TypeScript mode

## Common Commands

```bash
# Development
npm run dev              # Start all apps in dev mode
npm run build            # Build all apps
npm run lint             # Lint all code
npm run lint:fix         # Auto-fix linting issues
npm run format           # Format code with Prettier
npm run test             # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage reports

# Database
npm run db:generate      # Generate Prisma clients
npm run db:push          # Push schema changes
npm run db:studio        # Open Prisma Studio

# Per-App Commands (run from app directory)
cd apps/diagnostic-center
npm run dev              # Start diagnostic center (custom server)
npm run voice            # Start voice server
npm run test:run         # Run tests once

cd apps/tenant
npm run validate-config  # Validate tenant configuration
npm run deploy           # Validate + build for deployment
```

## Deployment

- **Containerization**: Docker support with docker-compose
- **Process Management**: PM2 (ecosystem.config.js)
- **Environment**: .env files per app + shared .env at root
