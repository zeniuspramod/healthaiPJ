# Requirements Document: Phase 4 Final API Refactoring

## Introduction

This specification defines the requirements for Phase 4 of the API refactoring initiative, which completes the refactoring work across the application. Building on the success of Phase 1 (13 APIs refactored), Phase 2 (18 APIs refactored), and Phase 3 (23 APIs refactored plus connection management), Phase 4 targets the remaining ~32 APIs that still contain raw database queries.

Phase 4 will refactor APIs across 9 domains:

1. Analytics & Reporting (2 APIs)
2. Capacity & Schedule Management (9 APIs)
3. Configuration & Integration (5 APIs)
4. Conversation & Communication (2 APIs)
5. Serviceable Areas & Geography (3 APIs)
6. Test Catalog Management (2 APIs)
7. User Management (4 APIs)
8. Purchase Orders (2 APIs)
9. WhatsApp Templates (3 APIs)

This phase follows the same proven patterns established in Phases 1-3: no behavior changes, strict API contract preservation, manual testing with the 10-step approval workflow, 100% template compliance, and proper connection management. Each domain will be completed with a checkpoint before proceeding to the next.

Upon completion of Phase 4, approximately 95% of the application's APIs will be refactored to use the service layer pattern, with only specialized webhook endpoints and simple utility APIs remaining.

## Glossary

- **API_Route**: A Next.js API route handler file that processes HTTP requests
- **Service_Layer**: Business logic layer that encapsulates database operations and domain logic
- **Raw_DB_Query**: Direct Prisma client calls within API route handlers
- **API_Contract**: The input/output interface of an API endpoint including request/response schemas
- **Template_Compliance**: Adherence to api-template.ts and service-template.ts structural patterns
- **Tenant_Context**: Diagnostic center isolation context retrieved via getDiagnosticTenantContext
- **Business_Logic**: Domain-specific rules and operations that define system behavior
- **Approval_Workflow**: 10-step manual review process for each API refactoring
- **Prisma_Client**: Database client instance used to execute queries against the database
- **Connection_Pool**: Set of reusable database connections managed by Prisma
- **getDiagnosticTenantContext**: Function that returns a tenant-specific Prisma client instance
- **Database_Transaction**: Atomic multi-step database operation using Prisma transactions
- **Prisma_Schema**: The source of truth for all database field definitions
- **AnalyticsService**: Service for analytics and reporting operations that requires creation
- **ScheduleService**: Service for schedule management operations that requires creation
- **CapacityService**: Existing service for capacity management that requires enhancement
- **ConfigService**: Service for tenant configuration operations that requires creation
- **IntegrationService**: Service for third-party integration management that requires creation
- **ConversationService**: Service for conversation management operations that requires creation
- **ServiceableAreaService**: Service for serviceable area operations that requires creation
- **TestCatalogService**: Service for test catalog operations that requires creation
- **UserManagementService**: Service for user management operations that requires creation
- **PurchaseOrderService**: Service for purchase order operations that requires creation
- **WhatsAppTemplateService**: Service for WhatsApp template operations that requires creation

## Requirements

### Requirement 1: Analytics & Reporting API Refactoring

**User Story:** As a developer, I want to refactor Analytics and Reporting APIs to use service layer methods, so that analytics operations are centralized and follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/analytics, THE System SHALL move all database queries to AnalyticsService methods
2. WHEN refactoring GET /api/dashboard/stats, THE System SHALL move dashboard statistics logic to AnalyticsService
3. WHEN implementing analytics filtering, THE System SHALL support all existing query parameters without behavior changes
4. WHEN implementing analytics operations, THE System SHALL use database transactions for multi-step changes
5. THE AnalyticsService SHALL use ONLY fields defined in the Prisma schema
6. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
7. THE System SHALL place all import statements at the beginning of files with no code between imports
8. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 2: Capacity & Schedule Management API Refactoring

**User Story:** As a developer, I want to refactor Capacity and Schedule Management APIs to use service layer methods, so that capacity block and schedule operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/capacity, THE System SHALL move all database queries to CapacityService methods
2. WHEN refactoring POST /api/capacity, THE System SHALL move capacity creation logic to CapacityService
3. WHEN refactoring GET /api/capacity/[id], THE System SHALL move single capacity retrieval logic to CapacityService
4. WHEN refactoring PUT /api/capacity/[id], THE System SHALL move capacity update logic to CapacityService
5. WHEN refactoring GET /api/capacity/blocks, THE System SHALL move capacity block queries to CapacityService
6. WHEN refactoring POST /api/capacity/breaks, THE System SHALL move break creation logic to CapacityService
7. WHEN refactoring GET /api/schedules, THE System SHALL move all database queries to ScheduleService methods
8. WHEN refactoring POST /api/schedules, THE System SHALL move schedule creation logic to ScheduleService
9. WHEN refactoring GET /api/schedules/[id], THE System SHALL move single schedule retrieval logic to ScheduleService
10. WHEN implementing capacity and schedule filtering, THE System SHALL support all existing query parameters without behavior changes
11. WHEN implementing capacity and schedule operations, THE System SHALL use database transactions for multi-step changes
12. THE CapacityService SHALL use ONLY fields defined in the Prisma schema
13. THE ScheduleService SHALL use ONLY fields defined in the Prisma schema
14. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
15. THE System SHALL place all import statements at the beginning of files with no code between imports
16. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 3: Configuration & Integration API Refactoring

**User Story:** As a developer, I want to refactor Configuration and Integration APIs to use service layer methods, so that tenant configuration and third-party integration operations are properly centralized.

#### Acceptance Criteria

1. WHEN refactoring GET /api/config, THE System SHALL move all database queries to ConfigService methods
2. WHEN refactoring PUT /api/config, THE System SHALL move configuration update logic to ConfigService
3. WHEN refactoring GET /api/integrations, THE System SHALL move all database queries to IntegrationService methods
4. WHEN refactoring POST /api/integrations, THE System SHALL move integration creation logic to IntegrationService
5. WHEN refactoring GET /api/integrations/[id], THE System SHALL move single integration retrieval logic to IntegrationService
6. WHEN implementing configuration filtering, THE System SHALL support all existing query parameters without behavior changes
7. WHEN implementing configuration operations, THE System SHALL use database transactions for multi-step changes
8. THE ConfigService SHALL use ONLY fields defined in the Prisma schema
9. THE IntegrationService SHALL use ONLY fields defined in the Prisma schema
10. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
11. THE System SHALL place all import statements at the beginning of files with no code between imports
12. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 4: Conversation & Communication API Refactoring

**User Story:** As a developer, I want to refactor Conversation APIs to use service layer methods, so that conversation management operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/conversations, THE System SHALL move all database queries to ConversationService methods
2. WHEN refactoring POST /api/conversations, THE System SHALL move conversation creation logic to ConversationService
3. WHEN implementing conversation filtering, THE System SHALL support all existing query parameters without behavior changes
4. WHEN implementing conversation operations, THE System SHALL use database transactions for multi-step changes
5. THE ConversationService SHALL use ONLY fields defined in the Prisma schema
6. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
7. THE System SHALL place all import statements at the beginning of files with no code between imports
8. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 5: Serviceable Areas & Geography API Refactoring

**User Story:** As a developer, I want to refactor Serviceable Areas APIs to use service layer methods, so that geographic coverage operations are properly centralized.

#### Acceptance Criteria

1. WHEN refactoring GET /api/serviceable-areas, THE System SHALL move all database queries to ServiceableAreaService methods
2. WHEN refactoring POST /api/serviceable-areas, THE System SHALL move serviceable area creation logic to ServiceableAreaService
3. WHEN refactoring GET /api/serviceable-areas/[id], THE System SHALL move single serviceable area retrieval logic to ServiceableAreaService
4. WHEN implementing serviceable area filtering, THE System SHALL support all existing query parameters without behavior changes
5. WHEN implementing serviceable area operations, THE System SHALL use database transactions for multi-step changes
6. THE ServiceableAreaService SHALL use ONLY fields defined in the Prisma schema
7. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
8. THE System SHALL place all import statements at the beginning of files with no code between imports
9. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 6: Test Catalog Management API Refactoring

**User Story:** As a developer, I want to refactor Test Catalog APIs to use service layer methods, so that test catalog operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/tests, THE System SHALL move all database queries to TestCatalogService methods
2. WHEN refactoring POST /api/tests, THE System SHALL move test creation logic to TestCatalogService
3. WHEN implementing test catalog filtering, THE System SHALL support all existing query parameters without behavior changes
4. WHEN implementing test catalog operations, THE System SHALL use database transactions for multi-step changes
5. THE TestCatalogService SHALL use ONLY fields defined in the Prisma schema
6. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
7. THE System SHALL place all import statements at the beginning of files with no code between imports
8. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 7: User Management API Refactoring

**User Story:** As a developer, I want to refactor User Management APIs to use service layer methods, so that user CRUD operations are properly centralized.

#### Acceptance Criteria

1. WHEN refactoring GET /api/users, THE System SHALL move all database queries to UserManagementService methods
2. WHEN refactoring POST /api/users, THE System SHALL move user creation logic to UserManagementService
3. WHEN refactoring GET /api/users/[id], THE System SHALL move single user retrieval logic to UserManagementService
4. WHEN refactoring PUT /api/users/[id], THE System SHALL move user update logic to UserManagementService
5. WHEN implementing user filtering, THE System SHALL support all existing query parameters without behavior changes
6. WHEN implementing user operations, THE System SHALL use database transactions for multi-step changes
7. THE UserManagementService SHALL use ONLY fields defined in the Prisma schema
8. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
9. THE System SHALL place all import statements at the beginning of files with no code between imports
10. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 8: Purchase Order API Refactoring

**User Story:** As a developer, I want to refactor Purchase Order APIs to use service layer methods, so that purchase order operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/purchase-orders, THE System SHALL move all database queries to PurchaseOrderService methods
2. WHEN refactoring POST /api/purchase-orders, THE System SHALL move purchase order creation logic to PurchaseOrderService
3. WHEN implementing purchase order filtering, THE System SHALL support all existing query parameters without behavior changes
4. WHEN implementing purchase order operations, THE System SHALL use database transactions for multi-step changes
5. THE PurchaseOrderService SHALL use ONLY fields defined in the Prisma schema
6. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
7. THE System SHALL place all import statements at the beginning of files with no code between imports
8. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 9: WhatsApp Template API Refactoring

**User Story:** As a developer, I want to refactor WhatsApp Template APIs to use service layer methods, so that template management operations are properly centralized.

#### Acceptance Criteria

1. WHEN refactoring GET /api/whatsapp-templates, THE System SHALL move all database queries to WhatsAppTemplateService methods
2. WHEN refactoring POST /api/whatsapp-templates, THE System SHALL move template creation logic to WhatsAppTemplateService
3. WHEN refactoring GET /api/whatsapp-templates/[id], THE System SHALL move single template retrieval logic to WhatsAppTemplateService
4. WHEN implementing template filtering, THE System SHALL support all existing query parameters without behavior changes
5. WHEN implementing template operations, THE System SHALL use database transactions for multi-step changes
6. THE WhatsAppTemplateService SHALL use ONLY fields defined in the Prisma schema
7. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
8. THE System SHALL place all import statements at the beginning of files with no code between imports
9. THE System SHALL use exactly one Prisma_Client instance per request

### Requirement 10: API Contract Preservation

**User Story:** As a system integrator, I want all refactored APIs to maintain their exact contracts, so that existing clients continue to function without modifications.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve the exact request schema including all parameters
2. WHEN refactoring any API, THE System SHALL preserve the exact response schema including all fields
3. WHEN refactoring any API, THE System SHALL preserve all HTTP status codes for success and error cases
4. WHEN refactoring any API, THE System SHALL preserve all error message formats
5. WHEN refactoring any API, THE System SHALL preserve all query parameter behaviors
6. THE System SHALL maintain backward compatibility with all existing API clients

### Requirement 11: Template Compliance

**User Story:** As a developer, I want all refactored code to follow established templates, so that the codebase maintains consistency and readability.

#### Acceptance Criteria

1. THE System SHALL structure all API routes according to api-template.ts patterns
2. THE System SHALL structure all service methods according to service-template.ts patterns
3. WHEN implementing API routes, THE System SHALL follow the template's error handling patterns
4. WHEN implementing service methods, THE System SHALL follow the template's transaction patterns
5. WHEN implementing any code, THE System SHALL use TypeScript types consistently with templates
6. THE System SHALL achieve 100% template compliance across all refactored code
7. THE System SHALL place all import statements at the beginning of files
8. THE System SHALL NOT include any code or initialization between import statements

### Requirement 12: Database Query Elimination

**User Story:** As a developer, I want to eliminate all raw database queries from API routes, so that business logic is properly separated from HTTP handling.

#### Acceptance Criteria

1. WHEN refactoring is complete, THE System SHALL contain zero Prisma client calls in API route files
2. WHEN refactoring is complete, THE System SHALL contain all database operations within service layer methods
3. THE System SHALL move all database queries to appropriate service methods
4. THE System SHALL move all database transactions to appropriate service methods
5. WHEN implementing service methods, THE System SHALL encapsulate all data access logic

### Requirement 13: Business Logic Preservation

**User Story:** As a product owner, I want all existing business logic preserved exactly, so that system behavior remains unchanged after refactoring.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve all validation rules
2. WHEN refactoring any API, THE System SHALL preserve all authorization checks
3. WHEN refactoring any API, THE System SHALL preserve all data transformation logic
4. WHEN refactoring any API, THE System SHALL preserve all conditional logic
5. WHEN refactoring any API, THE System SHALL preserve all error handling behavior
6. THE System SHALL maintain identical behavior for all edge cases

### Requirement 14: Service Creation Strategy

**User Story:** As a developer, I want to create new services for new domains or enhance existing services, so that we build on established patterns and avoid duplication.

#### Acceptance Criteria

1. WHEN refactoring analytics APIs, THE System SHALL create AnalyticsService
2. WHEN refactoring capacity APIs, THE System SHALL enhance existing CapacityService
3. WHEN refactoring schedule APIs, THE System SHALL create ScheduleService
4. WHEN refactoring configuration APIs, THE System SHALL create ConfigService
5. WHEN refactoring integration APIs, THE System SHALL create IntegrationService
6. WHEN refactoring conversation APIs, THE System SHALL create ConversationService
7. WHEN refactoring serviceable area APIs, THE System SHALL create ServiceableAreaService
8. WHEN refactoring test catalog APIs, THE System SHALL create TestCatalogService
9. WHEN refactoring user management APIs, THE System SHALL create UserManagementService
10. WHEN refactoring purchase order APIs, THE System SHALL create PurchaseOrderService
11. WHEN refactoring WhatsApp template APIs, THE System SHALL create WhatsAppTemplateService
12. THE System SHALL NOT create new service classes when existing services cover the domain
13. WHEN enhancing services, THE System SHALL maintain consistency with existing service methods
14. WHEN enhancing services, THE System SHALL follow the same patterns as existing methods

### Requirement 15: Approval Workflow Compliance

**User Story:** As a project manager, I want each API refactoring to follow the 10-step approval workflow, so that changes are reviewed and validated before proceeding.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL follow all 10 steps of the approval workflow
2. WHEN completing each workflow step, THE System SHALL wait for explicit user approval
3. WHEN user requests changes, THE System SHALL incorporate feedback before proceeding
4. THE System SHALL NOT skip any workflow steps
5. THE System SHALL NOT proceed without explicit approval at each checkpoint
6. WHEN completing a domain, THE System SHALL include a checkpoint for user review

### Requirement 16: Manual Testing Protocol

**User Story:** As a quality assurance engineer, I want to manually test each refactored API, so that I can verify behavior preservation without automated test dependencies.

#### Acceptance Criteria

1. WHEN refactoring is complete for an API, THE System SHALL provide manual testing instructions
2. WHEN providing testing instructions, THE System SHALL include example requests for all endpoints
3. WHEN providing testing instructions, THE System SHALL include expected responses
4. WHEN providing testing instructions, THE System SHALL include edge case scenarios
5. THE System SHALL NOT create automated tests as part of this refactoring
6. THE System SHALL document all manual testing steps for user execution

### Requirement 17: Tenant Isolation

**User Story:** As a security engineer, I want all refactored APIs to maintain tenant isolation, so that diagnostic centers cannot access each other's data.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL retrieve tenant context using getDiagnosticTenantContext
2. WHEN querying data, THE System SHALL filter by tenant context
3. WHEN creating data, THE System SHALL associate records with tenant context
4. WHEN updating data, THE System SHALL verify tenant ownership
5. WHEN deleting data, THE System SHALL verify tenant ownership
6. THE System SHALL maintain tenant isolation for all database operations

### Requirement 18: Prisma Schema Compliance

**User Story:** As a database administrator, I want all code to use only fields defined in the Prisma schema, so that we avoid runtime errors from undefined fields.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL reference ONLY fields from Prisma schema
2. WHEN implementing any API route, THE System SHALL reference ONLY fields from Prisma schema
3. THE System SHALL NOT use fields that do not exist in the schema
4. THE System SHALL NOT assume field existence without schema verification
5. WHEN uncertain about fields, THE System SHALL check the Prisma schema before implementation

### Requirement 19: Transaction Management

**User Story:** As a developer, I want multi-step operations to use database transactions, so that data consistency is maintained even when errors occur.

#### Acceptance Criteria

1. WHEN implementing operations with multiple database writes, THE System SHALL use Prisma transactions
2. WHEN a transaction step fails, THE System SHALL roll back all changes
3. WHEN a transaction completes, THE System SHALL commit all changes atomically
4. THE System SHALL use transactions for analytics operations with related records
5. THE System SHALL use transactions for capacity operations with related records
6. THE System SHALL use transactions for schedule operations with related records
7. THE System SHALL use transactions for configuration operations with related records
8. THE System SHALL use transactions for integration operations with related records
9. THE System SHALL use transactions for conversation operations with related records
10. THE System SHALL use transactions for serviceable area operations with related records
11. THE System SHALL use transactions for test catalog operations with related records
12. THE System SHALL use transactions for user management operations with related records
13. THE System SHALL use transactions for purchase order operations with related records
14. THE System SHALL use transactions for WhatsApp template operations with related records

### Requirement 20: Incremental Domain Completion

**User Story:** As a project manager, I want refactoring to proceed domain by domain with checkpoints, so that we can validate progress and adjust course if needed.

#### Acceptance Criteria

1. WHEN completing Analytics & Reporting domain, THE System SHALL include a checkpoint for review
2. WHEN completing Capacity & Schedule Management domain, THE System SHALL include a checkpoint for review
3. WHEN completing Configuration & Integration domain, THE System SHALL include a checkpoint for review
4. WHEN completing Conversation & Communication domain, THE System SHALL include a checkpoint for review
5. WHEN completing Serviceable Areas & Geography domain, THE System SHALL include a checkpoint for review
6. WHEN completing Test Catalog Management domain, THE System SHALL include a checkpoint for review
7. WHEN completing User Management domain, THE System SHALL include a checkpoint for review
8. WHEN completing Purchase Orders domain, THE System SHALL include a checkpoint for review
9. WHEN completing WhatsApp Templates domain, THE System SHALL include a checkpoint for review
10. THE System SHALL NOT proceed to next domain without checkpoint approval
11. WHEN user identifies issues at checkpoint, THE System SHALL address them before proceeding
12. THE System SHALL complete all APIs in a domain before moving to the next domain

### Requirement 21: Connection Management Compliance

**User Story:** As a system administrator, I want all refactored APIs to follow proper connection management patterns, so that we avoid connection leaks and maintain system stability.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL use exactly one Prisma_Client instance per request
2. WHEN getDiagnosticTenantContext is called, THE System SHALL return a cached client instance for the same tenant within a request
3. WHEN a service method completes, THE System SHALL ensure all database connections are properly released
4. WHEN a service method encounters an error, THE System SHALL release all acquired connections before throwing
5. THE System SHALL NOT create multiple Prisma_Client instances per request
6. THE System SHALL NOT create new Prisma_Client instances directly in services
7. THE Service_Layer SHALL call getDiagnosticTenantContext exactly once per request
8. THE Service_Layer SHALL pass the Prisma_Client instance to all database operations

### Requirement 22: Performance and Response Time

**User Story:** As an end user, I want API response times to remain fast after refactoring, so that application performance is not degraded.

#### Acceptance Criteria

1. WHEN any refactored API is called, THE System SHALL respond within 200 milliseconds under normal load
2. WHEN connection acquisition occurs, THE System SHALL complete within 100 milliseconds
3. THE System SHALL maintain response time performance equivalent to or better than pre-refactoring
4. WHEN connection pool is under high utilization, THE System SHALL maintain acceptable response times
5. THE System SHALL implement query optimization to minimize database round trips

### Requirement 23: Testing and Validation

**User Story:** As a quality assurance engineer, I want comprehensive testing for refactored APIs, so that issues are caught before production deployment.

#### Acceptance Criteria

1. WHEN an API is refactored, THE System SHALL pass all existing manual test cases
2. THE System SHALL demonstrate proper connection management with zero leaked connections
3. THE System SHALL pass all domain checkpoint validations before proceeding to the next domain
4. WHEN stress testing is performed, THE System SHALL not produce "too many connections" errors
5. THE System SHALL maintain connection pool utilization below 80% under normal load
