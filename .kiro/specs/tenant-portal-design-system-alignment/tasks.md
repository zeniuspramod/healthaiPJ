# Tenant Portal Design System Alignment - Tasks

## IMPORTANT NOTE: Service Layer Architecture

**Two Service Patterns in This Codebase:**

1. **Shared Services** (`packages/services/src/`):
   - Instance-based pattern (constructor with db and tenantId)
   - Used across multiple portals (diagnostic center, tenant portal, etc.)
   - Example: `PatientService` in `packages/services/src/patient-service.ts`
   - Pattern: `new PatientService(db, tenantId)`

2. **Tenant Portal-Specific Services** (`apps/tenant/lib/services/`):
   - Static method pattern with `getTenantContext`
   - Used ONLY in tenant portal
   - **Prefixed with `Tenant` to avoid naming conflicts**
   - Example: `TenantPatientService` in `apps/tenant/lib/services/tenant-patient-service.ts`
   - Pattern: `TenantPatientService.findMany(tenantId, filters)`
   - **This is the pattern we're implementing in Phase 5**

**Why Two Patterns?**

- The shared services in `packages/services` are designed for reusability across portals
- The tenant portal services in `apps/tenant/lib/services` are optimized for the tenant portal's specific needs
- Both are valid and serve different purposes
- **Tenant portal services are prefixed with `Tenant` to avoid naming conflicts**
- **For this spec, we're creating tenant portal-specific services in `apps/tenant/lib/services/`**

---

## Task Status Legend

- `[ ]` - Not started
- `[~]` - Queued
- `[-]` - In progress
- `[x]` - Completed
- `[ ]*` - Optional task

## Task Priority Legend

- **MANDATORY** - Must be completed for spec to be considered complete
- **OPTIONAL** - Nice to have, can be deferred or skipped

## Phase Priority Overview

| Phase | Name                                 | Priority      | Estimated Time |
| ----- | ------------------------------------ | ------------- | -------------- |
| 1     | Foundation (Design System Alignment) | **MANDATORY** | 2-3 days       |
| 2     | Pagination Implementation            | **MANDATORY** | 3-4 days       |
| 3     | Page Layout Standardization          | **MANDATORY** | 3-4 days       |
| 4     | Component Template Compliance        | **MANDATORY** | 4-5 days       |
| 5     | Service Layer Compliance (CRITICAL)  | **MANDATORY** | 5-6 days       |
| 6     | Validation and Types Compliance      | **MANDATORY** | 2-3 days       |
| 7     | Code Cleanup and Error Resolution    | **MANDATORY** | 3-4 days       |
| 8     | Package Usage Standardization        | **MANDATORY** | 2-3 days       |
| 9     | Testing and Validation               | **MANDATORY** | 3-4 days       |
| 10    | Code Review and Deployment           | **MANDATORY** | 2-3 days       |
| 11    | Enforcement & Governance Setup       | **MANDATORY** | 2-3 days       |
| 12    | Testing Infrastructure Setup         | **MANDATORY** | 4-5 days       |
| 13    | Developer Onboarding & Documentation | **OPTIONAL**  | 2-3 days       |
| 14    | Monitoring & Metrics Setup           | **OPTIONAL**  | 2-3 days       |
| 15    | Feature Flags & Rollout Preparation  | **MANDATORY** | 2-3 days       |
| 16    | Final Verification & Deployment      | **MANDATORY** | 5-7 days       |

**Total Mandatory**: ~40-50 days (5-6 weeks with parallel work)
**Total with Optional**: ~44-56 days (6-8 weeks with parallel work)

---

## Phase 1: Foundation (Design System Alignment) - MANDATORY

- [x] 1. Update Global Styles
  - [x] 1.1 Update z-index for radix-popper-content-wrapper in apps/tenant/app/globals.css
  - [x] 1.2 Verify all CSS custom properties match diagnostic center
  - [x] 1.3 Test in light and dark modes

- [x] 2. Update Root Layout
  - [x] 2.1 Create ErrorBoundary component in apps/tenant/components/
  - [x] 2.2 Update apps/tenant/app/layout.tsx to include ErrorBoundary
  - [x] 2.3 Change Toaster position from "top-right" to "bottom-right"
  - [x] 2.4 Add both Toaster components (shadcn and sonner)
  - [x] 2.5 Verify Inter font loading

- [x] 3. Verify Tailwind Configuration
  - [x] 3.1 Compare apps/tenant/tailwind.config.ts with diagnostic center
  - [x] 3.2 Ensure all color variables are identical
  - [x] 3.3 Ensure border radius and spacing match

---

## Phase 2: Pagination Implementation - MANDATORY

- [x] 4. Implement Pagination on Patient Pages
  - [x] 4.1 Update apps/tenant/app/dashboard/patients/page.tsx
    - [x] 4.1.1 Add pagination state (currentPage, pageSize, total)
    - [x] 4.1.2 Import Pagination component from @healthai/ui
    - [x] 4.1.3 Replace custom pagination with shared component
    - [x] 4.1.4 Update API call to support pagination parameters
    - [x] 4.1.5 Test pagination functionality

- [x] 5. Implement Pagination on Staff Pages
  - [x] 5.1 Update apps/tenant/app/dashboard/staff/page.tsx
    - [x] 5.1.1 Add pagination state
    - [x] 5.1.2 Import and implement Pagination component
    - [x] 5.1.3 Update data fetching logic
    - [x] 5.1.4 Test pagination functionality

- [x] 6. Implement Pagination on Appointments Pages
  - [x] 6.1 Update apps/tenant/app/dashboard/appointments/page.tsx
    - [x] 6.1.1 Add pagination state
    - [x] 6.1.2 Import and implement Pagination component
    - [x] 6.1.3 Update data fetching logic
    - [x] 6.1.4 Test pagination functionality

- [x] 7. Implement Pagination on Laboratory Pages
  - [x] 7.1 Update apps/tenant/app/dashboard/laboratory/page.tsx
    - [x] 7.1.1 Add pagination state
    - [x] 7.1.2 Import and implement Pagination component
    - [x] 7.1.3 Update data fetching logic
    - [x] 7.1.4 Test pagination functionality

<!-- - [ ] 8. Implement Pagination on Pharmacy Pages -->

- [ ] 8.1 Update apps/tenant/app/dashboard/pharmacy/page.tsx
  - [ ] 8.1.1 Add pagination state
  - [ ] 8.1.2 Import and implement Pagination component
  - [ ] 8.1.3 Update data fetching logic
  - [ ] 8.1.4 Test pagination functionality

- [x] 9. Implement Pagination on Inpatient Pages
  - [x] 9.1 Update apps/tenant/app/dashboard/inpatient/page.tsx
    - [x] 9.1.1 Add pagination state
    - [x] 9.1.2 Import and implement Pagination component
    - [x] 9.1.3 Update data fetching logic
    - [x] 9.1.4 Test pagination functionality

- [x] 10. Implement Pagination on Outpatient Pages
  - [x] 10.1 Update apps/tenant/app/dashboard/outpatient/page.tsx
    - [x] 10.1.1 Add pagination state
    - [x] 10.1.2 Import and implement Pagination component
    - [x] 10.1.3 Update data fetching logic
    - [x] 10.1.4 Test pagination functionality

<!-- - [ ] 11. Implement Pagination on Billing Pages -->

- [ ] 11.1 Update apps/tenant/app/dashboard/billing/page.tsx
  - [ ] 11.1.1 Add pagination state
  - [ ] 11.1.2 Import and implement Pagination component
  - [ ] 11.1.3 Update data fetching logic
  - [ ] 11.1.4 Test pagination functionality

- [ ] 12. Implement Pagination on Referrals Pages
  - [ ] 12.1 Update apps/tenant/app/dashboard/referrals/page.tsx
    - [ ] 12.1.1 Add pagination state
    - [ ] 12.1.2 Import and implement Pagination component
    - [ ] 12.1.3 Update data fetching logic
    - [ ] 12.1.4 Test pagination functionality

- [ ] 13. Implement Pagination on Communications Pages
  - [ ] 13.1 Update apps/tenant/app/dashboard/communications/page.tsx
    - [ ] 13.1.1 Add pagination state
    - [ ] 13.1.2 Import and implement Pagination component
    - [ ] 13.1.3 Update data fetching logic
    - [ ] 13.1.4 Test pagination functionality

- [ ] 14. Implement Pagination on Records Pages
  - [ ] 14.1 Update apps/tenant/app/dashboard/records/page.tsx
    - [ ] 14.1.1 Add pagination state
    - [ ] 14.1.2 Import and implement Pagination component
    - [ ] 14.1.3 Update data fetching logic
    - [ ] 14.1.4 Test pagination functionality

- [ ] 15. Implement Pagination on Treatment Plans Pages
  - [ ] 15.1 Update apps/tenant/app/dashboard/treatment-plans/page.tsx
    - [ ] 15.1.1 Add pagination state
    - [ ] 15.1.2 Import and implement Pagination component
    - [ ] 15.1.3 Update data fetching logic
    - [ ] 15.1.4 Test pagination functionality

---

## Phase 3: Page Layout Standardization - MANDATORY

- [x] 16. Standardize Patient Page Layout
  - [x] 16.1 Update header structure (title, description, action button)
  - [x] 16.2 Standardize Card layout
  - [x] 16.3 Standardize search input placement and styling
  - [x] 16.4 Standardize table structure
  - [x] 16.5 Apply consistent spacing (space-y-6, p-8)

- [x] 17. Standardize Staff Page Layout
  - [x] 17.1 Update header structure
  - [x] 17.2 Standardize Card layout
  - [x] 17.3 Standardize search and filter placement
  - [x] 17.4 Standardize table structure
  - [x] 17.5 Apply consistent spacing

- [x] 18. Standardize Appointments Page Layout
  - [x] 18.1 Update header structure
  - [x] 18.2 Standardize Card layout
  - [x] 18.3 Standardize search and filter placement
  - [x] 18.4 Standardize table/calendar view structure
  - [x] 18.5 Apply consistent spacing

- [x] 19. Standardize Laboratory Page Layout
  - [x] 19.1 Update header structure
  - [x] 19.2 Standardize Card layout
  - [x] 19.3 Standardize search and filter placement
  - [x] 19.4 Standardize table structure
  - [x] 19.5 Apply consistent spacing

- [ ] 20. Standardize Pharmacy Page Layout
  - [ ] 20.1 Update header structure
  - [ ] 20.2 Standardize Card layout
  - [ ] 20.3 Standardize search and filter placement
  - [ ] 20.4 Standardize table structure
  - [ ] 20.5 Apply consistent spacing

- [x] 21. Standardize Other List Pages
  - [x] 21.1 Inpatient page layout
  - [x] 21.2 Outpatient page layout
  - [x] 21.3 Billing page layout
  - [x] 21.4 Referrals page layout
  - [x] 21.5 Communications page layout
  - [x] 21.6 Records page layout
  - [x] 21.7 Treatment Plans page layout

---

## Phase 4: Component Template Compliance - MANDATORY

- [x] 22. Audit Component Files
  - [x] 22.1 List all component files in apps/tenant/components/
  - [x] 22.2 Identify non-compliant components
  - [x] 22.3 Create prioritized refactoring list

- [x] 23. Refactor Patient Components
  - [x] 23.1 apps/tenant/components/patients/add-patient-dialog.tsx
    - [x] 23.1.1 Apply 8-section structure
    - [x] 23.1.2 Add proper type definitions
    - [x] 23.1.3 Add error handling
    - [x] 23.1.4 Use @healthai/ui components
  - [x] 23.2 apps/tenant/components/patients/edit-patient-dialog.tsx
    - [x] 23.2.1 Apply 8-section structure
    - [x] 23.2.2 Add proper type definitions
    - [x] 23.2.3 Add error handling
    - [x] 23.2.4 Use @healthai/ui components

- [x] 24. Refactor Staff Components
  - [x] 24.1 apps/tenant/components/staff/staff-form.tsx
    - [x] 24.1.1 Apply 8-section structure
    - [x] 24.1.2 Add proper type definitions
    - [x] 24.1.3 Add error handling
    - [x] 24.1.4 Use @healthai/ui components
  - [x] 24.2 apps/tenant/components/staff/staff-list.tsx
    - [x] 24.2.1 Apply 8-section structure
    - [x] 24.2.2 Add proper type definitions
    - [x] 24.2.3 Add error handling
    - [x] 24.2.4 Use @healthai/ui components

- [x] 25. Refactor Appointment Components
  - [x] 25.1 apps/tenant/components/appointments/new-appointment-dialog.tsx
  - [x] 25.2 apps/tenant/components/appointments/edit-appointment-dialog.tsx
  - [x] 25.3 apps/tenant/components/appointments/appointment-calendar.tsx

- [x] 26. Refactor Laboratory Components
  - [x] 26.1 apps/tenant/components/laboratory/order-manager.tsx
  - [x] 26.2 apps/tenant/components/laboratory/result-entry-form.tsx
  - [x] 26.3 apps/tenant/components/laboratory/report-viewer-dialog.tsx

- [x] 27. Refactor Pharmacy Components
  - [x] 27.1 apps/tenant/components/pharmacy/pos-interface.tsx
  - [x] 27.2 apps/tenant/components/pharmacy/dispense-dialog.tsx
  - [x] 27.3 apps/tenant/components/pharmacy/stock-manager.tsx

- [x] 28. Refactor Clinical Components
  - [x] 28.1 apps/tenant/components/clinical/consultation-view.tsx
  - [x] 28.2 apps/tenant/components/clinical/assessment-form.tsx
  - [x] 28.3 apps/tenant/components/clinical/prescription-manager.tsx

---

## Phase 5: Service Layer Compliance and API Route Refactoring - MANDATORY (CRITICAL)

**IMPORTANT: Service Location**

- All services in this phase should be created in `apps/tenant/lib/services/`
- These are tenant portal-specific services using the `getTenantContext` pattern
- Do NOT confuse with shared services in `packages/services/src/`
- See "Service Layer Architecture" note at the top of this file for details

- [x] 29. Audit API Routes for Database Operations (CRITICAL)
  - [x] 29.1 List all API route files in apps/tenant/app/api/
  - [x] 29.2 Search for database operations in API routes
    - [x] 29.2.1 Search for `db.` calls: `grep -r "db\." apps/tenant/app/api/`
    - [x] 29.2.2 Search for `prisma.` calls: `grep -r "prisma\." apps/tenant/app/api/`
    - [x] 29.2.3 Search for `getTenantContext` in API routes
  - [x] 29.3 Document all API routes with database operations
  - [x] 29.4 Create refactoring plan for each route

- [x] 30. Audit Service Files
  - [x] 30.1 List all service files in apps/tenant/lib/services/
  - [x] 30.2 Identify missing services
  - [x] 30.3 Identify non-compliant services
  - [x] 30.4 Create service creation/update plan

- [x] 31. Create/Update Patient Service
  - [x] 31.1 Create apps/tenant/lib/services/patient-service.ts (if not exists)
  - [x] 31.2 Implement CRUD operations using getTenantContext
  - [x] 31.3 Add proper type definitions
  - [x] 31.4 Add business logic methods
  - [x] 31.5 Move database operations from API routes to service
  - [x] 31.6 Update apps/tenant/app/api/patients/route.ts to use service only

- [x] 32. Create/Update Staff Service
  - [x] 32.1 Create apps/tenant/lib/services/staff-service.ts (if not exists)
  - [x] 32.2 Implement CRUD operations
  - [x] 32.3 Add proper type definitions
  - [x] 32.4 Move database operations from API routes to service
  - [-] 32.5 Update apps/tenant/app/api/staff/route.ts to use service only

- [x] 33. Create/Update Appointment Service
  - [x] 33.1 Create apps/tenant/lib/services/tenant-appointment-service.ts (TenantAppointmentService)
  - [x] 33.2 Implement CRUD operations
  - [x] 33.3 Add business logic (scheduling, conflicts)
  - [x] 33.4 Move database operations from API routes to service
  - [x] 33.5 Update apps/tenant/app/api/appointments/route.ts to use service only

- [x] 34. Create/Update Laboratory Service
  - [x] 34.1 Create apps/tenant/lib/services/tenant-laboratory-service.ts (TenantLaboratoryService)
  - [x] 34.2 Implement CRUD operations
  - [x] 34.3 Add business logic (order processing, results)
  - [x] 34.4 Move database operations from API routes to service
  - [x] 34.5 Update apps/tenant/app/api/laboratory/route.ts to use service only

- [x] 35. Create/Update Pharmacy Service
  - [x] 35.1 Create apps/tenant/lib/services/tenant-pharmacy-service.ts (TenantPharmacyService)
  - [x] 35.2 Implement CRUD operations
  - [x] 35.3 Add business logic (inventory, dispensing)
  - [x] 35.4 Move database operations from API routes to service
  - [x] 35.5 Update apps/tenant/app/api/pharmacy/route.ts to use service only

- [x] 36. Refactor Remaining API Routes
  - [x] 36.1 Identify all remaining API routes with database operations
  - [x] 36.2 Create corresponding services
  - [x] 36.3 Move database operations to services
  - [x] 36.4 Update API routes to use services only
  - [x] 36.5 Verify no database operations remain in API routes

- [x] 37. Verify Service Layer Compliance
  - [x] 37.1 Search for database operations in API routes: `grep -r "db\." apps/tenant/app/api/`
  - [x] 37.2 Verify all services use getTenantContext
  - [x] 37.3 Verify all services filter by tenantId
  - [x] 37.4 Verify all API routes only call services
  - [x] 37.5 Document service layer architecture

---

## Phase 6: Validation and Types Compliance - MANDATORY

- [x] 36. Create Validation Schemas
  - [x] 36.1 Create apps/tenant/lib/validations/patient-validation.ts
  - [x] 36.2 Create apps/tenant/lib/validations/staff-validation.ts
  - [x] 36.3 Create apps/tenant/lib/validations/appointment-validation.ts
  - [x] 36.4 Create apps/tenant/lib/validations/laboratory-validation.ts
  - [x] 36.5 Create apps/tenant/lib/validations/pharmacy-validation.ts

- [x] 37. Create Type Definitions
  - [x] 37.1 Create apps/tenant/lib/types/patient-types.ts
  - [x] 37.2 Create apps/tenant/lib/types/staff-types.ts
  - [x] 37.3 Create apps/tenant/lib/types/appointment-types.ts
  - [x] 37.4 Create apps/tenant/lib/types/laboratory-types.ts
  - [x] 37.5 Create apps/tenant/lib/types/pharmacy-types.ts

- [x] 38. Update API Routes with Validation
  - [x] 38.1 Add validation to patient API routes
  - [x] 38.2 Add validation to staff API routes
  - [x] 38.3 Add validation to appointment API routes
  - [x] 38.4 Add validation to laboratory API routes
  - [x] 38.5 Add validation to pharmacy API routes

---

## Phase 7: Code Cleanup and Error Resolution - MANDATORY

- [x] 39. Fix TypeScript Compilation Errors
  - [x] 39.1 Run `tsc --noEmit` to identify all type errors
  - [x] 39.2 Fix implicit any types
    - [x] 39.2.1 Add proper type definitions for function parameters
    - [x] 39.2.2 Add proper type definitions for variables
    - [x] 39.2.3 Add proper return types for functions
  - [x] 39.3 Fix missing type imports
    - [x] 39.3.1 Import types from @/lib/types/
    - [x] 39.3.2 Import types from Prisma schema
  - [x] 39.4 Fix null/undefined handling
    - [x] 39.4.1 Add optional chaining (?.)
    - [x] 39.4.2 Add nullish coalescing (??)
    - [x] 39.4.3 Add proper null checks
  - [x] 39.5 Fix type assertions
    - [x] 39.5.1 Replace 'as any' with proper types
    - [x] 39.5.2 Add proper type guards
  - [x] 39.6 Verify TypeScript strict mode compliance
  - [x] 39.7 Run `tsc --noEmit` again to verify all errors fixed

- [x] 40. Fix ESLint Errors and Warnings
  - [x] 40.1 Run `npm run lint` to identify all issues
  - [x] 40.2 Fix ESLint errors (blocking issues)
    - [x] 40.2.1 Fix unused variables
    - [x] 40.2.2 Fix React Hooks rules violations
    - [x] 40.2.3 Fix import/export errors
  - [x] 40.3 Fix ESLint warnings (code quality)
    - [x] 40.3.1 Fix missing dependencies in useEffect
    - [x] 40.3.2 Fix prefer-const warnings
    - [x] 40.3.3 Fix no-console warnings
  - [x] 40.4 Remove eslint-disable comments
    - [x] 40.4.1 Fix underlying issues
    - [x] 40.4.2 Remove disable comments
  - [x] 40.5 Run `npm run lint` again to verify all issues fixed

- [x] 41. Remove Unused Imports
  - [x] 41.1 Run ESLint to identify unused imports
  - [x] 41.2 Remove unused imports from all files
  - [x] 41.3 Verify no build errors

- [ ] 42. Remove Console.log Statements
  - [ ] 42.1 Search for console.log in all files
    - [ ] 42.1.1 `grep -r "console.log" apps/tenant/`
  - [ ] 42.2 Replace with proper logging or remove
  - [ ] 42.3 Verify no console.log remains

- [x] 43. Remove Any Types
  - [x] 43.1 Search for ': any' in all files
    - [x] 43.1.1 `grep -r ": any" apps/tenant/`
  - [x] 43.2 Replace with proper types
  - [x] 43.3 Verify TypeScript compilation

- [x] 44. Remove Unused Components
  - [x] 44.1 Identify unused component files
  - [x] 44.2 Remove or comment with TODO
  - [x] 44.3 Verify no import errors

- [ ] 45. Remove Commented Code
  - [ ] 45.1 Search for commented code blocks
  - [ ] 45.2 Remove or document as TODO
  - [ ] 45.3 Clean up file structure

- [ ] 46. Add JSDoc Comments
  - [ ] 46.1 Add JSDoc for complex functions
  - [ ] 46.2 Add JSDoc for service methods
  - [ ] 46.3 Add JSDoc for utility functions
  - [ ] 46.4 Document parameters and return types

- [x] 47. Identify and Remove Duplicate Code (DRY Principle)
  - [x] 47.1 Audit for duplicate utility functions
    - [x] 47.1.1 Search for duplicate date formatting functions
    - [x] 47.1.2 Search for duplicate string formatting functions
    - [x] 47.1.3 Search for duplicate validation helpers
    - [x] 47.1.4 Search for duplicate API formatters
  - [x] 47.2 Consolidate duplicate utilities
    - [x] 47.2.1 Create apps/tenant/lib/utils/date-utils.ts
    - [x] 47.2.2 Create apps/tenant/lib/utils/format-utils.ts
    - [x] 47.2.3 Create apps/tenant/lib/utils/api-utils.ts (if not exists)
    - [x] 47.2.4 Move all duplicate functions to shared utilities
  - [x] 47.3 Audit for duplicate components
    - [x] 47.3.1 Identify similar UI components across folders
    - [x] 47.3.2 Extract into shared components
    - [x] 47.3.3 Update all imports to use shared components
  - [x] 47.4 Audit for duplicate validation schemas
    - [x] 47.4.1 Identify duplicate Zod schemas
    - [x] 47.4.2 Create apps/tenant/lib/validations/common.ts
    - [x] 47.4.3 Move shared validators to common.ts
    - [x] 47.4.4 Update all imports to use shared validators
  - [x] 47.5 Audit for duplicate type definitions
    - [x] 47.5.1 Identify duplicate interfaces/types
    - [x] 47.5.2 Create apps/tenant/lib/types/common-types.ts
    - [x] 47.5.3 Consolidate duplicate types
    - [x] 47.5.4 Update all imports to use shared types
  - [x] 47.6 Verify no duplication remains
    - [x] 47.6.1 Manual code review for similar patterns
    - [x] 47.6.2 Verify single source of truth for each function
    - [x] 47.6.3 Document shared utilities location

---

## Phase 8: Package Usage Standardization - MANDATORY

- [ ] 48. Audit UI Component Imports
  - [x] 47.1 Search for custom UI component imports
  - [x] 47.2 Replace with @healthai/ui imports
  - [x] 47.3 Verify all components work correctly

- [x] 48. Audit Icon Imports
  - [x] 48.1 Search for custom icon imports
  - [x] 48.2 Replace with lucide-react imports
  - [x] 48.3 Verify all icons display correctly

- [x] 49. Audit Integration Imports
  - [x] 49.1 Search for direct third-party imports
  - [x] 49.2 Replace with @healthai/integrations imports
  - [x] 49.3 Verify integrations work correctly

- [x] 50. Audit Database Operations
  - [x] 50.1 Search for direct db imports
  - [x] 50.2 Replace with getTenantContext
  - [x] 50.3 Verify tenant isolation

---

## Phase 9: Testing and Validation - MANDATORY

- [ ] 51. Pre-Testing Validation
  - [ ] 51.1 Run TypeScript compiler: `tsc --noEmit`
  - [ ] 51.2 Run ESLint: `npm run lint`
  - [ ] 51.3 Run tests: `npm run test`
  - [ ] 51.4 Verify no console.log: `grep -r "console.log" apps/tenant/`
  - [ ] 51.5 Verify no any types: `grep -r ": any" apps/tenant/`
  - [ ] 51.6 Verify no eslint-disable: `grep -r "eslint-disable" apps/tenant/`

- [ ] 52. Visual Testing
  - [ ] 52.1 Side-by-side comparison with diagnostic center
  - [ ] 52.2 Test in light mode
  - [ ] 52.3 Test in dark mode
  - [ ] 52.4 Test responsive design
  - [ ] 52.5 Verify colors match exactly
  - [ ] 52.6 Verify typography matches
  - [ ] 52.7 Verify spacing matches

- [ ] 53. Functional Testing
  - [ ] 53.1 Test pagination on all list pages
  - [ ] 53.2 Test search functionality
  - [ ] 53.3 Test filter functionality
  - [ ] 53.4 Test loading states
  - [ ] 53.5 Test error states
  - [ ] 53.6 Test form submissions
  - [ ] 53.7 Test data fetching

- [ ] 54. Code Quality Testing
  - [ ] 54.1 Verify TypeScript compilation passes
  - [ ] 54.2 Verify ESLint passes with no errors
  - [ ] 54.3 Verify all imports use shared packages
  - [ ] 54.4 Verify all database operations use getTenantContext
  - [ ] 54.5 Verify no console.log statements
  - [ ] 54.6 Verify no any types
  - [ ] 54.7 Verify no eslint-disable comments

- [ ] 55. Integration Testing
  - [ ] 55.1 Test API endpoints with pagination
  - [ ] 55.2 Test database operations with tenant isolation
  - [ ] 55.3 Test error handling
  - [ ] 55.4 Test loading states
  - [ ] 55.5 Test form validation

---

## Phase 10: Code Review and Deployment - MANDATORY

- [ ] 56. Code Review Preparation
  - [ ] 56.1 Run full test suite
  - [ ] 56.2 Generate test coverage report
  - [ ] 56.3 Document all changes
  - [ ] 56.4 Create code review checklist

- [ ] 57. Code Review
  - [ ] 57.1 Review template compliance
  - [ ] 57.2 Review visual consistency
  - [ ] 57.3 Review code quality
  - [ ] 57.4 Review TypeScript compliance
  - [ ] 57.5 Review ESLint compliance
  - [ ] 57.6 Review test coverage
  - [ ] 57.7 Address review comments

- [ ] 58. Update Documentation
  - [ ] 58.1 Update README with new patterns
  - [ ] 58.2 Document template usage
  - [ ] 58.3 Document shared component usage
  - [ ] 58.4 Document pagination implementation
  - [ ] 58.5 Create migration guide

- [ ] 59. Deployment Preparation
  - [ ] 59.1 Create deployment checklist
  - [ ] 59.2 Prepare rollback plan
  - [ ] 59.3 Update environment variables if needed
  - [ ] 59.4 Create deployment script

- [ ] 60. Staging Deployment
  - [ ] 60.1 Deploy to staging environment
  - [ ] 60.2 Perform full testing on staging
  - [ ] 60.3 Get stakeholder approval
  - [ ] 60.4 Document any issues

- [ ] 61. Production Deployment
  - [ ] 61.1 Deploy to production
  - [ ] 61.2 Monitor for errors
  - [ ] 61.3 Verify functionality
  - [ ] 61.4 Communicate to users

---

## Phase 11: Enforcement & Governance Setup - MANDATORY

- [ ] 62. Setup Pre-Commit Hooks
  - [ ] 62.1 Install Husky if not already installed
    - [ ] 62.1.1 Run `npm install --save-dev husky`
    - [ ] 62.1.2 Run `npx husky install`
    - [ ] 62.1.3 Add prepare script to package.json
  - [ ] 62.2 Create pre-commit hook
    - [ ] 62.2.1 Create .husky/pre-commit file
    - [ ] 62.2.2 Add lint-staged execution
    - [ ] 62.2.3 Add TypeScript check
    - [ ] 62.2.4 Test hook works correctly
  - [ ] 62.3 Configure lint-staged
    - [ ] 62.3.1 Create/update .lintstagedrc.json
    - [ ] 62.3.2 Add ESLint rules for .ts/.tsx files
    - [ ] 62.3.3 Add Prettier rules
    - [ ] 62.3.4 Add TypeScript check
    - [ ] 62.3.5 Test configuration

- [ ] 63. Create Template Compliance Verification Script
  - [ ] 63.1 Create scripts/verify-template-compliance.sh
  - [ ] 63.2 Add check for database operations in API routes
    - [ ] 63.2.1 Search for `db.` in apps/tenant/app/api/
    - [ ] 63.2.2 Search for `prisma.` in apps/tenant/app/api/
    - [ ] 63.2.3 Search for `getTenantContext` in apps/tenant/app/api/
  - [ ] 63.3 Add check for direct UI imports
    - [ ] 63.3.1 Search for `from './components/ui/`
    - [ ] 63.3.2 Search for `from '../ui/`
  - [ ] 63.4 Add check for console.log statements
  - [ ] 63.5 Add check for any types
  - [ ] 63.6 Add check for services using getTenantContext
  - [ ] 63.7 Add npm script: `npm run template:check`
  - [ ] 63.8 Test script execution

- [ ] 64. Setup CI/CD Pipeline Checks
  - [ ] 64.1 Create .github/workflows/tenant-portal-checks.yml
  - [ ] 64.2 Add TypeScript check job
  - [ ] 64.3 Add ESLint check job
  - [ ] 64.4 Add template compliance check job
  - [ ] 64.5 Add test execution job
  - [ ] 64.6 Add test coverage check job
  - [ ] 64.7 Configure to run on PR to main
  - [ ] 64.8 Test workflow execution

- [ ] 65. Create Exception Documentation
  - [ ] 65.1 Create documentation/exceptions.md
  - [ ] 65.2 Add exception template
  - [ ] 65.3 Document exception approval process
  - [ ] 65.4 Add to required reading list

- [ ] 66. Setup Code Review Checklist
  - [ ] 66.1 Create .github/PULL_REQUEST_TEMPLATE.md
  - [ ] 66.2 Add template compliance checklist
  - [ ] 66.3 Add code quality checklist
  - [ ] 66.4 Add testing checklist
  - [ ] 66.5 Add visual verification checklist
  - [ ] 66.6 Add reviewer sign-off section

- [ ] 67. Configure PR Size Enforcement
  - [ ] 67.1 Create .github/workflows/pr-size-check.yml
  - [ ] 67.2 Add file count check (max 10 files)
  - [ ] 67.3 Add line count check (max 500 lines)
  - [ ] 67.4 Add exception handling for generated code
  - [ ] 67.5 Test workflow execution

---

## Phase 12: Testing Infrastructure Setup - MANDATORY

- [ ] 68. Setup Unit Testing Infrastructure
  - [ ] 68.1 Verify Vitest configuration
    - [ ] 68.1.1 Check vitest.config.ts exists
    - [ ] 68.1.2 Configure coverage thresholds (80%)
    - [ ] 68.1.3 Configure test file patterns
    - [ ] 68.1.4 Configure coverage reporters
  - [ ] 68.2 Create test utilities
    - [ ] 68.2.1 Create apps/tenant/**tests**/utils/test-helpers.ts
    - [ ] 68.2.2 Add mock getTenantContext helper
    - [ ] 68.2.3 Add mock database helper
    - [ ] 68.2.4 Add test data factories

- [ ] 69. Write Service Layer Tests
  - [ ] 69.1 Create PatientService tests
    - [ ] 69.1.1 Create apps/tenant/lib/services/**tests**/patient-service.test.ts
    - [ ] 69.1.2 Test create method with tenantId
    - [ ] 69.1.3 Test findMany filters by tenantId
    - [ ] 69.1.4 Test findById filters by tenantId
    - [ ] 69.1.5 Test update filters by tenantId
    - [ ] 69.1.6 Test delete filters by tenantId
    - [ ] 69.1.7 Test search functionality
  - [ ] 69.2 Create StaffService tests
    - [ ] 69.2.1 Create staff-service.test.ts
    - [ ] 69.2.2 Test all CRUD operations
    - [ ] 69.2.3 Test tenant isolation
  - [ ] 69.3 Create AppointmentService tests
    - [ ] 69.3.1 Create appointment-service.test.ts
    - [ ] 69.3.2 Test all CRUD operations
    - [ ] 69.3.3 Test business logic (scheduling, conflicts)
  - [ ] 69.4 Create tests for remaining services
    - [ ] 69.4.1 LaboratoryService tests
    - [ ] 69.4.2 PharmacyService tests
    - [ ] 69.4.3 Other service tests

- [ ] 70. Write Validation Tests
  - [ ] 70.1 Create patient validation tests
    - [ ] 70.1.1 Create apps/tenant/lib/validations/**tests**/patient-validation.test.ts
    - [ ] 70.1.2 Test PhoneSchema validation
    - [ ] 70.1.3 Test EmailSchema validation
    - [ ] 70.1.4 Test CreatePatientSchema
    - [ ] 70.1.5 Test UpdatePatientSchema
    - [ ] 70.1.6 Test PatientFiltersSchema
  - [ ] 70.2 Create staff validation tests
  - [ ] 70.3 Create appointment validation tests
  - [ ] 70.4 Create validation tests for other features

- [ ] 71. Write Component Tests
  - [ ] 71.1 Setup React Testing Library
    - [ ] 71.1.1 Verify @testing-library/react installed
    - [ ] 71.1.2 Verify @testing-library/user-event installed
    - [ ] 71.1.3 Create test setup file
  - [ ] 71.2 Write pagination behavior tests
    - [ ] 71.2.1 Test page change updates state
    - [ ] 71.2.2 Test page size change resets to page 1
    - [ ] 71.2.3 Test navigation buttons disabled correctly
    - [ ] 71.2.4 Test display shows correct range
  - [ ] 71.3 Write search/filter tests
    - [ ] 71.3.1 Test search resets to page 1
    - [ ] 71.3.2 Test debounced search
    - [ ] 71.3.3 Test filter changes trigger refetch

- [ ] 72. Write API Route Tests
  - [ ] 72.1 Create patient API route tests
    - [ ] 72.1.1 Create apps/tenant/app/api/patients/**tests**/route.test.ts
    - [ ] 72.1.2 Test GET calls PatientService.findMany
    - [ ] 72.1.3 Test POST calls PatientService.create
    - [ ] 72.1.4 Test PUT calls PatientService.update
    - [ ] 72.1.5 Test DELETE calls PatientService.delete
    - [ ] 72.1.6 Verify no direct database access
  - [ ] 72.2 Create staff API route tests
  - [ ] 72.3 Create appointment API route tests
  - [ ] 72.4 Create API route tests for other features

- [ ] 73. Setup Visual Regression Testing
  - [ ] 73.1 Choose and install tool (Percy or Chromatic)
    - [ ] 73.1.1 Install Percy or Chromatic
    - [ ] 73.1.2 Configure API keys
    - [ ] 73.1.3 Create configuration file
  - [ ] 73.2 Create visual test suite
    - [ ] 73.2.1 Create apps/tenant/**tests**/visual/
    - [ ] 73.2.2 Add patient list visual test
    - [ ] 73.2.3 Add pagination visual test
    - [ ] 73.2.4 Add header visual test
    - [ ] 73.2.5 Add other page visual tests
  - [ ] 73.3 Setup baseline screenshots
    - [ ] 73.3.1 Run tests to capture baselines
    - [ ] 73.3.2 Review and approve baselines
  - [ ] 73.4 Add to CI/CD pipeline
    - [ ] 73.4.1 Add visual test job to workflow
    - [ ] 73.4.2 Configure to block on regressions

- [ ] 74. Setup Integration Tests
  - [ ] 74.1 Create integration test suite
    - [ ] 74.1.1 Create apps/tenant/**tests**/integration/
    - [ ] 74.1.2 Setup test database
    - [ ] 74.1.3 Create test data seeding
  - [ ] 74.2 Write end-to-end flow tests
    - [ ] 74.2.1 Test create patient → list → pagination
    - [ ] 74.2.2 Test search → filter → pagination
    - [ ] 74.2.3 Test appointment scheduling flow
  - [ ] 74.3 Add to CI/CD pipeline

---

## Phase 13: Developer Onboarding & Documentation - OPTIONAL

- [ ] 75. Create Developer Onboarding Guide
  - [ ] 75.1 Create documentation/tenant-portal/ONBOARDING.md
  - [ ] 75.2 Add required reading list
    - [ ] 75.2.1 Link to template documentation
    - [ ] 75.2.2 Link to this spec
    - [ ] 75.2.3 Link to code review checklist
  - [ ] 75.3 Add reference implementation list
    - [ ] 75.3.1 Document gold standard files
    - [ ] 75.3.2 Add code examples
  - [ ] 75.4 Add setup instructions
    - [ ] 75.4.1 Pre-commit hooks setup
    - [ ] 75.4.2 Running tests
    - [ ] 75.4.3 Running verification scripts

- [ ] 76. Document Ownership Model
  - [ ] 76.1 Create documentation/tenant-portal/OWNERSHIP.md
  - [ ] 76.2 Document design system owner responsibilities
  - [ ] 76.3 Document template owner responsibilities
  - [ ] 76.4 Document service layer owner responsibilities
  - [ ] 76.5 Document shared UI owner responsibilities
  - [ ] 76.6 Document approval process

- [ ] 77. Create Quick Reference Guide
  - [ ] 77.1 Create documentation/tenant-portal/QUICK_REFERENCE.md
  - [ ] 77.2 Add common patterns
    - [ ] 77.2.1 How to create a new page
    - [ ] 77.2.2 How to create a new service
    - [ ] 77.2.3 How to add pagination
    - [ ] 77.2.4 How to add validation
  - [ ] 77.3 Add troubleshooting section
  - [ ] 77.4 Add FAQ section

- [ ] 78. Update Existing Documentation
  - [ ] 78.1 Update main README.md
    - [ ] 78.1.1 Add link to tenant portal docs
    - [ ] 78.1.2 Add design system alignment info
  - [ ] 78.2 Update template documentation
    - [ ] 78.2.1 Add tenant portal examples
    - [ ] 78.2.2 Update enforcement section
  - [ ] 78.3 Create migration guide
    - [ ] 78.3.1 Document breaking changes
    - [ ] 78.3.2 Document upgrade path

---

## Phase 14: Monitoring & Metrics Setup - OPTIONAL

- [ ] 79. Setup Metrics Collection
  - [ ] 79.1 Create metrics collection script
    - [ ] 79.1.1 Create scripts/collect-metrics.sh
    - [ ] 79.1.2 Collect template compliance metrics
    - [ ] 79.1.3 Collect test coverage metrics
    - [ ] 79.1.4 Collect code quality metrics
  - [ ] 79.2 Add npm script: `npm run metrics:collect`
  - [ ] 79.3 Schedule daily metrics collection

- [ ] 80. Create Metrics Dashboard
  - [ ] 80.1 Choose dashboard tool (Grafana or similar)
  - [ ] 80.2 Create dashboard configuration
  - [ ] 80.3 Add template compliance panel
  - [ ] 80.4 Add test coverage panel
  - [ ] 80.5 Add error rate panel
  - [ ] 80.6 Add performance metrics panel

- [ ] 81. Setup Automated Reporting
  - [ ] 81.1 Create weekly report script
  - [ ] 81.2 Generate metrics summary
  - [ ] 81.3 Send to team via email/Slack
  - [ ] 81.4 Schedule weekly execution

---

## Phase 15: Feature Flags & Rollout Preparation - MANDATORY

- [ ] 82. Implement Feature Flags
  - [ ] 82.1 Add environment variables
    - [ ] 82.1.1 Add NEXT_PUBLIC_NEW_PAGINATION to .env.example
    - [ ] 82.1.2 Add NEXT_PUBLIC_NEW_LAYOUT to .env.example
    - [ ] 82.1.3 Document flag usage
  - [ ] 82.2 Wrap new pagination with flag
    - [ ] 82.2.1 Update all pages with pagination
    - [ ] 82.2.2 Keep old pagination as fallback
    - [ ] 82.2.3 Test both code paths
  - [ ] 82.3 Wrap new layout with flag
    - [ ] 82.3.1 Update all pages with new layout
    - [ ] 82.3.2 Keep old layout as fallback
    - [ ] 82.3.3 Test both code paths

- [ ] 83. Create Rollback Plan
  - [ ] 83.1 Document current state
    - [ ] 83.1.1 Take screenshots of all pages
    - [ ] 83.1.2 Document current metrics
    - [ ] 83.1.3 Document current behavior
  - [ ] 83.2 Create rollback script
    - [ ] 83.2.1 Script to disable all flags
    - [ ] 83.2.2 Script to revert deployment
    - [ ] 83.2.3 Test rollback procedure
  - [ ] 83.3 Define rollback triggers
    - [ ] 83.3.1 Error rate threshold
    - [ ] 83.3.2 Performance threshold
    - [ ] 83.3.3 User complaint threshold

- [ ] 84. Setup Monitoring for Rollout
  - [ ] 84.1 Create deployment monitoring script
    - [ ] 84.1.1 Monitor error rate
    - [ ] 84.1.2 Monitor response time
    - [ ] 84.1.3 Monitor user complaints
    - [ ] 84.1.4 Auto-trigger rollback if needed
  - [ ] 84.2 Setup alerts
    - [ ] 84.2.1 Email alerts for errors
    - [ ] 84.2.2 Slack alerts for issues
    - [ ] 84.2.3 Dashboard alerts

---

## Phase 16: Final Verification & Deployment - MANDATORY

- [ ] 85. Run Complete Verification Suite
  - [ ] 85.1 Run template compliance check
    - [ ] 85.1.1 Execute `npm run template:check`
    - [ ] 85.1.2 Verify all checks pass
  - [ ] 85.2 Run TypeScript compilation
    - [ ] 85.2.1 Execute `npm run type-check`
    - [ ] 85.2.2 Verify 0 errors
  - [ ] 85.3 Run ESLint
    - [ ] 85.3.1 Execute `npm run lint`
    - [ ] 85.3.2 Verify 0 errors and warnings
  - [ ] 85.4 Run full test suite
    - [ ] 85.4.1 Execute `npm run test`
    - [ ] 85.4.2 Verify all tests pass
  - [ ] 85.5 Run test coverage
    - [ ] 85.5.1 Execute `npm run test:coverage`
    - [ ] 85.5.2 Verify ≥ 80% coverage
  - [ ] 85.6 Run visual regression tests
    - [ ] 85.6.1 Execute visual test suite
    - [ ] 85.6.2 Review and approve any changes

- [ ] 86. Perform Manual Verification
  - [ ] 86.1 Visual comparison with diagnostic center
    - [ ] 86.1.1 Compare patient list pages
    - [ ] 86.1.2 Compare staff list pages
    - [ ] 86.1.3 Compare all other list pages
    - [ ] 86.1.4 Verify colors match exactly
    - [ ] 86.1.5 Verify typography matches
    - [ ] 86.1.6 Verify spacing matches
  - [ ] 86.2 Functional testing
    - [ ] 86.2.1 Test pagination on all pages
    - [ ] 86.2.2 Test search functionality
    - [ ] 86.2.3 Test filter functionality
    - [ ] 86.2.4 Test loading states
    - [ ] 86.2.5 Test error states
  - [ ] 86.3 Responsive testing
    - [ ] 86.3.1 Test on mobile (375px)
    - [ ] 86.3.2 Test on tablet (768px)
    - [ ] 86.3.3 Test on desktop (1280px)

- [ ] 87. Staging Deployment
  - [ ] 87.1 Deploy to staging with flags OFF
  - [ ] 87.2 Verify deployment successful
  - [ ] 87.3 Enable flags on staging
  - [ ] 87.4 Perform full testing on staging
  - [ ] 87.5 Get stakeholder approval
  - [ ] 87.6 Document any issues found

- [ ] 88. Production Deployment (Week 1: Internal)
  - [ ] 88.1 Deploy to production with flags OFF
  - [ ] 88.2 Verify deployment successful
  - [ ] 88.3 Enable flags for development environment only
  - [ ] 88.4 Test internally with team
  - [ ] 88.5 Monitor for 24 hours
  - [ ] 88.6 Document any issues

- [ ] 89. Production Rollout (Week 2: Beta)
  - [ ] 89.1 Enable flags for staging environment
  - [ ] 89.2 Invite beta users to test
  - [ ] 89.3 Gather feedback
  - [ ] 89.4 Monitor metrics
  - [ ] 89.5 Address any issues
  - [ ] 89.6 Get approval to proceed

- [ ] 90. Production Rollout (Week 3: Partial)
  - [ ] 90.1 Enable flags for 25% of production users
  - [ ] 90.2 Monitor error rate
  - [ ] 90.3 Monitor performance
  - [ ] 90.4 Monitor user feedback
  - [ ] 90.5 Adjust if needed
  - [ ] 90.6 Get approval to proceed

- [ ] 91. Production Rollout (Week 4: Full)
  - [ ] 91.1 Enable flags for 100% of users
  - [ ] 91.2 Monitor for 48 hours
  - [ ] 91.3 Verify all metrics stable
  - [ ] 91.4 Remove old code (pagination, layout)
  - [ ] 91.5 Remove feature flags
  - [ ] 91.6 Deploy cleanup

- [ ] 92. Post-Deployment
  - [ ] 92.1 Update documentation with final state
  - [ ] 92.2 Create completion report
  - [ ] 92.3 Document lessons learned
  - [ ] 92.4 Archive old code
  - [ ] 92.5 Celebrate success! 🎉

---

## Summary

**Total Tasks**: 92 main tasks with 400+ sub-tasks
**Mandatory Tasks**: 82 main tasks (Phases 1-12, 15-16)
**Optional Tasks**: 10 main tasks (Phases 13-14)
**Estimated Effort**:

- Mandatory: 5-6 weeks
- With Optional: 6-8 weeks
  **Priority**: High - Improves maintainability, user experience, and code quality
  **Risk Level**: Medium - Requires careful testing and gradual rollout with monitoring

**Phase Breakdown**:

- **MANDATORY Phases** (12 phases):
  - Phase 1-12: Foundation through Testing Infrastructure (Core implementation and quality)
  - Phase 15-16: Feature Flags and Deployment (Safe rollout)
- **OPTIONAL Phases** (2 phases):
  - Phase 13: Developer Onboarding & Documentation (Can be done later)
  - Phase 14: Monitoring & Metrics Setup (Nice to have, not blocking)

**Key Milestones**:

1. **Phase 1-3 Complete** (Week 1-2): Visual consistency achieved ✅ MANDATORY
2. **Phase 4-6 Complete** (Week 2-3): Code consistency achieved ✅ MANDATORY
3. **Phase 7-8 Complete** (Week 3-4): Code quality improved ✅ MANDATORY
4. **Phase 9-10 Complete** (Week 4): Testing and code review passed ✅ MANDATORY
5. **Phase 11-12 Complete** (Week 5): Enforcement and testing infrastructure setup ✅ MANDATORY
6. **Phase 13-14 Complete** (Week 5-6): Documentation and monitoring setup ⭕ OPTIONAL
7. **Phase 15 Complete** (Week 6): Feature flags and rollout preparation ✅ MANDATORY
8. **Phase 16 Complete** (Week 7-8): Gradual production rollout ✅ MANDATORY

**Success Criteria** (All MANDATORY):

- ✅ All list pages use shared Pagination component
- ✅ All pages follow standard layout pattern
- ✅ All components follow template structure
- ✅ All services use getTenantContext
- ✅ No unused code or console.log statements
- ✅ No any types or eslint-disable comments
- ✅ Visual consistency with diagnostic center portal
- ✅ Pre-commit hooks enforcing quality
- ✅ CI/CD pipeline blocking bad code
- ✅ Template compliance verification automated
- ✅ Test coverage ≥ 80%
- ✅ Visual regression tests passing
- ✅ Gradual rollout completed successfully

**Optional Enhancements**:

- ⭕ Comprehensive developer onboarding documentation
- ⭕ Monitoring dashboard with metrics
- ⭕ Automated weekly reporting

**Enforcement Mechanisms** (MANDATORY):

- Pre-commit hooks (Husky + lint-staged)
- CI/CD pipeline checks (GitHub Actions)
- Template compliance verification script
- PR size enforcement
- Code review checklist
- Exception documentation process

**Testing Coverage** (MANDATORY):

- Unit tests for all services (≥ 80% coverage)
- Unit tests for all validations
- Component tests for pagination and search
- API route tests verifying no direct database access
- Visual regression tests for all pages
- Integration tests for end-to-end flows

**Rollout Strategy** (MANDATORY):

- Week 1: Internal testing (flags OFF → ON for dev)
- Week 2: Beta testing (flags ON for staging + beta users)
- Week 3: Partial rollout (25% of production users)
- Week 4: Full rollout (100% of users)
- Automated monitoring and rollback triggers

**Minimum Viable Completion** (Skip Optional Phases):
If time is constrained, you can skip Phases 13-14 (Documentation and Monitoring) and still achieve:

- Full visual and code consistency
- Complete enforcement infrastructure
- Comprehensive testing
- Safe production rollout
- All core success criteria met

The optional phases can be completed post-launch without impacting the core alignment goals.
