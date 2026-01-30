# Project Structure

## Repository Layout

```
healthai-platform/
├── apps/                    # Next.js applications
│   ├── diagnostic-center/   # LIMS for lab operations
│   ├── healthai/           # Marketing site + auth gateway
│   ├── patient/            # Patient-facing portal
│   ├── super-admin/        # Platform management console
│   └── tenant/             # Hospital operations portal
├── packages/               # Shared libraries
│   ├── config/            # Shared configuration
│   ├── database/          # Prisma schemas + clients
│   ├── integrations/      # Third-party API wrappers
│   ├── proxy/             # Proxy utilities
│   ├── services/          # Business logic layer
│   ├── testing/           # Test utilities
│   ├── tsconfig/          # Shared TypeScript configs
│   └── ui/                # Shared React components
├── documentation/          # Architecture docs + guides
├── scripts/               # Utility scripts
└── .kiro/                 # Kiro AI configuration
    ├── specs/             # Feature specifications
    └── steering/          # AI guidance documents
```

## Application Structure

Each app in `apps/` follows Next.js App Router conventions:

```
apps/{app-name}/
├── app/                   # Next.js App Router
│   ├── api/              # API routes
│   ├── {page}/           # Page routes
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Home page
├── components/           # React components
├── lib/                  # App-specific utilities
├── hooks/                # Custom React hooks
├── public/               # Static assets
├── __tests__/            # Test files
├── server.ts             # Custom server (if needed)
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## Package Structure

Shared packages follow a consistent pattern:

```
packages/{package-name}/
├── src/                  # Source code
│   └── index.ts         # Main export
├── __tests__/           # Tests
├── package.json
└── tsconfig.json
```

## Database Package

Special structure for multi-schema Prisma setup:

```
packages/database/
├── prisma/
│   ├── management/       # Global control plane
│   │   └── schema.prisma
│   ├── application/      # Tenant hospital data
│   │   └── schema.prisma
│   └── diagnostic/       # Lab-specific data
│       └── schema.prisma
├── src/                  # Client factories
├── seeds/                # Database seeders
├── tests/                # Database tests
└── index.ts              # Exports clients
```

## Key Conventions

**File Naming**:

- Files: `kebab-case.ts`
- Components: `kebab-case.tsx`
- Tests: `{name}.test.ts` or `__tests__/{name}.ts`

**Code Organization**:

- API routes in `app/api/` follow REST conventions
- Business logic belongs in `packages/services`, not in API routes
- UI components are shared via `@healthai/ui`, not duplicated
- Database operations use factory functions from `@healthai/database`

**Import Patterns**:

```typescript
// Shared packages (correct)
import { Button } from "@healthai/ui";
import { managementDb, getTenantContext } from "@healthai/database";
import { UserResolverService } from "@healthai/services";

// Avoid direct imports (incorrect)
import { PrismaClient } from "@prisma/client"; // ❌ Use factory functions
import { Button } from "./ui/button"; // ❌ Use @healthai/ui
```

**Database Access**:

- Management DB: `import { managementDb } from '@healthai/database'`
- Tenant DB: `const { db } = await getTenantContext(tenantId)`
- Diagnostic DB: `const { db } = await getDiagnosticTenantContext(tenantId)`

**Component Patterns**:

- Server Components by default
- Mark with `'use client'` only when needed (hooks, interactivity)
- Wrap `useSearchParams` in `<Suspense>` boundary
- Use `@healthai/ui` components for consistency

**Testing**:

- Co-locate tests with source: `{name}.test.ts`
- Or use `__tests__/` directory
- Use Vitest for all testing
- Integration tests in `tests/integration/`

## Documentation

**Architecture Docs**: `documentation/` contains platform standards, architecture guides, and technical debt tracking.

**Templates**: `documentation/templates/` contains mandatory code templates for API routes, services, components, etc. AI agents must follow these templates.

**Specs**: `.kiro/specs/` contains feature specifications following requirements → design → tasks workflow.
