# Monorepo Migration Plan: Zero-Breaking Strategy

**Goal**: Transform the current multi-folder structure into a high-performance TurboRepo Monorepo without disrupting ongoing development or breaking existing features.

**Strategy**: "Incremental Abstraction". We will not rewrite the apps immediately. We will move them into the monorepo structure *as-is* first, then extracting shared logic piece by piece.

## Phase 1: Foundation (Estim. 1 Day)
*No code changes, just structure.*

1.  **Initialize TurboRepo**: Create proper root-level `package.json` and `turbo.json`.
2.  **Directory Setup**: Create `apps/` and `packages/` folders.
3.  **Dependency Alignment**: Identify mismatched versions of React, Next.js, and Prisma across the 3 portals. Align them to the highest common version (e.g., Next 14.x).

## Phase 2: Lift & Shift (Estim. 2 Days)
*Goal: Get the apps running in the new folders.*

1.  **Move Portals**:
    - Move `super-admin-portal` -> `apps/super-admin`
    - Move `tenant-portal` -> `apps/tenant`
    - Move `patient-portal` -> `apps/patient`
2.  **Fix Paths**: Update script references (e.g., `seed.ts` paths) and relative imports.
3.  **Root Workspace**: Configure `npm/pnpm/yarn` workspaces in root `package.json`.
4.  **Verification**: Run `npm run dev` for each app. They should work *exactly* as before, but now living in subfolders.

## Phase 3: Shared Configuration (Estim. 2 Days)
*Goal: Standardize developer experience.*

1.  **Extract Configs**:
    - Create `packages/config` to hold shared `tsconfig.json`, `.eslintrc.js`, and `tailwind.config.ts`.
2.  **Adopt Configs**: Update each app's config files to `extends` the shared config.
    - *Zero-Risk check*: This only affects the build process, not runtime logic.

## Phase 4: Database Unification (Estim. 3 Days)
*Goal: Single Source of Truth for Data.*

1.  **Create `@healthai/database`**:
    - Initialize `packages/database`.
    - Copy the `schema.prisma` from Tenant Portal (it seems most complete) and merge missing fields from Super Admin/Patient schemas.
2.  **Generate Client**: Configure the package to export the generated `PrismaClient`.
3.  **Refactor Apps**:
    - Update apps to import `PrismaClient` from `@healthai/database` instead of their local node_modules.
    - **Crucial**: Ensure the `DatabaseConnectionManager` in Tenant Portal is updated to use this shared client definition.

## Phase 5: UI & Logic Extraction (Ongoing)
*Goal: Reduce duplication.*

1.  **create `@healthai/ui`**: Move the 30+ duplicated shadcn/ui components (`button`, `input`, etc.) here.
2.  **create `@healthai/auth`**: Extract the `middleware.ts` and `auth.ts` logic, as it's nearly identical.
3.  **Incremental Adoption**: One component at a time, replace local UI imports with the shared package.

## Safe Migration Checklist
- [ ] **Lock Dependencies**: Use `pnpm-lock.yaml` to ensure consistent dependency trees.
- [ ] **CI/CD Update**: Update Vercel/GitHub Actions to point to `apps/tenant` instead of root `tenant-portal`.
- [ ] **Database Backup**: Before Phase 4 (Schema merge), ensure full backup of all production DBs.
- [ ] **Feature Freeze (Partial)**: Freeze schema changes during Phase 4 to avoid conflicts.
