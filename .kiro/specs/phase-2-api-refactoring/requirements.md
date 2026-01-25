# Requirements Document: Phase 2 API Refactoring

## Introduction

This specification defines the requirements for Phase 2 of the API refactoring initiative. Building on Phase 1's success (13 APIs refactored across Results, Payments, and Notifications), Phase 2 targets the next batch of critical APIs that still contain raw database queries. The focus is on Lab Orders Management, Patient Management, Imaging Orders Management, and Appointments Management domains, refactoring 15-20 APIs to use the service layer pattern while maintaining complete backward compatibility and API contract integrity.

The inclusion of Imaging Orders is critical because appointments can be associated with either lab orders or imaging orders, making imaging order management essential for complete appointment functionality.

## Glossary

- **API_Route**: A Next.js API route handler file that processes HTTP requests
- **Service_Layer**: Business logic layer that encapsulates database operations and domain logic
- **Raw_DB_Query**: Direct Prisma client calls within API route handlers
- **API_Contract**: The input/output interface of an API endpoint including request/response schemas
- **Template_Compliance**: Adherence to api-template.ts and service-template.ts structural patterns
- **Tenant_Context**: Diagnostic center isolation context retrieved via getDiagnosticTenantContext
- **Business_Logic**: Domain-specific rules and operations that define system behavior
- **Approval_Workflow**: 10-step manual review process for each API refactoring
- **LabOrderService**: Existing service for lab order operations that requires enhancement
- **PatientService**: Existing service for patient operations that requires enhancement
- **ImagingOrderService**: Existing or new service for imaging order operations that requires creation or enhancement
- **UnifiedAppointmentService**: Existing service for appointment operations that requires enhancement
- **Database_Transaction**: Atomic multi-step database operation using Prisma transactions
- **Prisma_Schema**: The source of truth for all database field definitions

## Requirements

### Requirement 1: Lab Orders API Refactoring

**User Story:** As a developer, I want to refactor Lab Orders APIs to use LabOrderService, so that all database operations are centralized and the codebase follows consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/lab-orders, THE System SHALL move all database queries to LabOrderService methods
2. WHEN refactoring GET /api/lab-orders/[id], THE System SHALL move single order retrieval logic to LabOrderService
3. WHEN refactoring PATCH /api/lab-orders/[id]/update-tests, THE System SHALL move test update logic to LabOrderService
4. WHEN refactoring DELETE /api/lab-orders/[id], THE System SHALL move order cancellation logic to LabOrderService
5. WHEN implementing list filtering, THE System SHALL support all existing query parameters without behavior changes
6. WHEN implementing order operations, THE System SHALL use database transactions for multi-step changes
7. THE LabOrderService SHALL use ONLY fields defined in the Prisma schema
8. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext

### Requirement 2: Patient Management API Refactoring

**User Story:** As a developer, I want to refactor Patient Management APIs to use PatientService, so that patient data operations are centralized and follow service layer patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/patients, THE System SHALL move all database queries to PatientService methods
2. WHEN refactoring GET /api/patients/[id], THE System SHALL move single patient retrieval logic to PatientService
3. WHEN refactoring PUT /api/patients/[id], THE System SHALL move patient update logic to PatientService
4. WHEN implementing patient search, THE System SHALL support all existing search parameters without behavior changes
5. WHEN implementing patient operations, THE System SHALL use database transactions for multi-step changes
6. THE PatientService SHALL use ONLY fields defined in the Prisma schema
7. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext

### Requirement 3: Imaging Orders Management API Refactoring

**User Story:** As a developer, I want to refactor Imaging Orders APIs to use ImagingOrderService, so that imaging order operations are centralized and follow service layer patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/imaging-orders, THE System SHALL move all database queries to ImagingOrderService methods
2. WHEN refactoring GET /api/imaging-orders/[id], THE System SHALL move single imaging order retrieval logic to ImagingOrderService
3. WHEN refactoring POST /api/imaging-orders, THE System SHALL move imaging order creation logic to ImagingOrderService
4. WHEN refactoring PATCH /api/imaging-orders/[id], THE System SHALL move imaging order update logic to ImagingOrderService
5. WHEN refactoring DELETE /api/imaging-orders/[id], THE System SHALL move imaging order cancellation logic to ImagingOrderService
6. WHEN implementing imaging order filtering, THE System SHALL support all existing filter parameters without behavior changes
7. WHEN implementing imaging order operations, THE System SHALL use database transactions for multi-step changes
8. THE ImagingOrderService SHALL use ONLY fields defined in the Prisma schema
9. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext

### Requirement 4: Appointments Management API Refactoring

**User Story:** As a developer, I want to refactor Appointments APIs to use UnifiedAppointmentService, so that appointment operations are fully centralized and follow service layer patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/appointments, THE System SHALL move all database queries to UnifiedAppointmentService methods
2. WHEN refactoring GET /api/appointments/[id], THE System SHALL move single appointment retrieval logic to UnifiedAppointmentService
3. WHEN refactoring PUT /api/appointments/[id], THE System SHALL move appointment update logic to UnifiedAppointmentService
4. WHEN refactoring DELETE /api/appointments/[id], THE System SHALL move appointment cancellation logic to UnifiedAppointmentService
5. WHEN implementing appointment filtering, THE System SHALL support all existing filter parameters without behavior changes
6. WHEN implementing appointment operations, THE System SHALL use database transactions for multi-step changes
7. THE UnifiedAppointmentService SHALL use ONLY fields defined in the Prisma schema
8. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext

### Requirement 5: API Contract Preservation

**User Story:** As a system integrator, I want all refactored APIs to maintain their exact contracts, so that existing clients continue to function without modifications.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve the exact request schema including all parameters
2. WHEN refactoring any API, THE System SHALL preserve the exact response schema including all fields
3. WHEN refactoring any API, THE System SHALL preserve all HTTP status codes for success and error cases
4. WHEN refactoring any API, THE System SHALL preserve all error message formats
5. WHEN refactoring any API, THE System SHALL preserve all query parameter behaviors
6. THE System SHALL maintain backward compatibility with all existing API clients

### Requirement 6: Template Compliance

**User Story:** As a developer, I want all refactored code to follow established templates, so that the codebase maintains consistency and readability.

#### Acceptance Criteria

1. THE System SHALL structure all API routes according to api-template.ts patterns
2. THE System SHALL structure all service methods according to service-template.ts patterns
3. WHEN implementing API routes, THE System SHALL follow the template's error handling patterns
4. WHEN implementing service methods, THE System SHALL follow the template's transaction patterns
5. WHEN implementing any code, THE System SHALL use TypeScript types consistently with templates
6. THE System SHALL achieve 100% template compliance across all refactored code

### Requirement 7: Database Query Elimination

**User Story:** As a developer, I want to eliminate all raw database queries from API routes, so that business logic is properly separated from HTTP handling.

#### Acceptance Criteria

1. WHEN refactoring is complete, THE System SHALL contain zero Prisma client calls in API route files
2. WHEN refactoring is complete, THE System SHALL contain all database operations within service layer methods
3. THE System SHALL move all database queries to appropriate service methods
4. THE System SHALL move all database transactions to appropriate service methods
5. WHEN implementing service methods, THE System SHALL encapsulate all data access logic

### Requirement 8: Business Logic Preservation

**User Story:** As a product owner, I want all existing business logic preserved exactly, so that system behavior remains unchanged after refactoring.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve all validation rules
2. WHEN refactoring any API, THE System SHALL preserve all authorization checks
3. WHEN refactoring any API, THE System SHALL preserve all data transformation logic
4. WHEN refactoring any API, THE System SHALL preserve all conditional logic
5. WHEN refactoring any API, THE System SHALL preserve all error handling behavior
6. THE System SHALL maintain identical behavior for all edge cases

### Requirement 9: Service Enhancement Strategy

**User Story:** As a developer, I want to enhance existing services rather than create new ones, so that we build on established patterns and avoid duplication.

#### Acceptance Criteria

1. WHEN refactoring lab order APIs, THE System SHALL add methods to existing LabOrderService
2. WHEN refactoring patient APIs, THE System SHALL add methods to existing PatientService
3. WHEN refactoring imaging order APIs, THE System SHALL add methods to existing ImagingOrderService or create ImagingOrderService if it does not exist
4. WHEN refactoring appointment APIs, THE System SHALL add methods to existing UnifiedAppointmentService
5. THE System SHALL NOT create new service classes when existing services cover the domain
6. WHEN enhancing services, THE System SHALL maintain consistency with existing service methods
7. WHEN enhancing services, THE System SHALL follow the same patterns as existing methods

### Requirement 10: Approval Workflow Compliance

**User Story:** As a project manager, I want each API refactoring to follow the 10-step approval workflow, so that changes are reviewed and validated before proceeding.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL follow all 10 steps of the approval workflow
2. WHEN completing each workflow step, THE System SHALL wait for explicit user approval
3. WHEN user requests changes, THE System SHALL incorporate feedback before proceeding
4. THE System SHALL NOT skip any workflow steps
5. THE System SHALL NOT proceed without explicit approval at each checkpoint
6. WHEN completing a domain, THE System SHALL include a checkpoint for user review

### Requirement 11: Manual Testing Protocol

**User Story:** As a quality assurance engineer, I want to manually test each refactored API, so that I can verify behavior preservation without automated test dependencies.

#### Acceptance Criteria

1. WHEN refactoring is complete for an API, THE System SHALL provide manual testing instructions
2. WHEN providing testing instructions, THE System SHALL include example requests for all endpoints
3. WHEN providing testing instructions, THE System SHALL include expected responses
4. WHEN providing testing instructions, THE System SHALL include edge case scenarios
5. THE System SHALL NOT create automated tests as part of this refactoring
6. THE System SHALL document all manual testing steps for user execution

### Requirement 12: Tenant Isolation

**User Story:** As a security engineer, I want all refactored APIs to maintain tenant isolation, so that diagnostic centers cannot access each other's data.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL retrieve tenant context using getDiagnosticTenantContext
2. WHEN querying data, THE System SHALL filter by tenant context
3. WHEN creating data, THE System SHALL associate records with tenant context
4. WHEN updating data, THE System SHALL verify tenant ownership
5. WHEN deleting data, THE System SHALL verify tenant ownership
6. THE System SHALL maintain tenant isolation for all database operations

### Requirement 13: Prisma Schema Compliance

**User Story:** As a database administrator, I want all code to use only fields defined in the Prisma schema, so that we avoid runtime errors from undefined fields.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL reference ONLY fields from Prisma schema
2. WHEN implementing any API route, THE System SHALL reference ONLY fields from Prisma schema
3. THE System SHALL NOT use fields that do not exist in the schema
4. THE System SHALL NOT assume field existence without schema verification
5. WHEN uncertain about fields, THE System SHALL check the Prisma schema before implementation

### Requirement 14: Transaction Management

**User Story:** As a developer, I want multi-step operations to use database transactions, so that data consistency is maintained even when errors occur.

#### Acceptance Criteria

1. WHEN implementing operations with multiple database writes, THE System SHALL use Prisma transactions
2. WHEN a transaction step fails, THE System SHALL roll back all changes
3. WHEN a transaction completes, THE System SHALL commit all changes atomically
4. THE System SHALL use transactions for order creation with related records
5. THE System SHALL use transactions for imaging order creation with related records
6. THE System SHALL use transactions for patient updates with related records
7. THE System SHALL use transactions for appointment operations with related records

### Requirement 15: Incremental Domain Completion

**User Story:** As a project manager, I want refactoring to proceed domain by domain with checkpoints, so that we can validate progress and adjust course if needed.

#### Acceptance Criteria

1. WHEN completing Lab Orders domain, THE System SHALL include a checkpoint for review
2. WHEN completing Patient Management domain, THE System SHALL include a checkpoint for review
3. WHEN completing Imaging Orders domain, THE System SHALL include a checkpoint for review
4. WHEN completing Appointments domain, THE System SHALL include a checkpoint for review
5. THE System SHALL NOT proceed to next domain without checkpoint approval
6. WHEN user identifies issues at checkpoint, THE System SHALL address them before proceeding
7. THE System SHALL complete all APIs in a domain before moving to the next domain
