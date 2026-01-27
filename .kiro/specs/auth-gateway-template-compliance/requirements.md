# Auth Gateway Template Compliance - Requirements

## 1. Overview

### 1.1 Purpose

Analyze the auth-gateway portal codebase and ensure all API routes, services, components, and validation schemas follow the mandatory template patterns defined in `documentation/templates/`.

### 1.2 Background

The platform has established strict template patterns for:

- API routes (`api-template.ts`)
- Service layer (`service-template.ts`)
- React components (`component-template.tsx`)
- Validation schemas (`validation-template.ts`)
- Database operations (`database-template.ts`)

The auth-gateway portal needs to be audited for compliance with these templates and refactored where necessary.

### 1.3 Goals

- Identify all non-compliant code in auth-gateway
- Document specific violations for each file
- Create a prioritized refactoring plan
- Ensure consistency with platform standards

## 2. User Stories

### 2.1 As a Platform Developer

**I want** all auth-gateway API routes to follow the api-template.ts structure  
**So that** the codebase is consistent, maintainable, and follows security best practices

**Acceptance Criteria:**

- All API routes have the 4 required sections (validation schemas, type definitions, handler function, rate limiting export)
- All routes use proper validation with Zod schemas
- All routes have proper error handling
- All routes use rate limiting via `withRateLimit` or custom `RateLimiter`
- All routes have comprehensive JSDoc comments

### 2.2 As a Platform Developer

**I want** all auth-gateway components to follow the component-template.tsx structure  
**So that** UI components are consistent and use shared UI packages

**Acceptance Criteria:**

- All components import UI elements from `@healthai/ui` package
- All components follow the 8-section structure
- All components have proper TypeScript types
- All components have proper error and loading states
- No custom UI components are created (use shadcn/ui from shared package)

### 2.3 As a Platform Developer

**I want** all validation schemas to follow the validation-template.ts structure  
**So that** input validation is consistent and comprehensive

**Acceptance Criteria:**

- All validation schemas use Zod
- Schemas are organized into field-level, create, update, and filter sections
- All schemas have clear error messages
- TypeScript types are inferred from schemas

### 2.4 As a Platform Developer

**I want** a service layer for auth-gateway business logic  
**So that** API routes remain thin and business logic is reusable

**Acceptance Criteria:**

- Auth-gateway has service classes following service-template.ts
- API routes delegate to service layer (no business logic in routes)
- Services handle all database operations
- Services use proper tenant isolation

### 2.5 As a Platform Developer

**I want** comprehensive documentation of all violations  
**So that** I can prioritize and execute refactoring work

**Acceptance Criteria:**

- All non-compliant files are identified
- Specific violations are documented for each file
- Violations are categorized by severity (critical, high, medium, low)
- A refactoring plan with tasks is provided

## 3. Functional Requirements

### 3.1 API Route Compliance Analysis

**Priority:** Critical

**Description:**  
Analyze all API routes in `apps/auth-gateway/app/api/` and identify violations of the api-template.ts pattern.

**Requirements:**

- FR-3.1.1: Identify routes missing validation schemas
- FR-3.1.2: Identify routes missing proper error handling
- FR-3.1.3: Identify routes not using rate limiting properly
- FR-3.1.4: Identify routes with business logic (should be in service layer)
- FR-3.1.5: Identify routes with raw database queries
- FR-3.1.6: Identify routes missing JSDoc comments

### 3.2 Component Compliance Analysis

**Priority:** High

**Description:**  
Analyze all React components in `apps/auth-gateway/components/` and identify violations of the component-template.tsx pattern.

**Requirements:**

- FR-3.2.1: Identify components not importing from `@healthai/ui`
- FR-3.2.2: Identify custom UI components that should use shared package
- FR-3.2.3: Identify components missing proper TypeScript types
- FR-3.2.4: Identify components missing error/loading states
- FR-3.2.5: Identify components not following the 8-section structure

### 3.3 Validation Schema Compliance Analysis

**Priority:** High

**Description:**  
Analyze all validation schemas and identify violations of the validation-template.ts pattern.

**Requirements:**

- FR-3.3.1: Identify inline validation that should be extracted to schemas
- FR-3.3.2: Identify schemas missing error messages
- FR-3.3.3: Identify schemas not organized into proper sections
- FR-3.3.4: Identify missing TypeScript type inference

### 3.4 Service Layer Analysis

**Priority:** Critical

**Description:**  
Identify business logic in API routes that should be extracted to service classes.

**Requirements:**

- FR-3.4.1: Identify business logic in API routes
- FR-3.4.2: Identify database operations in API routes
- FR-3.4.3: Design service layer structure for auth-gateway
- FR-3.4.4: Ensure services follow service-template.ts pattern

### 3.5 Documentation Generation

**Priority:** Medium

**Description:**  
Generate comprehensive documentation of all findings.

**Requirements:**

- FR-3.5.1: Create violation report for each file
- FR-3.5.2: Categorize violations by severity
- FR-3.5.3: Provide code examples of violations
- FR-3.5.4: Provide refactoring recommendations

## 4. Non-Functional Requirements

### 4.1 Code Quality

- NFR-4.1.1: All refactored code must pass TypeScript strict mode
- NFR-4.1.2: All refactored code must have no linting errors
- NFR-4.1.3: All refactored code must maintain existing functionality

### 4.2 Performance

- NFR-4.2.1: Refactoring must not degrade API response times
- NFR-4.2.2: Service layer must not add unnecessary overhead

### 4.3 Security

- NFR-4.3.1: All API routes must maintain rate limiting
- NFR-4.3.2: All validation must be preserved or improved
- NFR-4.3.3: Authentication and authorization must not be weakened

### 4.4 Maintainability

- NFR-4.4.1: Code must follow DRY principles
- NFR-4.4.2: Code must be self-documenting with clear naming
- NFR-4.4.3: Code must have comprehensive JSDoc comments

## 5. Constraints

### 5.1 Technical Constraints

- Must maintain backward compatibility with existing API contracts
- Must not break existing authentication flows
- Must use existing shared packages (`@healthai/services`, `@healthai/ui`)

### 5.2 Business Constraints

- Refactoring must be done incrementally (file by file)
- Critical authentication flows must not be disrupted
- Changes must be testable in isolation

## 6. Dependencies

### 6.1 Internal Dependencies

- `@healthai/services` package for service layer patterns
- `@healthai/ui` package for UI components
- `@healthai/database` package for database operations
- Template files in `documentation/templates/`

### 6.2 External Dependencies

- Next.js 14+ for API routes
- Zod for validation
- React 18+ for components
- TypeScript 5+ for type safety

## 7. Success Criteria

### 7.1 Completion Criteria

- All API routes follow api-template.ts structure
- All components follow component-template.tsx structure
- All validation follows validation-template.ts structure
- Service layer exists and follows service-template.ts structure
- All violations documented and categorized
- Refactoring plan created with prioritized tasks

### 7.2 Quality Criteria

- Zero TypeScript errors
- Zero linting errors
- All existing tests pass
- Code coverage maintained or improved
- Documentation is comprehensive and clear

## 8. Out of Scope

### 8.1 Explicitly Excluded

- Creating new features or functionality
- Modifying authentication business logic
- Changing API contracts or response formats
- Performance optimization beyond template compliance
- Adding new tests (only maintaining existing tests)

### 8.2 Future Considerations

- Automated template compliance checking (linting rules)
- Template compliance for other portals
- Migration to newer authentication patterns
