# Implementation Plan: Phase 1 Critical API Refactoring

## Overview

This implementation plan refactors 15 critical API routes to use the service layer pattern instead of raw database queries. Each API follows a strict 10-step approval workflow: analyze → service decision → discuss → describe → identify impacts → approve → implement → request testing → confirm → proceed.

**CRITICAL RULES**:

1. NO automated tests will be created - manual testing only
2. MUST follow 10-step approval workflow for EVERY API
3. MUST wait for explicit user approval before making code changes
4. MUST wait for user confirmation that manual testing is complete before proceeding to next API
5. MUST use ONLY fields from Prisma schema
6. MUST NOT change API contracts (request/response formats)

## Tasks

### Phase 1: Results Management (9 APIs)

- [x] 1. Create ResultService
  - [x] 1.1 Read Prisma schema for LabResult, LabResultItem, LabResultHistory models
    - Extract exact field names and types
    - Document all fields that will be used in service methods
    - _Requirements: 4.2, 8.5_
  - [x] 1.2 Create result-service.ts file following service template
    - Location: `packages/services/src/diagnostic/result-service.ts`
    - Follow service-template.ts structure
    - Include JSDoc comments for all methods
    - _Requirements: 5.2, 8.1, 8.4_
  - [x] 1.3 Implement enterResults method
    - Use ONLY fields from Prisma schema
    - Use database transaction for multi-step operations
    - Preserve business logic: report number generation, critical value detection
    - Emit Socket.IO event: LabOrderResultsEntered
    - _Requirements: 1.1, 1.5, 1.6, 1.7, 8.2, 8.6_
  - [x] 1.4 Implement verifyResult method
    - Use ONLY fields from Prisma schema
    - Update status to 'verified', record verifier and timestamp
    - Emit Socket.IO event: LabResultVerified
    - _Requirements: 1.2, 1.5, 8.2_
  - [x] 1.5 Implement releaseResult method
    - Use ONLY fields from Prisma schema
    - Update status to 'released', record delivery mode and timestamp
    - _Requirements: 1.2, 1.5, 8.2_
  - [x] 1.6 Implement rejectResult method
    - Use ONLY fields from Prisma schema
    - Update status to 'draft', create history record with reason
    - _Requirements: 1.2, 1.5, 8.2_
  - [x] 1.7 Implement getResultById method
    - Use ONLY fields from Prisma schema
    - Include order, patient, and result items
    - _Requirements: 1.3, 1.5_
  - [x] 1.8 Implement getResultHistory method
    - Use ONLY fields from Prisma schema
    - Return all status changes with timestamps and reasons
    - _Requirements: 1.3, 1.5_
  - [x] 1.9 Implement getVerificationQueue method
    - Use ONLY fields from Prisma schema
    - Return all results with status 'draft'
    - _Requirements: 1.3, 1.5_

- [x] 2. Refactor /api/results/entry
  - [x] 2.1 Analyze API and determine service strategy
    - Read current API implementation at `apps/diagnostic-center/app/api/results/entry/route.ts`
    - Document current behavior: database operations, business logic, side effects
    - Confirm ResultService.enterResults method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [x] 2.2 Discuss with user
    - Present API to be refactored: `/api/results/entry`
    - Describe changes: Replace raw DB queries with ResultService.enterResults
    - Identify impacted pages: Result entry modal, technician work queue
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [x] 2.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Add validation schemas
    - Replace raw DB queries with ResultService.enterResults call
    - Maintain exact same request/response format
    - Maintain exact same error messages
    - _Requirements: 1.1, 1.4, 4.4, 5.1, 5.6_
  - [x] 2.4 Request manual testing
    - Ask user to test result entry functionality
    - Provide testing checklist: valid requests, error conditions, Socket.IO events
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 3. Refactor /api/results/[id]
  - [ ] 3.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.getResultById method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 3.2 Discuss with user
    - Present API to be refactored: `/api/results/[id]`
    - Describe changes: Replace raw DB queries with ResultService.getResultById
    - Identify impacted pages: Result details page, result verification queue
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 3.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.getResultById call
    - Maintain exact same request/response format
    - _Requirements: 1.3, 1.4, 4.4, 5.1, 5.6_
  - [ ] 3.4 Request manual testing
    - Ask user to test result retrieval functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 4. Refactor /api/results/[id]/verify
  - [ ] 4.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.verifyResult method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 4.2 Discuss with user
    - Present API to be refactored: `/api/results/[id]/verify`
    - Describe changes: Replace raw DB queries with ResultService.verifyResult
    - Identify impacted pages: Result verification queue, result details page
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 4.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.verifyResult call
    - Maintain exact same request/response format
    - Preserve Socket.IO event emission
    - _Requirements: 1.2, 1.4, 4.4, 5.1, 5.6_
  - [ ] 4.4 Request manual testing
    - Ask user to test result verification functionality
    - Verify Socket.IO events are received
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 5. Refactor /api/results/[id]/release
  - [ ] 5.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.releaseResult method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 5.2 Discuss with user
    - Present API to be refactored: `/api/results/[id]/release`
    - Describe changes: Replace raw DB queries with ResultService.releaseResult
    - Identify impacted pages: Result details page, result list
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 5.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.releaseResult call
    - Maintain exact same request/response format
    - _Requirements: 1.2, 1.4, 4.4, 5.1, 5.6_
  - [ ] 5.4 Request manual testing
    - Ask user to test result release functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 6. Refactor /api/results/[id]/reject
  - [ ] 6.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.rejectResult method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 6.2 Discuss with user
    - Present API to be refactored: `/api/results/[id]/reject`
    - Describe changes: Replace raw DB queries with ResultService.rejectResult
    - Identify impacted pages: Result verification queue, result details page
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 6.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.rejectResult call
    - Maintain exact same request/response format
    - _Requirements: 1.2, 1.4, 4.4, 5.1, 5.6_
  - [ ] 6.4 Request manual testing
    - Ask user to test result rejection functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 7. Refactor /api/results/[id]/history
  - [ ] 7.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.getResultHistory method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 7.2 Discuss with user
    - Present API to be refactored: `/api/results/[id]/history`
    - Describe changes: Replace raw DB queries with ResultService.getResultHistory
    - Identify impacted pages: Result details page, result history modal
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 7.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.getResultHistory call
    - Maintain exact same request/response format
    - _Requirements: 1.3, 1.4, 4.4, 5.1, 5.6_
  - [ ] 7.4 Request manual testing
    - Ask user to test result history functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 8. Refactor /api/results/verification-queue
  - [ ] 8.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm ResultService.getVerificationQueue method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 8.2 Discuss with user
    - Present API to be refactored: `/api/results/verification-queue`
    - Describe changes: Replace raw DB queries with ResultService.getVerificationQueue
    - Identify impacted pages: Result verification queue page
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 8.3 Refactor API route to use ResultService
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService.getVerificationQueue call
    - Maintain exact same request/response format
    - _Requirements: 1.3, 1.4, 4.4, 5.1, 5.6_
  - [ ] 8.4 Request manual testing
    - Ask user to test verification queue functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 9. Refactor /api/results/verify (if exists)
  - [ ] 9.1 Check if /api/results/verify endpoint exists
    - If exists, follow same workflow as other result APIs
    - If not exists, skip this task
    - _Requirements: 6.2_
  - [ ] 9.2 Analyze API and determine service strategy (if exists)
    - Read current API implementation
    - Document current behavior
    - Determine which ResultService method(s) to use
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 9.3 Discuss with user (if exists)
    - Present API to be refactored
    - Describe changes
    - Identify impacted pages
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 9.4 Refactor API route to use ResultService (if exists)
    - Follow api-template.ts structure
    - Replace raw DB queries with ResultService calls
    - Maintain exact same request/response format
    - _Requirements: 1.4, 4.4, 5.1, 5.6_
  - [ ] 9.5 Request manual testing (if exists)
    - Ask user to test functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 10. Checkpoint - Results Management Complete
  - Verify all 9 result APIs are refactored and tested
  - Ask user if any issues or questions before proceeding to payments
  - _Requirements: 7.3, 7.4_

### Phase 2: Payments (3 APIs)

- [ ] 11. Enhance PaymentService
  - [ ] 11.1 Read Prisma schema for Payment model
    - Extract exact field names and types
    - Document all fields that will be used in service methods
    - _Requirements: 4.2, 8.5_
  - [ ] 11.2 Check if PaymentService exists
    - Location: `packages/services/src/diagnostic/payment-service.ts`
    - If exists, enhance it; if not, create it
    - _Requirements: 6.2, 8.1_
  - [ ] 11.3 Implement verifyRazorpayPayment method
    - Use ONLY fields from Prisma schema
    - Validate Razorpay signature using HMAC SHA256
    - Generate receipt number: RCP-{timestamp}-{random}
    - Create payment record with method=UPI, status=PAID
    - _Requirements: 2.1, 2.5, 2.6, 2.7, 8.2, 8.6_
  - [ ] 11.4 Implement reconcilePayment method
    - Use ONLY fields from Prisma schema
    - Update order payment status
    - Calculate balance amount
    - _Requirements: 2.2, 2.5, 2.6, 8.2_
  - [ ] 11.5 Implement getPaymentById method
    - Use ONLY fields from Prisma schema
    - Include order and patient details
    - _Requirements: 2.3, 2.5_

- [ ] 12. Refactor /api/payments/verify
  - [ ] 12.1 Analyze API and determine service strategy
    - Read current API implementation at `apps/diagnostic-center/app/api/payments/verify/route.ts`
    - Document current behavior: Razorpay signature verification, payment creation
    - Confirm PaymentService.verifyRazorpayPayment method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 12.2 Discuss with user
    - Present API to be refactored: `/api/payments/verify`
    - Describe changes: Replace raw DB queries with PaymentService.verifyRazorpayPayment
    - Identify impacted pages: Payment verification page, order payment flow
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 12.3 Refactor API route to use PaymentService
    - Follow api-template.ts structure
    - Replace raw DB queries with PaymentService.verifyRazorpayPayment call
    - Maintain exact same request/response format
    - Preserve Razorpay signature verification logic
    - _Requirements: 2.1, 2.4, 4.4, 5.1, 5.6_
  - [ ] 12.4 Request manual testing
    - Ask user to test payment verification functionality
    - Test with valid and invalid Razorpay signatures
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 13. Refactor /api/payments/reconcile
  - [ ] 13.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm PaymentService.reconcilePayment method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 13.2 Discuss with user
    - Present API to be refactored: `/api/payments/reconcile`
    - Describe changes: Replace raw DB queries with PaymentService.reconcilePayment
    - Identify impacted pages: Payment reconciliation page, order details
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 13.3 Refactor API route to use PaymentService
    - Follow api-template.ts structure
    - Replace raw DB queries with PaymentService.reconcilePayment call
    - Maintain exact same request/response format
    - _Requirements: 2.2, 2.4, 4.4, 5.1, 5.6_
  - [ ] 13.4 Request manual testing
    - Ask user to test payment reconciliation functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 14. Refactor /api/payments/[id]
  - [ ] 14.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm PaymentService.getPaymentById method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 14.2 Discuss with user
    - Present API to be refactored: `/api/payments/[id]`
    - Describe changes: Replace raw DB queries with PaymentService.getPaymentById
    - Identify impacted pages: Payment details page, order details
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 14.3 Refactor API route to use PaymentService
    - Follow api-template.ts structure
    - Replace raw DB queries with PaymentService.getPaymentById call
    - Maintain exact same request/response format
    - _Requirements: 2.3, 2.4, 4.4, 5.1, 5.6_
  - [ ] 14.4 Request manual testing
    - Ask user to test payment retrieval functionality
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 15. Checkpoint - Payments Complete
  - Verify all 3 payment APIs are refactored and tested
  - Ask user if any issues or questions before proceeding to notifications
  - _Requirements: 7.3, 7.4_

### Phase 3: Notifications (2 APIs + UI Integration)

- [ ] 16. Add Notification model to Prisma schema
  - [ ] 16.1 Add Notification model to diagnostic schema
    - Location: `packages/database/prisma/diagnostic/schema.prisma`
    - Add model with fields: id, tenantId, userId, type, title, message, isRead, readAt, metadata, createdAt, updatedAt
    - Add indexes: tenantId, userId, isRead
    - _Requirements: 3.5, 4.2_
  - [ ] 16.2 Run database migration
    - Command: `npx prisma migrate dev --name add_notifications`
    - Verify migration creates notifications table
    - _Requirements: 3.5_

- [ ] 17. Create NotificationService
  - [ ] 17.1 Create notification-service.ts file following service template
    - Location: `packages/services/src/diagnostic/notification-service.ts`
    - Follow service-template.ts structure
    - Include JSDoc comments for all methods
    - _Requirements: 5.2, 8.1, 8.4_
  - [ ] 17.2 Implement createNotification method
    - Use ONLY fields from Prisma schema
    - Persist to database instead of in-memory Map
    - _Requirements: 3.1, 3.5, 8.2_
  - [ ] 17.3 Implement getNotifications method
    - Use ONLY fields from Prisma schema
    - Support filtering by isRead status
    - Support limit parameter
    - _Requirements: 3.2, 3.5_
  - [ ] 17.4 Implement markAsRead method
    - Use ONLY fields from Prisma schema
    - Update isRead flag and readAt timestamp
    - _Requirements: 3.3, 3.5_
  - [ ] 17.5 Implement markAllAsRead method
    - Use ONLY fields from Prisma schema
    - Bulk update operation for all user notifications
    - Return count of updated notifications
    - _Requirements: 3.3, 3.5_

- [ ] 18. Refactor /api/notifications
  - [ ] 18.1 Analyze API and determine service strategy
    - Read current API implementation at `apps/diagnostic-center/app/api/notifications/route.ts`
    - Document current behavior: in-memory Map storage, GET and POST handlers
    - Confirm NotificationService methods support this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 18.2 Discuss with user
    - Present API to be refactored: `/api/notifications`
    - Describe changes: Replace in-memory Map with NotificationService (database-backed)
    - Identify impacted pages: NotificationCenter component in header
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 18.3 Refactor GET handler to use NotificationService
    - Follow api-template.ts structure
    - Replace Map.get() with NotificationService.getNotifications
    - Maintain exact same response format
    - _Requirements: 3.2, 3.4, 4.4, 5.1, 5.6_
  - [ ] 18.4 Refactor POST handler to use NotificationService
    - Follow api-template.ts structure
    - Replace Map.set() with NotificationService.createNotification
    - Maintain exact same response format
    - _Requirements: 3.1, 3.4, 4.4, 5.1, 5.6_
  - [ ] 18.5 Remove in-memory Map from API file
    - Delete the `const notifications = new Map<string, any[]>()` line
    - Verify no references to Map remain
    - _Requirements: 3.6_
  - [ ] 18.6 Request manual testing
    - Ask user to test notification creation and retrieval
    - Verify notifications persist after server restart
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 19. Refactor /api/notifications/[id]/read
  - [ ] 19.1 Analyze API and determine service strategy
    - Read current API implementation
    - Document current behavior
    - Confirm NotificationService.markAsRead method supports this API
    - _Requirements: 6.2, 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 19.2 Discuss with user
    - Present API to be refactored: `/api/notifications/[id]/read`
    - Describe changes: Replace in-memory Map update with NotificationService.markAsRead
    - Identify impacted pages: NotificationCenter component
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 19.3 Refactor API route to use NotificationService
    - Follow api-template.ts structure
    - Replace Map update with NotificationService.markAsRead call
    - Maintain exact same response format
    - _Requirements: 3.3, 3.4, 4.4, 5.1, 5.6_
  - [ ] 19.4 Request manual testing
    - Ask user to test marking notifications as read
    - Verify read status persists after page refresh
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 20. Add NotificationCenter to Header
  - [ ] 20.1 Discuss with user
    - Present UI integration task: Add NotificationCenter to Header
    - Describe changes: Import and add NotificationCenter component between tenant name and user dropdown
    - Identify impacted pages: All dashboard pages (header is global)
    - Wait for explicit user approval
    - _Requirements: 6.1 (Steps 3-6)_
  - [ ] 20.2 Add NotificationCenter to Header component
    - Location: `apps/diagnostic-center/components/dashboard/header.tsx`
    - Import NotificationCenter from '../notifications/notification-center'
    - Add component in header JSX between tenant name and user dropdown
    - _Requirements: 3.6_
  - [ ] 20.3 Request manual testing
    - Ask user to verify bell icon appears in header
    - Test notification creation, viewing, and marking as read
    - Verify real-time notifications via Socket.IO still work
    - Wait for user confirmation that testing is complete
    - _Requirements: 6.1 (Steps 8-10)_

- [ ] 21. Checkpoint - Notifications Complete
  - Verify all 2 notification APIs are refactored and tested
  - Verify NotificationCenter is visible in header
  - Verify notifications persist to database
  - Ask user if any issues or questions
  - _Requirements: 7.3, 7.4_

### Phase 4: Final Verification

- [ ] 22. Final Review and Documentation
  - [ ] 22.1 Review all refactored APIs
    - Verify all 15 APIs use service layer
    - Verify no raw DB queries remain in API routes
    - Verify all API contracts unchanged
    - _Requirements: 1.4, 2.4, 3.4, 4.4_
  - [ ] 22.2 Update service exports
    - Ensure ResultService is exported from @healthai/services
    - Ensure PaymentService is exported from @healthai/services
    - Ensure NotificationService is exported from @healthai/services
    - _Requirements: 8.1_
  - [ ] 22.3 Document refactoring completion
    - List all refactored APIs
    - Note any deviations from original plan
    - Document any issues encountered and resolved
    - _Requirements: 9.6, 9.7_

## Notes

### Critical Workflow Rules

**For EVERY API refactoring, you MUST**:

1. Analyze the API and understand its purpose
2. Determine if new service needed or enhance existing
3. Discuss the API with user
4. Describe the changes that will be made
5. Identify all impacted pages and components
6. Wait for explicit user approval
7. Make code changes ONLY after approval
8. Ask user to perform manual testing
9. Wait for user confirmation that testing is complete
10. Proceed to next API ONLY after confirmation

**DO NOT**:

- Skip any steps in the workflow
- Make changes without approval
- Proceed without testing confirmation
- Create automated tests
- Combine multiple APIs in one approval cycle
- Invent fields not in Prisma schema
- Change API contracts

### Template Compliance

All files MUST follow template structure:

- API routes: api-template.ts
- Service methods: service-template.ts
- Complete template checklist for each file

### Database Operations

All service methods MUST:

- Use getDiagnosticTenantContext(tenantId)
- Filter by tenantId for tenant isolation
- Use transactions for multi-step operations
- Use ONLY fields from Prisma schema

### Socket.IO Events

Preserve these events:

- LabOrderResultsEntered (emitted from ResultService.enterResults)
- LabResultVerified (emitted from ResultService.verifyResult)

### Checkpoints

Checkpoints are included after each phase:

- After Results Management (9 APIs)
- After Payments (3 APIs)
- After Notifications (2 APIs + UI)

At each checkpoint, verify all APIs work and ask user for feedback before proceeding.
