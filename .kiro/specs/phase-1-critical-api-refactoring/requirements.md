# Requirements Document

## Introduction

This specification addresses the refactoring of 85 critical API routes in the diagnostic center application that currently violate the service layer architecture pattern. These APIs use raw database queries instead of the established service layer, creating data integrity risks, scattered business logic, and technical debt. Phase 1 focuses on the most critical 15 API routes across Results Management, Payments, Notifications, and Queue Registration, with an immediate bug fix for the queue registration endpoint.

The refactoring must follow the AI Agent Safety Protocol to ensure no behavior changes, maintain API contracts, and use only fields from the Prisma schema. All refactoring will be test-driven, with integration tests capturing current behavior before any code changes.

## Glossary

- **Service_Layer**: The business logic layer that encapsulates database operations and business rules, located in the @healthai/services package
- **API_Route**: Next.js API route handlers that receive HTTP requests and return responses
- **Raw_Database_Query**: Direct database operations using Prisma client in API routes, bypassing the service layer
- **Tenant_Context**: Database connection scoped to a specific tenant using getDiagnosticTenantContext
- **Integration_Test**: Automated test that verifies API behavior including database operations
- **API_Contract**: The request and response format of an API endpoint that must remain unchanged
- **Prisma_Schema**: The single source of truth for database models and fields
- **Property_Test**: Test that verifies a universal property holds across many generated inputs
- **Safety_Protocol**: The step-by-step process for safe refactoring (test first, document behavior, extract schema, refactor, verify)
- **Template_Compliance**: Adherence to the AI Agent Prompt Template structure and package architecture rules
- **Approval_Workflow**: The mandatory 10-step process for refactoring each API (analyze purpose, determine service strategy, discuss, describe, identify impacts, get approval, make changes, request testing, wait for confirmation, proceed)

## Requirements

### Requirement 1: Results Management Refactoring

**User Story:** As a developer, I want all results management APIs to use the service layer, so that business logic is centralized and data integrity is maintained.

#### Acceptance Criteria

1. WHEN results are entered via API, THE System SHALL use ResultService instead of raw database queries
2. WHEN results are verified via API, THE System SHALL use ResultService instead of raw database queries
3. WHEN results are retrieved via API, THE System SHALL use ResultService instead of raw database queries
4. THE System SHALL maintain the exact same API contracts (request and response formats) after refactoring
5. THE System SHALL use ONLY fields from the Prisma schema in all service methods
6. WHEN multiple database operations are required, THE System SHALL use database transactions
7. THE System SHALL preserve all existing business logic including report number generation and critical value detection

### Requirement 2: Payments Refactoring

**User Story:** As a developer, I want all payment APIs to use the service layer, so that financial data integrity is protected and payment logic is centralized.

#### Acceptance Criteria

1. WHEN payments are verified via API, THE System SHALL use PaymentService instead of raw database queries
2. WHEN payments are reconciled via API, THE System SHALL use PaymentService instead of raw database queries
3. WHEN payment records are retrieved via API, THE System SHALL use PaymentService instead of raw database queries
4. THE System SHALL maintain the exact same API contracts after refactoring
5. THE System SHALL use ONLY fields from the Prisma schema in all payment service methods
6. WHEN payment operations involve multiple steps, THE System SHALL use database transactions
7. THE System SHALL preserve all existing payment verification and reconciliation logic

### Requirement 3: Notifications Refactoring

**User Story:** As a system administrator, I want notifications to be persisted to the database, so that notification data is not lost and the system is production-ready.

#### Acceptance Criteria

1. WHEN notifications are created via API, THE System SHALL use NotificationService to persist to database
2. WHEN notifications are retrieved via API, THE System SHALL use NotificationService instead of in-memory storage
3. WHEN notifications are marked as read via API, THE System SHALL use NotificationService to update database records
4. THE System SHALL maintain the exact same API contracts after refactoring
5. THE System SHALL use ONLY fields from the Prisma schema in all notification service methods
6. THE System SHALL migrate existing in-memory notification logic to database-backed implementation

### Requirement 4: Safety Protocol Compliance

**User Story:** As a developer, I want all refactoring to follow the safety protocol, so that no bugs are introduced and behavior remains unchanged.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL document current behavior including all database operations and business logic
2. WHEN creating service methods, THE System SHALL extract types from the Prisma schema and use ONLY those fields
3. THE System SHALL NOT invent new fields that do not exist in the Prisma schema
4. THE System SHALL NOT change API contracts (request/response formats)
5. THE System SHALL NOT modify existing business logic unless explicitly required
6. WHEN discussing changes with the user, THE System SHALL describe the current behavior and proposed changes
7. THE System SHALL wait for user approval before implementing any changes

### Requirement 5: Template Compliance

**User Story:** As a developer, I want all refactored code to follow the template structure, so that the codebase remains consistent and maintainable.

#### Acceptance Criteria

1. WHEN refactoring API routes, THE System SHALL follow the api-template.ts structure
2. WHEN creating service methods, THE System SHALL follow the service-template.ts structure
3. THE System SHALL use @healthai/ui for all UI components
4. THE System SHALL use @healthai/integrations for all third-party integrations
5. THE System SHALL use getDiagnosticTenantContext for all database operations
6. THE System SHALL include validation schemas in all API routes
7. THE System SHALL complete the template checklist for each file created or modified

### Requirement 6: Manual Testing and Approval Workflow (CRITICAL RULE)

**User Story:** As a developer, I want to manually test each refactored API after approval, so that I can verify the changes work correctly in the actual application.

#### Acceptance Criteria

1. THE System SHALL STRICTLY follow this workflow for EVERY API refactoring:
   - Step 1: Analyze the API to understand its purpose and requirements
   - Step 2: Determine if a new service is required or if an existing service can support the API
   - Step 3: Discuss the API to be refactored with the user
   - Step 4: Describe the changes that will be made (including service creation or enhancement)
   - Step 5: Identify all pages and components that will be impacted
   - Step 6: Wait for explicit user approval
   - Step 7: Make the code changes ONLY after approval
   - Step 8: Ask the user to perform manual testing
   - Step 9: Wait for user confirmation that testing is complete
   - Step 10: Proceed to next API ONLY after confirmation
2. WHEN analyzing an API, THE System SHALL determine whether to create a new service or enhance an existing service
3. WHEN refactoring any API, THE System SHALL NOT create automated tests
4. THE System SHALL NOT make any code changes without explicit user approval
5. THE System SHALL NOT proceed to the next API without user confirmation that manual testing is complete
6. THE System SHALL present the analysis, service decision, changes, and impacts in a clear and organized format before requesting approval

### Requirement 7: Incremental Refactoring

**User Story:** As a developer, I want to refactor APIs incrementally, so that changes can be verified and issues can be isolated.

#### Acceptance Criteria

1. THE System SHALL refactor one API route at a time
2. WHEN one API refactoring is complete, THE System SHALL wait for user confirmation before proceeding to the next
3. THE System SHALL include checkpoint tasks at reasonable intervals in the implementation plan
4. WHEN a checkpoint is reached, THE System SHALL ask the user if questions arise
5. THE System SHALL NOT prioritize any specific API as the first refactoring task
6. THE System SHALL group related APIs together in the implementation plan

### Requirement 8: Service Layer Enhancement

**User Story:** As a developer, I want service methods to be created or enhanced as needed, so that all business logic is properly encapsulated.

#### Acceptance Criteria

1. WHEN a required service method does not exist, THE System SHALL create it following the service template
2. WHEN creating service methods, THE System SHALL use database transactions for multi-step operations
3. WHEN creating service methods, THE System SHALL include proper error handling
4. WHEN creating service methods, THE System SHALL include JSDoc comments documenting parameters and return types
5. THE System SHALL use ONLY fields from the Prisma schema in service method signatures
6. THE System SHALL copy business logic exactly from the current behavior documentation

### Requirement 9: Documentation and Traceability

**User Story:** As a developer, I want clear documentation of what was refactored and why, so that the changes can be understood and maintained.

#### Acceptance Criteria

1. WHEN refactoring any API, THE System SHALL create a current behavior document before making changes
2. THE Current_Behavior_Document SHALL list all database operations in order
3. THE Current_Behavior_Document SHALL list all fields being read and written
4. THE Current_Behavior_Document SHALL list all business logic rules
5. THE Current_Behavior_Document SHALL list all side effects such as events and notifications
6. WHEN refactoring is complete, THE System SHALL verify that the new implementation matches the documented current behavior
7. THE System SHALL reference specific requirements in all implementation tasks
