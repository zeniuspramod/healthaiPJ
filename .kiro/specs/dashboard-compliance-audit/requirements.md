# Dashboard Compliance Audit - Requirements

## Overview

Conduct a comprehensive audit of the Dashboard page, all its components, and associated APIs in the diagnostic-center application to ensure 100% compliance with Platform Standards (ADR-001: Service Layer Pattern).

## Background

The Dashboard is a critical component of the diagnostic-center application, displaying real-time metrics, analytics, and operational data. Based on the existing audit, the Dashboard APIs have been identified as having **⚠️ PARTIAL VIOLATIONS** with raw DB aggregations and no service layer.

**Current Status:**

- `/api/dashboard/stats` - ⚠️ Raw DB aggregations (multiple complex queries)
- `/api/dashboard/revenue` - ⚠️ Raw DB queries (no service)

**Reference Documents:**

- `documentation/Platform_Standards.md` §3.1
- `documentation/technical-debt/ADR-001-service-layer-pattern.md`
- `.kiro/specs/diagnostic-center-api-service-layer-audit/design.md`
- `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md`

## User Stories

### 1. As a Platform Architect

**I want** a detailed audit of the Dashboard page and all its dependencies  
**So that** I can ensure complete compliance with service layer patterns  
**And** identify any violations that need remediation

**Acceptance Criteria:**
1.1. All Dashboard API routes are analyzed for service layer compliance
1.2. All Dashboard components are analyzed for proper API usage patterns
1.3. All database queries are identified and categorized
1.4. Business logic placement is validated
1.5. A compliance report is generated with specific violations

### 2. As a Development Team Lead

**I want** clear remediation steps for Dashboard violations  
**So that** developers can refactor the Dashboard systematically  
**And** follow the AI Agent Safety Protocol to prevent new technical debt

**Acceptance Criteria:**
2.1. Each violation includes a "Before/After" code example
2.2. A DashboardService is designed with all required methods
2.3. Migration path follows the AI Agent Safety Protocol
2.4. Test requirements are specified for each refactoring
2.5. Schema types are extracted and documented

### 3. As a Quality Assurance Engineer

**I want** comprehensive testing requirements for Dashboard refactoring  
**So that** I can ensure no regressions are introduced  
**And** validate that all metrics and analytics remain accurate

**Acceptance Criteria:**
3.1. Integration tests are specified for each Dashboard API
3.2. Component tests are specified for each Dashboard widget
3.3. Manual testing checklist is provided
3.4. Performance benchmarks are established
3.5. Data accuracy validation steps are defined

## Scope

### In Scope

#### API Routes

- `/api/dashboard/stats` (GET) - Main dashboard statistics
- `/api/dashboard/revenue` (GET) - Revenue calculations
- Any other dashboard-related API routes

#### Components

- `components/dashboard/analytics-cards.tsx` - Performance metrics display
- `components/dashboard/revenue-overview-card.tsx` - Revenue widget
- `components/dashboard/scheduled-appointments-widget.tsx` - Appointments list
- `components/dashboard/active-queue-display.tsx` - Queue management
- `components/dashboard/imaging-queue-display.tsx` - Imaging queue
- `components/dashboard/dashboard-context.tsx` - State management
- `components/dashboard/dashboard-layout.tsx` - Layout wrapper
- `components/dashboard/header.tsx` - Dashboard header
- `components/dashboard/sidebar.tsx` - Navigation sidebar
- Any other dashboard components

#### Database Operations

- All Prisma queries in dashboard APIs
- Aggregation queries (count, sum, average)
- Date range filtering logic
- Multi-table joins and includes

#### Business Logic

- Revenue calculations (today, week, month)
- Analytics metrics (TAT, waiting time, processing time)
- Commission tracking
- Performance metrics calculations

### Out of Scope

- Non-dashboard API routes
- Non-dashboard components
- Frontend styling and UI/UX improvements
- Performance optimization (beyond architectural patterns)
- New feature development

## Violation Categories

### Category 1: Raw Database Aggregations (Critical)

**Pattern:** Complex aggregate queries in API routes
**Example:** Multiple `db.aggregate()`, `db.count()`, `db.findMany()` in route handler
**Risk:** High - Business logic scattered, hard to test, no caching strategy

### Category 2: Business Logic in Routes (High)

**Pattern:** Calculations, data transformations, date filtering in API handlers
**Example:** Revenue calculations, TAT calculations, time-based filtering
**Risk:** High - Logic duplication, inconsistent calculations, hard to maintain

### Category 3: Missing Service Layer (High)

**Pattern:** No DashboardService exists
**Example:** All dashboard logic in API routes
**Risk:** High - No single source of truth, can't reuse logic, hard to test

### Category 4: Component API Coupling (Medium)

**Pattern:** Components making direct fetch calls to APIs
**Example:** `fetch('/api/dashboard/stats')` in component
**Risk:** Medium - Acceptable pattern but should be documented

## Deliverables

### 1. Compliance Audit Report

**Location:** `.kiro/specs/dashboard-compliance-audit/design.md`

**Contents:**

- Executive Summary (compliance status)
- Detailed API Analysis (route-by-route)
- Component Analysis (component-by-component)
- Database Query Inventory (all queries documented)
- Business Logic Mapping (where logic lives)
- Violation Matrix (categorized by severity)
- DashboardService Design (complete service specification)
- Remediation Roadmap (step-by-step plan)

### 2. DashboardService Specification

**Format:** TypeScript interface and implementation plan

**Contents:**

- Service method signatures
- Input/output types (from Prisma schema)
- Business logic documentation
- Caching strategy
- Error handling approach
- Transaction requirements

### 3. Refactoring Examples

**Format:** Code snippets with before/after

**Contents:**

- API route refactoring (stats, revenue)
- Service method implementation
- Schema type extraction
- Validation schema creation
- Test examples (unit and integration)

### 4. Testing Strategy

**Format:** Test specifications and checklists

**Contents:**

- Integration tests for each API
- Unit tests for service methods
- Component tests for widgets
- Manual testing checklist
- Performance benchmarks
- Data accuracy validation

## Success Metrics

### Quantitative

- Dashboard APIs analyzed: 2/2 (100%)
- Dashboard components analyzed: 10+ (100%)
- Violations identified: All documented
- Service methods designed: Complete DashboardService
- Test coverage specified: >80% for refactored code
- Compliance rate: Target 100%

### Qualitative

- Clear categorization of violations
- Actionable remediation steps
- Alignment with AI Agent Safety Protocol
- Usable by development team
- Prevents new technical debt
- Maintains data accuracy

## Constraints

### Technical

- Must preserve exact calculation logic
- Must maintain data accuracy
- Must reference Prisma schema for types
- Must follow ADR-001 requirements
- Must use AI Agent Safety Protocol

### Process

- No code changes during audit phase
- Must write tests BEFORE refactoring
- Must document current behavior first
- Must extract schema types first
- Must follow incremental refactoring approach

## Assumptions

1. DashboardService will be created in `packages/services/src/diagnostic`
2. All calculations must remain identical after refactoring
3. Performance must not degrade
4. Existing functionality must be preserved
5. AI Agent Safety Protocol will be followed strictly

## Dependencies

### Documentation

- `documentation/Platform_Standards.md`
- `documentation/technical-debt/ADR-001-service-layer-pattern.md`
- `.kiro/specs/diagnostic-center-api-service-layer-audit/AI_AGENT_SAFETY_PROTOCOL.md`
- `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md`

### Code

- `apps/diagnostic-center/app/api/dashboard/**/*.ts` (API routes)
- `apps/diagnostic-center/components/dashboard/**/*.tsx` (Components)
- `packages/database/prisma/schema.prisma` (Schema reference)
- `packages/services/src/diagnostic/**/*.ts` (Service layer)

### Tools

- Prisma schema analysis
- TypeScript type extraction
- Test framework (Vitest)
- Integration test utilities

## Risk Assessment

### High Risk Areas

- **Revenue Calculations**: Financial data must be 100% accurate
- **Analytics Metrics**: TAT, waiting time calculations are critical KPIs
- **Commission Tracking**: Affects provider payments
- **Performance**: Dashboard must load quickly (<2 seconds)

### Medium Risk Areas

- Component refactoring (lower risk, isolated changes)
- Date filtering logic (well-tested patterns)
- Queue displays (read-only operations)

### Low Risk Areas

- Layout components (no business logic)
- Navigation components (no data operations)

## Remediation Approach

### Phase 1: Audit & Documentation (Week 1)

1. Analyze all Dashboard APIs
2. Analyze all Dashboard components
3. Document current behavior
4. Extract schema types
5. Design DashboardService

### Phase 2: Service Creation (Week 1-2)

1. Create DashboardService
2. Implement all methods
3. Write unit tests
4. Validate calculations

### Phase 3: API Refactoring (Week 2)

1. Write integration tests (current behavior)
2. Refactor `/api/dashboard/stats`
3. Refactor `/api/dashboard/revenue`
4. Verify tests pass
5. Manual validation

### Phase 4: Validation & Deployment (Week 2)

1. Performance testing
2. Data accuracy validation
3. Manual testing checklist
4. Staging deployment
5. Production deployment

**Total Estimated Effort:** 40-60 hours (1-1.5 weeks for 1 developer)

## Next Steps

After this audit is complete:

1. Review findings with development team
2. Approve DashboardService design
3. Create implementation tasks
4. Begin Phase 2 (Service Creation)
5. Follow AI Agent Safety Protocol for all refactoring

---

**Document Status:** Draft  
**Created:** 2026-01-23  
**Owner:** Platform Architecture Team  
**Reviewers:** Development Team, QA Team
