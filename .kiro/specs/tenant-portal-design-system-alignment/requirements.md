# Tenant Portal Design System Alignment - Requirements

## 1. Overview

### 1.1 Purpose

Align the tenant portal's design system with the diagnostic center portal to ensure visual consistency, shared components, a unified user experience, and standardized code patterns across both applications.

### 1.2 Background

Currently, the diagnostic center portal and tenant portal have similar but not identical design systems and code structures. The diagnostic center has a more refined implementation with:

- Consistent pagination controls using a shared component
- Standardized page layouts and navigation patterns
- Unified color scheme and typography
- Consistent icon usage from lucide-react
- Standardized code templates for components, services, and database operations

The tenant portal needs to adopt these same patterns to maintain brand consistency, improve user experience, and ensure code maintainability. Additionally, the tenant portal lacks code consistency - different files follow different patterns, making maintenance difficult.

### 1.3 Goals

- Create visual consistency between diagnostic center and tenant portals
- Implement shared pagination component across all tenant portal pages
- Standardize page layouts, navigation, and component patterns
- Ensure consistent typography, colors, and spacing
- Use the same icon library and icon patterns
- **Enforce code consistency using standardized templates**
- **Remove unused code and improve code quality**
- **Follow established patterns from documentation/templates/**
- **Ensure all code uses shared packages (@healthai/ui, @healthai/integrations)**

## 2. User Stories

### 2.1 As a User

**Story**: As a user switching between diagnostic center and tenant portals, I want both applications to have the same look and feel so that I can navigate intuitively without relearning the interface.

**Acceptance Criteria**:

- Both portals use identical color schemes (CSS variables)
- Both portals use the same font family (Inter) and font sizes
- Both portals have the same border radius and spacing patterns
- Navigation patterns are consistent across both portals

### 2.2 As a Developer

**Story**: As a developer, I want to use the same shared pagination component in the tenant portal that is used in the diagnostic center so that pagination behavior is consistent and maintainable.

**Acceptance Criteria**:

- Tenant portal uses the `@healthai/ui` Pagination component
- Pagination displays: "Showing X to Y of Z items"
- Pagination includes page size selector (10, 25, 50, 100 options)
- Pagination has first, previous, next, last navigation buttons
- Pagination handles loading and error states

### 2.3 As a Product Manager

**Story**: As a product manager, I want all list pages in the tenant portal to follow the same layout pattern as the diagnostic center so that users have a predictable experience.

**Acceptance Criteria**:

- All list pages have consistent header structure (title, description, action button)
- All list pages use Card components for content containers
- All list pages have search functionality in the same position
- All list pages use the same table styling and structure
- All list pages implement pagination in the same way

### 2.4 As a Developer Maintaining Code

**Story**: As a developer maintaining the codebase, I want all tenant portal code to follow standardized templates so that I can quickly understand and modify any file without learning different patterns.

**Acceptance Criteria**:

- All components follow the same 8-section structure from component-template.tsx
- All database operations follow the same pattern from database-template.ts
- All services follow the same class structure from service-template.ts
- All validation schemas follow the same pattern from validation-template.ts
- All types are generated from Prisma schema following types-template.ts
- All integrations follow the same pattern from integration-template.ts
- Code is clean with no unused imports, console.logs, or any types

### 2.5 As a Code Reviewer

**Story**: As a code reviewer, I want to easily verify that code follows established patterns so that I can focus on business logic rather than structural issues.

**Acceptance Criteria**:

- All files follow their respective template structure
- All imports use shared packages (@healthai/ui, @healthai/integrations)
- All database operations use getTenantContext
- No direct third-party library imports in app code
- No code duplication between files
- Proper error handling and loading states everywhere

## 3. Functional Requirements

### 3.1 Design System Alignment

#### 3.1.1 Color System

- **Requirement**: Apply diagnostic center's color variables to tenant portal
- **Details**:
  - Use identical CSS custom properties for colors
  - Maintain the same primary color (orange #FF6B35)
  - Use the same secondary colors (dark blue #1E3A5F, teal #4ECDC4)
  - Apply consistent border, background, and foreground colors
  - Ensure dark mode colors match

#### 3.1.2 Typography

- **Requirement**: Standardize typography across both portals
- **Details**:
  - Use Inter font family consistently
  - Apply same font sizes: body text 16px, line-height 1.6
  - Use consistent heading sizes (h1: 3xl, h2: 2xl, etc.)
  - Apply same font weights for different text types

#### 3.1.3 Spacing and Layout

- **Requirement**: Apply consistent spacing patterns
- **Details**:
  - Use same border radius (0.625rem)
  - Apply consistent padding in cards and containers
  - Use same gap spacing in flex/grid layouts
  - Maintain consistent page padding (p-8 for main content)

### 3.2 Shared Pagination Component

#### 3.2.1 Component Integration

- **Requirement**: Replace custom pagination with shared Pagination component
- **Details**:
  - Import Pagination from `@healthai/ui`
  - Remove any custom pagination implementations
  - Apply to all list pages (patients, staff, appointments, etc.)

#### 3.2.2 Pagination Features

- **Requirement**: Implement full pagination functionality
- **Details**:
  - Display current range: "Showing X to Y of Z items"
  - Page size selector with options: [10, 25, 50, 100]
  - Navigation buttons: First, Previous, Next, Last
  - Current page indicator: "Page X of Y"
  - Disable buttons appropriately (first/previous on page 1, etc.)
  - Handle loading states
  - Handle error states with retry functionality

#### 3.2.3 Pagination State Management

- **Requirement**: Manage pagination state consistently
- **Details**:
  - Track currentPage, pageSize, total, totalPages
  - Reset to page 1 when search query changes
  - Reset to page 1 when page size changes
  - Persist pagination state during component lifecycle

### 3.3 Page Layout Standardization

#### 3.3.1 List Page Structure

- **Requirement**: Standardize all list pages to follow diagnostic center pattern
- **Details**:
  - Page container with space-y-6 and p-8
  - Header section with title, description, and action button
  - Card component for main content
  - CardHeader with search and filters
  - CardContent with table and pagination

#### 3.3.2 Table Structure

- **Requirement**: Use consistent table markup and styling
- **Details**:
  - Use Table components from `@healthai/ui`
  - Apply consistent column headers
  - Use consistent row hover states
  - Apply consistent cell padding and alignment
  - Use Badge components for status indicators

#### 3.3.3 Search and Filters

- **Requirement**: Standardize search and filter placement
- **Details**:
  - Search input in CardHeader with Search icon
  - Search icon positioned absolutely on the left
  - Filter button positioned to the right of search
  - Debounce search input (500ms)
  - Reset to page 1 on search change

### 3.4 API Route Architecture (CRITICAL - Same as Diagnostic Portal)

#### 3.4.1 Service Layer Pattern

- **Requirement**: ALL database operations MUST be in service layer, NEVER in API routes
- **Pattern**: API routes → Services → Database (exactly like diagnostic portal)
- **Details**:
  - API routes handle: authentication, validation, request/response formatting
  - Services handle: business logic, database operations, transactions
  - Database operations: ONLY in service files using getTenantContext

**API Route Responsibilities (What API routes SHOULD do)**:

```typescript
// ✅ CORRECT - API Route Pattern (Same as Diagnostic Portal)
export async function GET(request: NextRequest) {
  // 1. Authentication
  const session = await auth();
  if (!session?.user) {
    return errorResponse("Unauthorized", 401);
  }

  // 2. Extract parameters
  const tenantId = session.user.tenantId;
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");

  // 3. Validation (if needed)
  const filters = PatientFiltersSchema.parse({ search });

  // 4. Call service (NO database operations here!)
  const result = await PatientService.findMany(tenantId, filters);

  // 5. Format response
  return successResponse(result);
}

// ❌ WRONG - Database operations in API route
export async function GET(request: NextRequest) {
  const { db } = await getTenantContext(tenantId);
  const patients = await db.patient.findMany({ where: { tenantId } });
  return successResponse(patients);
}
```

**Service Responsibilities (What services SHOULD do)**:

```typescript
// ✅ CORRECT - Service Pattern (Same as Diagnostic Portal)
export class PatientService {
  static async findMany(
    tenantId: string,
    filters: PatientFilters,
  ): Promise<Patient[]> {
    // Database operations ONLY in services
    const { db } = await getTenantContext(tenantId);

    const where: any = { tenantId };
    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: "insensitive" } },
        { lastName: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return db.patient.findMany({ where });
  }
}
```

#### 3.4.2 Audit and Refactor API Routes

- **Requirement**: Audit ALL API routes for database operations
- **Action**: Move any database operations to service layer
- **Verification**: No `db.` or `prisma.` calls in API route files
- **Files to Audit**:
  - apps/tenant/app/api/patients/route.ts
  - apps/tenant/app/api/staff/route.ts
  - apps/tenant/app/api/appointments/route.ts
  - apps/tenant/app/api/laboratory/route.ts
  - apps/tenant/app/api/pharmacy/route.ts
  - All other API route files

### 3.5 Icon Standardization

#### 3.4.1 Icon Library

- **Requirement**: Use lucide-react icons consistently
- **Details**:
  - Use same icons for same actions across both portals
  - UserPlus for add patient/staff
  - Search for search functionality
  - Filter for filters
  - Edit for edit actions
  - MoreVertical for dropdown menus
  - Phone, MapPin, Calendar for contact info

#### 3.4.2 Icon Sizing

- **Requirement**: Apply consistent icon sizes
- **Details**:
  - h-4 w-4 for button icons
  - h-3 w-3 for inline text icons
  - h-8 w-8 for loading spinners

## 4. Non-Functional Requirements

### 4.1 Performance

- Pagination should not cause unnecessary re-renders
- Debounced search should prevent excessive API calls
- Component updates should be optimized

### 4.2 Accessibility

- Pagination controls must be keyboard navigable
- Pagination must have proper ARIA labels
- Color contrast must meet WCAG AA standards
- Focus states must be visible

### 4.3 Maintainability

- Use shared components from `@healthai/ui` package
- Avoid duplicating code between portals
- Follow consistent naming conventions
- Document any portal-specific variations

### 4.4 Browser Compatibility

- Support modern browsers (Chrome, Firefox, Safari, Edge)
- Ensure responsive design works on all screen sizes
- Test on mobile devices

## 5. Constraints

### 5.1 Technical Constraints

- Must not modify diagnostic center portal files
- Must not modify super-admin portal files
- Must only update tenant portal files
- Must use existing `@healthai/ui` components
- Must maintain backward compatibility with existing APIs

### 5.2 Scope Constraints

- Focus on visual design alignment AND code consistency
- Do not change business logic or data structures (unless removing unused code)
- Do not modify API endpoints or responses
- Do not change authentication or authorization logic
- Review all tenant portal code and remove/comment unused implementations
- Only update tenant portal files (no changes to diagnostic center or super-admin)

## 6. Dependencies

### 6.1 Shared UI Package

- `@healthai/ui` package must be up to date
- Pagination component must be available
- All required UI components must be exported

### 6.2 Icon Library

- lucide-react must be installed
- All required icons must be available

### 6.3 Styling

- Tailwind CSS must be configured
- tailwindcss-animate plugin must be installed

### 6.4 Code Templates

- All templates in `documentation/templates/` must be reviewed
- Template files to follow:
  - `component-template.tsx` - For all React components
  - `database-template.ts` - For all database operations
  - `integration-template.ts` - For all third-party integrations
  - `service-template.ts` - For all service classes
  - `types-template.ts` - For all TypeScript types
  - `validation-template.ts` - For all Zod validation schemas
- Template documentation:
  - `README.md` - Template system overview
  - `TEMPLATE_ENFORCEMENT_GUIDE.md` - Enforcement strategies
  - `CHEAT_SHEET.md` - Quick reference

## 7. Success Criteria

### 7.1 Visual Consistency

- Side-by-side comparison shows identical styling
- Color palette matches exactly
- Typography is consistent
- Spacing and layout patterns match

### 7.2 Component Usage

- All list pages use shared Pagination component
- All pages use consistent Card layouts
- All pages use consistent Table components
- All pages use consistent Button and Input components

### 7.3 User Experience

- Navigation feels consistent across portals
- Pagination behavior is predictable
- Search and filter patterns are familiar
- Loading and error states are handled consistently

### 7.4 Code Quality

- No code duplication between portals
- Shared components are used appropriately
- Code follows consistent patterns
- TypeScript types are properly defined

### 7.5 Template Compliance

- All components follow component-template.tsx structure
- All database operations follow database-template.ts structure
- All services follow service-template.ts structure
- All validations follow validation-template.ts structure
- All types follow types-template.ts structure
- All integrations follow integration-template.ts structure

### 7.6 Code Cleanliness

- No unused imports or components
- No console.log statements
- No any types
- No eslint-disable comments
- Proper error handling throughout
- Proper loading states throughout
- All TypeScript compilation errors resolved
- All ESLint errors and warnings resolved

### 7.7 Package Compliance

- All UI components imported from @healthai/ui
- All integrations imported from @healthai/integrations
- All database operations use getTenantContext
- No direct third-party library imports in app code

### 7.8 Code Review Compliance

- All code passes code review checklist
- TypeScript strict mode compliance
- ESLint configuration compliance
- Proper JSDoc comments for complex functions
- Consistent code formatting

### 7.9 Code Deduplication

- No duplicate functions or components
- Shared utilities used consistently
- Single source of truth for types
- Single source of truth for validation schemas
- DRY principle followed throughout

## 8. Code Consistency Requirements

### 8.1 Template Compliance

**Requirement**: All tenant portal code must follow the standardized templates defined in `documentation/templates/`

**Details**:

- All components must follow `component-template.tsx` structure
- All database operations must follow `database-template.ts` structure
- All integrations must follow `integration-template.ts` structure
- All services must follow `service-template.ts` structure
- All types must follow `types-template.ts` structure
- All validations must follow `validation-template.ts` structure

### 8.2 Component Template Compliance

#### 8.2.1 Component Structure

- **Requirement**: All React components must follow the 8-section structure
- **Sections**:
  1. Type Definitions
  2. Component Definition
  3. State Management
  4. Side Effects
  5. Event Handlers
  6. Helper Functions
  7. Render Logic
  8. Export

#### 8.2.2 Component Rules

- **Requirement**: Use shared UI components from `@healthai/ui`
- **Details**:
  - Import Button, Card, Input, etc. from `@healthai/ui`
  - Do NOT create custom UI components
  - Use lucide-react for icons
  - Follow TypeScript strict mode
  - Include proper error handling and loading states

### 8.3 Database Template Compliance

#### 8.3.1 Tenant Context (CRITICAL - Portal Specific)

- **Requirement**: Always use `getTenantContext` for database operations in TENANT PORTAL
- **Details**:
  - Never use raw database imports
  - Always filter by tenantId
  - Use transactions for multi-step operations
  - Use ONLY schema fields (no invented fields)
  - **Tenant Portal uses**: `getTenantContext` from `@healthai/database`
  - **Diagnostic Center uses**: `getDiagnosticTenantContext` from `@healthai/database`
  - **DO NOT confuse the two** - they are different functions for different portals

#### 8.3.2 Database Operations

- **Requirement**: Follow the 6-section database template structure
- **Sections**:
  1. Tenant Context
  2. Single Record Operations
  3. Multiple Record Operations
  4. Transaction Operations
  5. Relation Operations
  6. Aggregation Operations

### 8.4 Service Template Compliance

#### 8.4.1 Service Structure

- **Requirement**: All service classes must follow the service template
- **Details**:
  - Static methods only
  - CRUD operations (create, findById, findMany, update, delete)
  - Business logic methods
  - Private helper methods
  - Use types from schema-types.ts
  - No invented fields

#### 8.4.2 Service Rules - Database Operations ONLY in Services

- **Requirement**: Keep ALL database logic in service layer ONLY (same as diagnostic portal)
- **Details**:
  - **NEVER** use database operations in API routes
  - **ALWAYS** use getTenantContext in services
  - **ALWAYS** use transactions for multi-step operations
  - API routes should ONLY call service methods
  - Services handle all Prisma queries
  - Services handle all database transactions
  - Proper error handling in services

#### 8.4.3 API Route Pattern

- **Requirement**: API routes must follow diagnostic portal pattern
- **Details**:
  - Import service classes
  - Call service methods with tenantId
  - Handle HTTP request/response
  - Validate input using Zod schemas
  - Return formatted responses
  - NO direct database queries
  - NO Prisma client imports

**Example Pattern**:

```typescript
// ❌ WRONG - Database query in API route
export async function GET(request: Request) {
  const { db } = await getTenantContext(tenantId);
  const patients = await db.patient.findMany({ where: { tenantId } });
  return Response.json(patients);
}

// ✅ CORRECT - Service method in API route
import { PatientService } from "@/lib/services/patient-service";

export async function GET(request: Request) {
  const tenantId = await getTenantId(request);
  const patients = await PatientService.findMany(tenantId);
  return Response.json(patients);
}
```

### 8.5 Validation Template Compliance

#### 8.5.1 Zod Schema Structure

- **Requirement**: All validation schemas must follow the 7-section structure
- **Sections**:
  1. Field-Level Schemas (reusable)
  2. Create Schemas
  3. Update Schemas
  4. Query/Filter Schemas
  5. Nested/Complex Schemas
  6. Validation Helper Functions
  7. Custom Validators

#### 8.5.2 Validation Rules

- **Requirement**: Define schemas for ALL request inputs
- **Details**:
  - Use appropriate Zod validators
  - Add clear error messages
  - Match Prisma schema field types
  - Do NOT invent fields not in schema

### 8.6 Types Template Compliance

#### 8.6.1 Type Structure

- **Requirement**: All types must follow the 8-section structure
- **Sections**:
  1. Schema-Generated Types (from Prisma)
  2. Prisma Type Mapping Reference
  3. API Response Types
  4. Domain-Specific Types
  5. Service Input/Output Types
  6. Filter/Query Types
  7. Type Guards
  8. Utility Types

#### 8.6.2 Type Rules

- **Requirement**: Generate types from Prisma schema FIRST
- **Details**:
  - Do NOT invent fields
  - Match Prisma field types exactly
  - Use as single source of truth
  - Import these types in services and APIs

### 8.7 Integration Template Compliance

#### 8.7.1 Integration Structure

- **Requirement**: All third-party integrations must follow the 7-section structure
- **Sections**:
  1. Configuration Interface
  2. Provider Class
  3. Connection Testing (testConnection, healthCheck)
  4. Core Methods
  5. Helper Methods
  6. Webhook Handling
  7. Factory Function

#### 8.7.2 Integration Rules

- **Requirement**: Use `@healthai/integrations` package for third-party services
- **Details**:
  - Never import third-party libraries directly in apps
  - Always implement testConnection() and healthCheck()
  - Always handle errors properly
  - Keep integration logic in @healthai/integrations package ONLY

### 8.8 Code Review and Cleanup

#### 8.8.1 Remove Unused Code

- **Requirement**: Review and remove or comment out unused code
- **Details**:
  - Remove unused imports
  - Remove unused components
  - Remove unused functions
  - Remove commented-out code blocks (unless documented as TODO)
  - Remove duplicate implementations

#### 8.8.2 Code Quality

- **Requirement**: Ensure code follows best practices
- **Details**:
  - No console.log statements (use proper logging)
  - No any types (use proper TypeScript types)
  - No eslint-disable comments (fix the issues)
  - Proper error handling
  - Proper loading states
  - Proper accessibility attributes

#### 8.8.3 TypeScript Error Resolution

- **Requirement**: Fix all TypeScript compilation errors
- **Details**:
  - Run `tsc --noEmit` to identify all type errors
  - Fix type mismatches and missing type definitions
  - Ensure strict mode compliance
  - Fix implicit any types
  - Fix missing return types
  - Fix null/undefined handling
  - Ensure proper type imports

#### 8.8.4 ESLint Error Resolution

- **Requirement**: Fix all ESLint errors and warnings
- **Details**:
  - Run `npm run lint` to identify all issues
  - Fix all errors (blocking issues)
  - Fix all warnings (code quality issues)
  - Remove eslint-disable comments by fixing underlying issues
  - Ensure consistent code formatting
  - Follow established coding standards

#### 8.8.5 Code Review Checklist

- **Requirement**: All code must pass code review checklist
- **Details**:
  - Template compliance verified
  - TypeScript errors resolved
  - ESLint errors resolved
  - No unused imports or variables
  - Proper error handling implemented
  - Loading states implemented
  - Accessibility attributes added
  - Package usage correct (@healthai/ui, @healthai/integrations)
  - Database operations use getTenantContext
  - No console.log or debugger statements
  - Proper JSDoc comments for complex functions

### 8.9 Code Deduplication and DRY Principle

#### 8.9.1 Eliminate Duplicate Code

- **Requirement**: Remove all duplicate code - there should be ONE implementation for each function
- **Details**:
  - Identify duplicate functions across files
  - Consolidate into shared utilities
  - Remove redundant implementations
  - Use shared functions from one location

#### 8.9.2 Shared Utilities

- **Requirement**: Create shared utility functions for common operations
- **Details**:
  - Date formatting utilities
  - String formatting utilities
  - Validation helpers
  - API response formatters
  - Error handlers
  - **Location**: `apps/tenant/lib/utils/`

#### 8.9.3 Component Reusability

- **Requirement**: Reuse components instead of duplicating
- **Details**:
  - Identify duplicate UI patterns
  - Extract into reusable components
  - Use composition over duplication
  - Props for customization instead of copying

#### 8.9.4 Type Definitions

- **Requirement**: Single source of truth for types
- **Details**:
  - No duplicate type definitions
  - Import types from one location
  - Use type aliases for reusability
  - **Location**: `apps/tenant/lib/types/`

#### 8.9.5 Validation Schemas

- **Requirement**: Reuse validation schemas
- **Details**:
  - No duplicate Zod schemas
  - Compose schemas from smaller schemas
  - Reuse field-level validators
  - **Location**: `apps/tenant/lib/validations/`

### 8.10 Package Rules

#### 8.9.1 UI Components

- **Requirement**: Import UI components from `@healthai/ui` ONLY
- **Examples**:
  - ✅ `import { Button, Card, Input } from '@healthai/ui'`
  - ❌ `import { Button } from './components/ui/button'`
  - ❌ `import Button from './Button'`

#### 8.9.2 Third-Party Integrations

- **Requirement**: Import integrations from `@healthai/integrations` ONLY
- **Examples**:
  - ✅ `import { TwilioProvider } from '@healthai/integrations'`
  - ❌ `import twilio from 'twilio'`

#### 8.9.3 Database Operations

- **Requirement**: Use getTenantContext for all database operations
- **Examples**:
  - ✅ `const { db } = await getTenantContext(tenantId)`
  - ❌ `import { db } from '@healthai/database'`

## 9. Out of Scope

### 9.1 Not Included

- Modifying diagnostic center portal
- Modifying super-admin portal
- Creating new UI components (use existing ones)
- Changing API contracts or data structures
- Implementing new features or functionality
- Modifying authentication flows
- Changing database schemas
- Performance optimization beyond design changes
- Adding new pages or routes
- Creating new templates (use existing ones)

### 9.2 Future Considerations

- Mobile-specific optimizations
- Advanced filtering capabilities
- Bulk actions on list pages
- Export functionality
- Advanced search features
- Template updates (requires team discussion)

---

## 10. Enforcement & Compliance Mechanisms

### 10.1 Pre-Commit Hooks (MANDATORY)

- **Requirement**: All commits must pass automated checks before commit
- **Implementation**: Use Husky for pre-commit hooks
- **Checks**:
  ```bash
  # .husky/pre-commit
  npm run lint
  npm run type-check
  npm run format:check
  ```

### 10.2 CI/CD Pipeline Checks (BLOCKING)

- **Requirement**: All PRs must pass CI checks before merge
- **Blocking Checks**:
  - ✅ `npm run lint` - Must pass with 0 errors
  - ✅ `npm run type-check` - Must pass with 0 errors
  - ✅ `npm run test` - All tests must pass
  - ✅ `npm run template:check` - Template compliance verification
  - ✅ Visual regression tests (screenshot comparison)

### 10.3 Template Compliance Verification

- **Requirement**: Automated script to verify template compliance
- **Script**: `npm run template:check`
- **Checks**:

  ```bash
  # Check for database operations in API routes
  ! grep -r "db\." apps/tenant/app/api/
  ! grep -r "prisma\." apps/tenant/app/api/
  ! grep -r "getTenantContext" apps/tenant/app/api/

  # Check for proper imports
  ! grep -r "from './components/ui/" apps/tenant/
  ! grep -r "from './ui/" apps/tenant/

  # Check for console.log
  ! grep -r "console.log" apps/tenant/

  # Check for any types
  ! grep -r ": any" apps/tenant/
  ```

### 10.4 Code Review Requirements

- **Requirement**: All PRs must be reviewed by designated reviewers
- **Reviewers**:
  - Design system changes: Design system owner
  - Template changes: Tech lead
  - Service layer changes: Backend lead
- **Review Checklist**: Must be completed and signed off

### 10.5 Blocking vs Non-Blocking Violations

**Blocking (Cannot Merge)**:

- TypeScript compilation errors
- ESLint errors
- Test failures
- Database operations in API routes
- Missing template compliance
- Visual regressions on other portals

**Non-Blocking (Warning)**:

- Missing JSDoc comments
- Minor formatting issues
- Optional optimizations

### 10.6 Exception Policy

- **Requirement**: Exceptions must be documented and approved
- **Process**:
  1. Document in `/documentation/exceptions.md`
  2. Include: Reason, Scope, Sunset date, Ticket link
  3. Get approval from tech lead
  4. Link to PR
- **Example**:

  ```markdown
  ## Exception: Custom Pagination for Analytics Page

  - **Reason**: Analytics requires real-time updates
  - **Scope**: apps/tenant/app/dashboard/analytics/page.tsx only
  - **Sunset**: 2024-Q2 (migrate to shared component)
  - **Ticket**: HEALTH-1234
  - **Approved by**: @tech-lead
  ```

### 10.7 Ownership Model

- **Design System Owner**: Approves design changes, color/typography updates
- **Template Owner**: Approves template changes, enforces compliance
- **Service Layer Owner**: Approves database patterns, service structure
- **Shared UI Owner**: Approves new shared components, package updates

---

## 11. Testing Requirements

### 11.1 Unit Tests (MANDATORY)

#### 11.1.1 Service Tests

- **Requirement**: All service methods must have unit tests
- **Coverage**: Minimum 80% code coverage
- **Pattern**:
  ```typescript
  describe("PatientService", () => {
    it("should create patient with tenant isolation", async () => {
      // Mock getTenantContext
      // Test service method
      // Verify tenantId is used
    });
  });
  ```

#### 11.1.2 Validation Tests

- **Requirement**: All Zod schemas must have tests
- **Pattern**:

  ```typescript
  describe("CreatePatientSchema", () => {
    it("should validate correct data", () => {
      const result = CreatePatientSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it("should reject invalid phone", () => {
      const result = CreatePatientSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });
  ```

### 11.2 Component Tests

#### 11.2.1 Pagination Tests

- **Requirement**: Pagination component behavior must be tested
- **Tests**:
  - Page change updates state
  - Page size change resets to page 1
  - Navigation buttons disabled correctly
  - Display shows correct range

#### 11.2.2 Search/Filter Tests

- **Requirement**: Search resets pagination to page 1
- **Tests**:
  - Search input triggers debounced fetch
  - Search resets currentPage to 1
  - Filter changes trigger refetch

### 11.3 API Route Tests

#### 11.3.1 No Direct Database Access

- **Requirement**: API routes must not access database directly
- **Test Pattern**:

  ```typescript
  describe("GET /api/patients", () => {
    it("should call PatientService.findMany", async () => {
      const spy = vi.spyOn(PatientService, "findMany");
      await GET(request);
      expect(spy).toHaveBeenCalled();
    });

    it("should not access database directly", async () => {
      // Verify no db.patient calls in route
    });
  });
  ```

#### 11.3.2 Validation Tests

- **Requirement**: API routes must validate input
- **Tests**:
  - Invalid input returns 400
  - Missing required fields returns error
  - Validation errors have clear messages

### 11.4 Integration Tests

#### 11.4.1 End-to-End Flow

- **Requirement**: Test complete user flows
- **Tests**:
  - Create patient → List patients → Pagination works
  - Search patients → Results filtered → Pagination updated

### 11.5 Visual Regression Tests

#### 11.5.1 Screenshot Comparison

- **Requirement**: Visual changes must be reviewed
- **Tool**: Percy, Chromatic, or similar
- **Tests**:
  - List pages match diagnostic center
  - Pagination component matches
  - Headers match
  - Colors/typography match

### 11.6 Test Coverage Requirements

- **Minimum Coverage**: 80% overall
- **Critical Paths**: 100% coverage
  - Service layer
  - Validation schemas
  - API routes
- **Exemptions**: UI components (70% acceptable)

### 11.7 Test Execution Rule

- **Rule**: No refactor PR without tests
- **Enforcement**: CI blocks PRs with decreased coverage
- **Exception**: Must be documented and approved

---

## 12. Migration & Rollout Strategy

### 12.1 Refactor Order (MUST FOLLOW)

**Phase Order**:

1. **Foundation** (Week 1)
   - Design system alignment
   - No code changes yet
2. **Service Layer** (Week 1-2)
   - Extract database operations to services
   - One feature at a time (patients → staff → appointments)
3. **Types & Validations** (Week 2)
   - Consolidate types
   - Consolidate validations
4. **UI Components** (Week 2-3)
   - Pagination implementation
   - Layout standardization
5. **Code Cleanup** (Week 3-4)
   - Remove duplicates
   - Fix TypeScript/ESLint errors
6. **Testing & Verification** (Week 4)
   - Full test suite
   - Visual regression tests

### 12.2 PR Strategy

**Rule**: No mixed refactors in same PR

**Good PR Examples**:

- ✅ "Extract patient database operations to PatientService"
- ✅ "Add pagination to patient list page"
- ✅ "Consolidate date utility functions"

**Bad PR Examples**:

- ❌ "Refactor patients: API + UI + types + tests" (too big)
- ❌ "Fix everything" (not specific)

**PR Size Limits**:

- Maximum 500 lines changed
- Maximum 10 files changed
- Exception: Generated code, migrations

### 12.3 Feature Flags

**Requirement**: Risky changes must be feature-flagged

**Implementation**:

```typescript
const useNewPagination = process.env.NEXT_PUBLIC_NEW_PAGINATION === 'true'

{useNewPagination ? <NewPagination /> : <OldPagination />}
```

**Rollout**:

1. Deploy with flag OFF
2. Enable for internal testing
3. Enable for subset of users
4. Enable for all users
5. Remove old code

### 12.4 Rollback Strategy

**Requirement**: Every deployment must have rollback plan

**Steps**:

1. Document current state (screenshots, metrics)
2. Deploy changes
3. Monitor for 24 hours
4. If issues: Revert deployment
5. If stable: Remove rollback code

**Rollback Triggers**:

- Error rate increase > 5%
- User complaints > 3
- Visual regressions detected
- Performance degradation > 20%

---

## 13. Explicitly Forbidden Patterns

### 13.1 Database Access Patterns

**FORBIDDEN**:

```typescript
// ❌ Direct database access in API route
export async function GET(request: Request) {
  const { db } = await getTenantContext(tenantId);
  const patients = await db.patient.findMany();
  return Response.json(patients);
}

// ❌ useEffect fetching from Prisma
useEffect(() => {
  const { db } = await getTenantContext(tenantId);
  const data = await db.patient.findMany();
  setData(data);
}, []);
```

**REQUIRED**:

```typescript
// ✅ API route calls service
export async function GET(request: Request) {
  const result = await PatientService.findMany(tenantId);
  return Response.json(result);
}

// ✅ Component calls API
useEffect(() => {
  fetch("/api/patients")
    .then((res) => res.json())
    .then(setData);
}, []);
```

### 13.2 Validation Patterns

**FORBIDDEN**:

```typescript
// ❌ Inline Zod schema in API route
export async function POST(request: Request) {
  const schema = z.object({ name: z.string() });
  const data = schema.parse(await request.json());
}
```

**REQUIRED**:

```typescript
// ✅ Import from validation file
import { CreatePatientSchema } from "@/lib/validations/patient";

export async function POST(request: Request) {
  const data = CreatePatientSchema.parse(await request.json());
}
```

### 13.3 UI Patterns

**FORBIDDEN**:

```typescript
// ❌ Copy-pasted pagination logic
const [page, setPage] = useState(1)
const [pageSize, setPageSize] = useState(10)
// ... 50 lines of pagination logic

// ❌ Custom button component
export function MyButton({ children }: Props) {
  return <button className="...">{children}</button>
}

// ❌ Direct Tailwind overrides
<Button className="!bg-red-500 !text-white" />
```

**REQUIRED**:

```typescript
// ✅ Use shared Pagination component
<Pagination
  currentPage={page}
  totalPages={totalPages}
  onPageChange={setPage}
  {...props}
/>

// ✅ Use shared UI components
import { Button } from '@healthai/ui'

// ✅ Use design tokens
<Button variant="destructive" />
```

### 13.4 Import Patterns

**FORBIDDEN**:

```typescript
// ❌ Direct UI imports
import { Button } from "./components/ui/button";
import { Button } from "../ui/button";

// ❌ Direct third-party imports
import twilio from "twilio";
import stripe from "stripe";
```

**REQUIRED**:

```typescript
// ✅ Shared package imports
import { Button } from "@healthai/ui";

// ✅ Integration package imports
import { TwilioProvider } from "@healthai/integrations";
```

### 13.5 Type Patterns

**FORBIDDEN**:

```typescript
// ❌ any types
function handleData(data: any) {}

// ❌ Duplicate type definitions
// File 1
interface Patient {
  id: string;
  name: string;
}
// File 2
interface Patient {
  id: string;
  name: string;
}

// ❌ Type assertions without guards
const value = data as Patient;
```

**REQUIRED**:

```typescript
// ✅ Proper types
function handleData(data: Patient) {}

// ✅ Single source of truth
import type { Patient } from "@/lib/types/patient-types";

// ✅ Type guards
if (isPatient(data)) {
  const value = data;
}
```

---

## 14. Developer Onboarding & Documentation

### 14.1 Required Reading for New Developers

**MUST READ** (in order):

1. `documentation/templates/README.md` - Template system overview
2. `documentation/templates/CHEAT_SHEET.md` - Quick reference
3. `documentation/templates/TEMPLATE_ENFORCEMENT_GUIDE.md` - Enforcement rules
4. `.kiro/specs/tenant-portal-design-system-alignment/requirements.md` - This document
5. Code Review Checklist (below)

### 14.2 Reference Implementation (Gold Standard Files)

**Study these files as examples**:

- **Page**: `apps/tenant/app/dashboard/patients/page.tsx`
- **Component**: `apps/tenant/components/patients/add-patient-dialog.tsx`
- **Service**: `apps/tenant/lib/services/patient-service.ts`
- **Validation**: `apps/tenant/lib/validations/patient-validation.ts`
- **Types**: `apps/tenant/lib/types/patient-types.ts`
- **API Route**: `apps/tenant/app/api/patients/route.ts`

### 14.3 Code Review Checklist

**Reviewer must verify**:

- [ ] Template compliance (8-section structure for components)
- [ ] No database operations in API routes
- [ ] Service layer used correctly
- [ ] getTenantContext used (not getDiagnosticTenantContext)
- [ ] Shared UI components used (@healthai/ui)
- [ ] No duplicate code
- [ ] TypeScript compilation passes
- [ ] ESLint passes
- [ ] Tests added/updated
- [ ] No console.log statements
- [ ] No any types
- [ ] Proper error handling
- [ ] Loading states implemented
- [ ] Accessibility attributes added
- [ ] JSDoc for complex functions
- [ ] Visual regression checked (if UI changes)

### 14.4 Onboarding Checklist

**New developer must**:

- [ ] Read all required documentation
- [ ] Study reference implementations
- [ ] Set up pre-commit hooks
- [ ] Run `npm run template:check` successfully
- [ ] Complete first PR with mentor review
- [ ] Understand exception policy
- [ ] Know who to ask for approvals

---

## 15. Definition of Done (DoD)

### 15.1 Code Complete

- [ ] Code written and committed
- [ ] All files follow template structure
- [ ] No duplicate code exists
- [ ] TypeScript compilation passes (`npm run type-check`)
- [ ] ESLint passes with 0 errors (`npm run lint`)
- [ ] Template compliance verified (`npm run template:check`)
- [ ] No console.log statements
- [ ] No any types
- [ ] No eslint-disable comments
- [ ] Proper error handling implemented
- [ ] Loading states implemented

### 15.2 Testing Complete

- [ ] Unit tests written for services
- [ ] Unit tests written for validations
- [ ] Component tests written (if applicable)
- [ ] API route tests written
- [ ] All tests pass (`npm run test`)
- [ ] Test coverage meets minimum (80%)
- [ ] Visual regression tests pass (if UI changes)

### 15.3 Documentation Complete

- [ ] JSDoc comments added for complex functions
- [ ] README updated (if needed)
- [ ] Migration guide updated (if needed)
- [ ] Exceptions documented (if applicable)

### 15.4 Review Complete

- [ ] Code review completed
- [ ] Review checklist signed off
- [ ] All review comments addressed
- [ ] Approvals obtained from:
  - [ ] Design system owner (if design changes)
  - [ ] Template owner (if template changes)
  - [ ] Tech lead (if architectural changes)

### 15.5 Deployment Ready

- [ ] CI/CD pipeline passes
- [ ] Feature flag configured (if risky)
- [ ] Rollback plan documented
- [ ] Deployment checklist completed
- [ ] Monitoring alerts configured

### 15.6 Visual Verification

- [ ] Screenshots taken and reviewed
- [ ] Side-by-side comparison with diagnostic center
- [ ] Pagination works correctly
- [ ] Search/filter works correctly
- [ ] Loading states display correctly
- [ ] Error states display correctly
- [ ] No visual regressions on other portals

### 15.7 Final Sign-Off

- [ ] Product owner approval (if needed)
- [ ] Tech lead approval
- [ ] QA sign-off
- [ ] Ready for production deployment

---

## 16. Measurable Acceptance & Verification

### 16.1 Automated Verification Script

**Script**: `npm run verify:alignment`

**Checks**:

```bash
#!/bin/bash

echo "🔍 Verifying Tenant Portal Alignment..."

# 1. No database operations in API routes
echo "Checking API routes..."
if grep -r "db\." apps/tenant/app/api/ || \
   grep -r "prisma\." apps/tenant/app/api/ || \
   grep -r "getTenantContext" apps/tenant/app/api/; then
  echo "❌ FAIL: Database operations found in API routes"
  exit 1
fi
echo "✅ PASS: No database operations in API routes"

# 2. No imports outside @healthai/ui
echo "Checking UI imports..."
if grep -r "from './components/ui/" apps/tenant/ || \
   grep -r "from '../ui/" apps/tenant/; then
  echo "❌ FAIL: Direct UI imports found"
  exit 1
fi
echo "✅ PASS: All UI imports from @healthai/ui"

# 3. No any types
echo "Checking TypeScript types..."
if grep -r ": any" apps/tenant/ --exclude-dir=node_modules; then
  echo "❌ FAIL: 'any' types found"
  exit 1
fi
echo "✅ PASS: No 'any' types"

# 4. TypeScript compilation
echo "Checking TypeScript compilation..."
if ! npm run type-check; then
  echo "❌ FAIL: TypeScript errors"
  exit 1
fi
echo "✅ PASS: TypeScript compilation successful"

# 5. ESLint
echo "Checking ESLint..."
if ! npm run lint; then
  echo "❌ FAIL: ESLint errors"
  exit 1
fi
echo "✅ PASS: ESLint clean"

# 6. Tests
echo "Running tests..."
if ! npm run test; then
  echo "❌ FAIL: Tests failed"
  exit 1
fi
echo "✅ PASS: All tests passed"

echo "✅ All verification checks passed!"
```

### 16.2 Visual Verification Checklist

**Objective Comparison**:

- [ ] List pages: Screenshot diff < 5% difference
- [ ] Pagination: Identical layout and behavior
- [ ] Headers: Same height, spacing, typography
- [ ] Colors: Exact hex match with diagnostic center
- [ ] Typography: Same font family, sizes, weights
- [ ] Spacing: Same padding, margins, gaps

**Verification Statement**:

> "Alignment is complete when all tenant list pages pass visual comparison with diagnostic portal using the same dataset, with < 5% pixel difference."

### 16.3 Metrics Dashboard

**Track**:

- Template compliance: 100%
- Test coverage: ≥ 80%
- TypeScript errors: 0
- ESLint errors: 0
- Console.log statements: 0
- Any types: 0
- Duplicate functions: 0
- Visual regression: 0

---
