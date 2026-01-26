# Requirements Document: Phase 3 API Refactoring and Connection Management

## Introduction

This specification defines the requirements for Phase 3 of the API refactoring initiative. Building on Phase 1's success (13 APIs refactored across Results, Payments, and Notifications) and Phase 2's success (18 APIs refactored across Lab Orders, Patient Management, Imaging Orders, and Appointments), Phase 3 targets the next batch of critical APIs while addressing a critical database connection leak issue.

Phase 3 has two primary objectives:

1. Refactor 15-20 additional APIs across Lab Tests & Packages, Referring Providers & Vendors, Home Collection Management, and Queue Management domains
2. Resolve the "too many database connections" error by implementing comprehensive connection management, monitoring, and leak detection

The connection leak issue stems from improper Prisma client management, unclosed connection pools, and potential multiple connection instantiations per request. This phase will audit all service methods, implement connection pool monitoring, and establish proper connection lifecycle management patterns while maintaining the same refactoring standards established in Phase 1 and Phase 2.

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
- **Connection_Leak**: Failure to properly release database connections after use
- **Connection_Lifecycle**: The creation, usage, and cleanup phases of a database connection
- **Pool_Utilization**: Percentage of available connections currently in use
- **getDiagnosticTenantContext**: Function that returns a tenant-specific Prisma client instance
- **Connection_Health_Check**: Endpoint that reports connection pool status and metrics
- **Database_Transaction**: Atomic multi-step database operation using Prisma transactions
- **Prisma_Schema**: The source of truth for all database field definitions
- **LabTestService**: Service for lab test operations that requires creation or enhancement
- **PackageService**: Service for package operations that requires creation or enhancement
- **ImagingServiceManagement**: Service for imaging services catalog management that requires creation or enhancement
- **ReferringProviderService**: Service for referring provider operations that requires creation or enhancement
- **VendorService**: Existing service for vendor operations that requires verification
- **HomeCollectionService**: Service for home collection operations that requires creation or enhancement
- **QueueService**: Service for queue management operations that requires creation or enhancement

## Requirements

### Requirement 1: Imaging Services Management API Refactoring

**User Story:** As a developer, I want to refactor Imaging Services Management APIs to use service layer methods, so that imaging service catalog operations are centralized and follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/imaging-services, THE System SHALL move all database queries to ImagingServiceManagement methods
2. WHEN refactoring GET /api/imaging-services/[id], THE System SHALL move single imaging service retrieval logic to ImagingServiceManagement
3. WHEN refactoring POST /api/imaging-services, THE System SHALL move imaging service creation logic to ImagingServiceManagement
4. WHEN refactoring PUT /api/imaging-services/[id], THE System SHALL move imaging service update logic to ImagingServiceManagement
5. WHEN implementing list filtering, THE System SHALL support all existing query parameters without behavior changes
6. WHEN implementing operations, THE System SHALL use database transactions for multi-step changes
7. THE ImagingServiceManagement SHALL use ONLY fields defined in the Prisma schema
8. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
9. THE System SHALL place all import statements at the beginning of files with no code between imports

### Requirement 2: Lab Tests & Packages API Refactoring

**User Story:** As a developer, I want to refactor Lab Tests and Packages APIs to use service layer methods, so that all database operations are centralized and the codebase follows consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/lab-tests, THE System SHALL move all database queries to LabTestService methods
2. WHEN refactoring GET /api/lab-tests/[id], THE System SHALL move single lab test retrieval logic to LabTestService
3. WHEN refactoring POST /api/lab-tests, THE System SHALL move lab test creation logic to LabTestService
4. WHEN refactoring PUT /api/lab-tests/[id], THE System SHALL move lab test update logic to LabTestService
5. WHEN refactoring GET /api/packages, THE System SHALL move all database queries to PackageService methods
6. WHEN refactoring POST /api/packages, THE System SHALL move package creation logic to PackageService
7. WHEN implementing list filtering, THE System SHALL support all existing query parameters without behavior changes
8. WHEN implementing operations, THE System SHALL use database transactions for multi-step changes
9. THE LabTestService SHALL use ONLY fields defined in the Prisma schema
10. THE PackageService SHALL use ONLY fields defined in the Prisma schema
11. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
12. THE System SHALL place all import statements at the beginning of files with no code between imports

### Requirement 3: Referring Providers & Vendors API Refactoring

**User Story:** As a developer, I want to refactor Referring Providers and Vendors APIs to use service layer methods, so that all provider management operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/referring-providers, THE System SHALL move all database queries to ReferringProviderService methods
2. WHEN refactoring POST /api/referring-providers, THE System SHALL move provider creation logic to ReferringProviderService
3. WHEN refactoring PUT /api/referring-providers/[id], THE System SHALL move provider update logic to ReferringProviderService
4. WHEN verifying GET /api/vendors, THE System SHALL confirm existing service layer implementation follows template patterns
5. WHEN verifying POST /api/vendors, THE System SHALL confirm existing service layer implementation follows template patterns
6. WHEN implementing provider filtering, THE System SHALL support all existing filter parameters without behavior changes
7. WHEN implementing provider operations, THE System SHALL use database transactions for multi-step changes
8. THE ReferringProviderService SHALL use ONLY fields defined in the Prisma schema
9. THE VendorService SHALL use ONLY fields defined in the Prisma schema
10. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
11. THE System SHALL place all import statements at the beginning of files with no code between imports

### Requirement 4: Home Collection Management API Refactoring

**User Story:** As a developer, I want to refactor Home Collection APIs to use service layer methods, so that phlebotomist assignment and sample collection operations are properly centralized.

#### Acceptance Criteria

1. WHEN refactoring GET /api/home-collection/appointments, THE System SHALL move all database queries to HomeCollectionService methods
2. WHEN refactoring POST /api/home-collection/assign-phlebotomist, THE System SHALL move phlebotomist assignment logic to HomeCollectionService
3. WHEN refactoring GET /api/home-collection/routes, THE System SHALL move route calculation logic to HomeCollectionService
4. WHEN refactoring POST /api/home-collection/samples, THE System SHALL move sample collection logic to HomeCollectionService
5. WHEN refactoring GET /api/home-collection/metrics, THE System SHALL move metrics calculation logic to HomeCollectionService
6. WHEN implementing home collection filtering, THE System SHALL support all existing filter parameters without behavior changes
7. WHEN implementing home collection operations, THE System SHALL use database transactions for multi-step changes
8. THE HomeCollectionService SHALL use ONLY fields defined in the Prisma schema
9. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
10. THE System SHALL maintain backward compatibility with existing home collection workflows
11. THE System SHALL place all import statements at the beginning of files with no code between imports

### Requirement 5: Queue Management API Refactoring

**User Story:** As a developer, I want to refactor Queue Management APIs to use service layer methods, so that patient queue operations follow consistent patterns.

#### Acceptance Criteria

1. WHEN refactoring GET /api/queue/active, THE System SHALL move all database queries to QueueService methods
2. WHEN refactoring POST /api/queue/register, THE System SHALL move patient registration logic to QueueService
3. WHEN refactoring POST /api/queue/collect, THE System SHALL move sample collection logic to QueueService
4. WHEN refactoring GET /api/imaging-queue, THE System SHALL move imaging queue queries to QueueService methods
5. WHEN implementing queue filtering, THE System SHALL support all existing filter parameters without behavior changes
6. WHEN implementing queue operations, THE System SHALL use database transactions for multi-step changes
7. THE QueueService SHALL use ONLY fields defined in the Prisma schema
8. THE refactored APIs SHALL maintain tenant isolation using getDiagnosticTenantContext
9. THE System SHALL ensure queue operations maintain data consistency
10. THE System SHALL place all import statements at the beginning of files with no code between imports

### Requirement 6: API Contract Preservation

**User Story:** As a system integrator, I want all refactored APIs to maintain their exact contracts, so that existing clients continue to function without modifications.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve the exact request schema including all parameters
2. WHEN refactoring any API, THE System SHALL preserve the exact response schema including all fields
3. WHEN refactoring any API, THE System SHALL preserve all HTTP status codes for success and error cases
4. WHEN refactoring any API, THE System SHALL preserve all error message formats
5. WHEN refactoring any API, THE System SHALL preserve all query parameter behaviors
6. THE System SHALL maintain backward compatibility with all existing API clients

### Requirement 7: Template Compliance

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

### Requirement 8: Database Query Elimination

**User Story:** As a developer, I want to eliminate all raw database queries from API routes, so that business logic is properly separated from HTTP handling.

#### Acceptance Criteria

1. WHEN refactoring is complete, THE System SHALL contain zero Prisma client calls in API route files
2. WHEN refactoring is complete, THE System SHALL contain all database operations within service layer methods
3. THE System SHALL move all database queries to appropriate service methods
4. THE System SHALL move all database transactions to appropriate service methods
5. WHEN implementing service methods, THE System SHALL encapsulate all data access logic

### Requirement 9: Business Logic Preservation

**User Story:** As a product owner, I want all existing business logic preserved exactly, so that system behavior remains unchanged after refactoring.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL preserve all validation rules
2. WHEN refactoring any API, THE System SHALL preserve all authorization checks
3. WHEN refactoring any API, THE System SHALL preserve all data transformation logic
4. WHEN refactoring any API, THE System SHALL preserve all conditional logic
5. WHEN refactoring any API, THE System SHALL preserve all error handling behavior
6. THE System SHALL maintain identical behavior for all edge cases

### Requirement 10: Service Enhancement Strategy

**User Story:** As a developer, I want to create new services for new domains or enhance existing services, so that we build on established patterns and avoid duplication.

#### Acceptance Criteria

1. WHEN refactoring imaging services APIs, THE System SHALL create ImagingServiceManagement or enhance existing service if it exists
2. WHEN refactoring lab test APIs, THE System SHALL create LabTestService or enhance existing service if it exists
3. WHEN refactoring package APIs, THE System SHALL create PackageService or enhance existing service if it exists
4. WHEN refactoring referring provider APIs, THE System SHALL create ReferringProviderService or enhance existing service if it exists
5. WHEN refactoring vendor APIs, THE System SHALL verify and enhance existing VendorService
6. WHEN refactoring home collection APIs, THE System SHALL create HomeCollectionService or enhance existing service if it exists
7. WHEN refactoring queue APIs, THE System SHALL create QueueService or enhance existing service if it exists
8. THE System SHALL NOT create new service classes when existing services cover the domain
9. WHEN enhancing services, THE System SHALL maintain consistency with existing service methods
10. WHEN enhancing services, THE System SHALL follow the same patterns as existing methods

### Requirement 11: Approval Workflow Compliance

**User Story:** As a project manager, I want each API refactoring to follow the 10-step approval workflow, so that changes are reviewed and validated before proceeding.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL follow all 10 steps of the approval workflow
2. WHEN completing each workflow step, THE System SHALL wait for explicit user approval
3. WHEN user requests changes, THE System SHALL incorporate feedback before proceeding
4. THE System SHALL NOT skip any workflow steps
5. THE System SHALL NOT proceed without explicit approval at each checkpoint
6. WHEN completing a domain, THE System SHALL include a checkpoint for user review

### Requirement 12: Manual Testing Protocol

**User Story:** As a quality assurance engineer, I want to manually test each refactored API, so that I can verify behavior preservation without automated test dependencies.

#### Acceptance Criteria

1. WHEN refactoring is complete for an API, THE System SHALL provide manual testing instructions
2. WHEN providing testing instructions, THE System SHALL include example requests for all endpoints
3. WHEN providing testing instructions, THE System SHALL include expected responses
4. WHEN providing testing instructions, THE System SHALL include edge case scenarios
5. THE System SHALL NOT create automated tests as part of this refactoring
6. THE System SHALL document all manual testing steps for user execution

### Requirement 13: Tenant Isolation

**User Story:** As a security engineer, I want all refactored APIs to maintain tenant isolation, so that diagnostic centers cannot access each other's data.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL retrieve tenant context using getDiagnosticTenantContext
2. WHEN querying data, THE System SHALL filter by tenant context
3. WHEN creating data, THE System SHALL associate records with tenant context
4. WHEN updating data, THE System SHALL verify tenant ownership
5. WHEN deleting data, THE System SHALL verify tenant ownership
6. THE System SHALL maintain tenant isolation for all database operations

### Requirement 14: Prisma Schema Compliance

**User Story:** As a database administrator, I want all code to use only fields defined in the Prisma schema, so that we avoid runtime errors from undefined fields.

#### Acceptance Criteria

1. WHEN implementing any service method, THE System SHALL reference ONLY fields from Prisma schema
2. WHEN implementing any API route, THE System SHALL reference ONLY fields from Prisma schema
3. THE System SHALL NOT use fields that do not exist in the schema
4. THE System SHALL NOT assume field existence without schema verification
5. WHEN uncertain about fields, THE System SHALL check the Prisma schema before implementation

### Requirement 15: Transaction Management

**User Story:** As a developer, I want multi-step operations to use database transactions, so that data consistency is maintained even when errors occur.

#### Acceptance Criteria

1. WHEN implementing operations with multiple database writes, THE System SHALL use Prisma transactions
2. WHEN a transaction step fails, THE System SHALL roll back all changes
3. WHEN a transaction completes, THE System SHALL commit all changes atomically
4. THE System SHALL use transactions for imaging service creation with related records
5. THE System SHALL use transactions for lab test creation with related records
6. THE System SHALL use transactions for package creation with related records
7. THE System SHALL use transactions for provider updates with related records
8. THE System SHALL use transactions for home collection operations with related records
9. THE System SHALL use transactions for queue operations with related records

### Requirement 16: Incremental Domain Completion

**User Story:** As a project manager, I want refactoring to proceed domain by domain with checkpoints, so that we can validate progress and adjust course if needed.

#### Acceptance Criteria

1. WHEN completing Connection Management domain, THE System SHALL include a checkpoint for review and MUST complete before API refactoring
2. WHEN completing Imaging Services Management domain, THE System SHALL include a checkpoint for review
3. WHEN completing Lab Tests & Packages domain, THE System SHALL include a checkpoint for review
4. WHEN completing Referring Providers & Vendors domain, THE System SHALL include a checkpoint for review
5. WHEN completing Home Collection Management domain, THE System SHALL include a checkpoint for review
6. WHEN completing Queue Management domain, THE System SHALL include a checkpoint for review
7. THE System SHALL NOT proceed to next domain without checkpoint approval
8. WHEN user identifies issues at checkpoint, THE System SHALL address them before proceeding
9. THE System SHALL complete all APIs in a domain before moving to the next domain

### Requirement 17: Connection Pool Audit and Leak Detection

**User Story:** As a system administrator, I want all service methods audited for proper connection usage, so that connection leaks can be identified and eliminated.

#### Acceptance Criteria

1. WHEN a service method is executed, THE System SHALL use exactly one Prisma_Client instance per request
2. WHEN getDiagnosticTenantContext is called, THE System SHALL return a cached client instance for the same tenant within a request
3. WHEN a service method completes, THE System SHALL ensure all database connections are properly released
4. WHEN a service method encounters an error, THE System SHALL release all acquired connections before throwing
5. THE System SHALL identify all locations where multiple Prisma_Client instances are created per request
6. THE System SHALL identify all unclosed database transactions
7. THE System SHALL audit all existing service methods for connection management issues

### Requirement 17: Connection Pool Configuration and Limits

**User Story:** As a system administrator, I want connection pool limits configured, so that the system cannot exhaust available database connections.

#### Acceptance Criteria

1. THE Prisma_Client SHALL be configured with a maximum of 10 connections per pool
2. THE Prisma_Client SHALL be configured with a connection timeout of 20 seconds
3. WHEN the connection pool reaches 80% utilization, THE System SHALL log a warning
4. WHEN the connection pool is exhausted, THE System SHALL return a descriptive error message
5. THE System SHALL automatically close idle connections after a configured timeout period
6. THE System SHALL implement connection pool limits that prevent "too many connections" errors
7. THE System SHALL use proper connection pooling mechanisms provided by Prisma
8. THE System SHALL NOT create multiple database connection pools for the same database

### Requirement 18: Connection Lifecycle Management

**User Story:** As a developer, I want proper connection lifecycle management patterns, so that connections are acquired, used, and released correctly.

#### Acceptance Criteria

1. WHEN an API request is received, THE System SHALL acquire a Prisma_Client instance through getDiagnosticTenantContext
2. WHEN multiple service methods are called in a request, THE System SHALL reuse the same Prisma_Client instance
3. WHEN a request completes successfully, THE System SHALL release all acquired connections
4. WHEN a request fails with an error, THE System SHALL release all acquired connections before responding
5. THE System SHALL prevent connection acquisition during connection pool exhaustion
6. THE System SHALL implement automatic retry logic for transient connection failures
7. THE Service_Layer SHALL call getDiagnosticTenantContext exactly once per request
8. THE Service_Layer SHALL pass the Prisma_Client instance to all database operations
9. THE Service_Layer SHALL NOT create new Prisma_Client instances directly

### Requirement 19: Connection Monitoring and Metrics

**User Story:** As a system administrator, I want real-time connection pool metrics, so that I can monitor connection health and detect leaks early.

#### Acceptance Criteria

1. THE System SHALL expose a connection health check endpoint at /api/health/connections
2. WHEN the health check endpoint is called, THE System SHALL return current connection count
3. WHEN the health check endpoint is called, THE System SHALL return connection pool utilization percentage
4. WHEN the health check endpoint is called, THE System SHALL return active connection details
5. THE System SHALL log connection acquisition and release events with timestamps
6. THE System SHALL track connection lifecycle duration for each request
7. WHEN a connection is held longer than 30 seconds, THE System SHALL log a warning

### Requirement 20: Connection Leak Detection and Alerting

**User Story:** As a system administrator, I want automatic connection leak detection, so that connection issues are identified before they cause outages.

#### Acceptance Criteria

1. WHEN connection pool utilization exceeds 80%, THE System SHALL emit a warning alert
2. WHEN connection pool utilization reaches 95%, THE System SHALL emit a critical alert
3. WHEN a connection is not released within 60 seconds, THE System SHALL log a potential leak
4. THE System SHALL track connection acquisition stack traces for leak debugging
5. THE System SHALL provide metrics showing connection pool trends over time
6. WHEN "too many connections" error occurs, THE System SHALL log all active connection details

### Requirement 21: Prisma Client Optimization

**User Story:** As a system administrator, I want Prisma client instantiation optimized, so that client creation overhead is minimized and connections are reused.

#### Acceptance Criteria

1. THE System SHALL implement a singleton pattern for Prisma_Client instantiation per tenant
2. THE System SHALL cache Prisma_Client instances for the duration of a request
3. THE System SHALL configure Prisma connection pool size based on expected load
4. THE System SHALL set appropriate connection timeout values to prevent hanging connections
5. WHEN a Prisma_Client is no longer needed, THE System SHALL properly dispose of it
6. THE System SHALL prevent multiple Prisma_Client instantiations for the same tenant in a single request

### Requirement 22: Error Handling and Recovery

**User Story:** As a system administrator, I want graceful error handling for connection failures, so that the system remains stable under adverse conditions.

#### Acceptance Criteria

1. WHEN connection pool is exhausted, THE System SHALL return HTTP 503 with a descriptive error message
2. WHEN connection timeout occurs, THE System SHALL retry the operation up to 3 times
3. WHEN a connection error occurs, THE System SHALL log the error with full context
4. WHEN a database is unavailable, THE System SHALL return a user-friendly error message
5. THE System SHALL implement circuit breaker pattern for repeated connection failures
6. WHEN connection recovery occurs, THE System SHALL log the recovery event

### Requirement 23: Performance and Response Time

**User Story:** As an end user, I want API response times to remain fast after refactoring, so that application performance is not degraded.

#### Acceptance Criteria

1. WHEN any refactored API is called, THE System SHALL respond within 200 milliseconds under normal load
2. WHEN connection acquisition occurs, THE System SHALL complete within 100 milliseconds
3. THE System SHALL maintain response time performance equivalent to or better than pre-refactoring
4. WHEN connection pool is under high utilization, THE System SHALL maintain acceptable response times
5. THE System SHALL implement query optimization to minimize database round trips

### Requirement 24: Testing and Validation

**User Story:** As a quality assurance engineer, I want comprehensive testing for refactored APIs and connection management, so that issues are caught before production deployment.

#### Acceptance Criteria

1. WHEN an API is refactored, THE System SHALL pass all existing manual test cases
2. WHEN connection management is implemented, THE System SHALL pass load testing with 100 concurrent requests
3. WHEN connection leak testing is performed, THE System SHALL show zero leaked connections
4. THE System SHALL demonstrate connection pool utilization remains below 80% under normal load
5. WHEN stress testing is performed, THE System SHALL not produce "too many connections" errors
6. THE System SHALL pass all domain checkpoint validations before proceeding to the next domain
