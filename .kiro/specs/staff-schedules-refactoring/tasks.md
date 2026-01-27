# Implementation Plan: Staff Schedules Refactoring

## Overview

This implementation plan refactors the Staff Schedules UI and related APIs to follow established architectural templates while adding support for split schedules, breaks, filtering, and pagination. The refactoring will be done incrementally to maintain backward compatibility and allow for testing at each step.

## Tasks

- [x] 1. Refactor UserScheduleService to follow service-template.ts
  - Review existing UserScheduleService and identify deviations from template
  - Add comprehensive JSDoc comments for all methods
  - Implement pagination support in findMany method
  - Add validation methods for time blocks and breaks
  - Add createSplitSchedule method for multiple time blocks
  - Ensure all types use only Prisma schema fields
  - Ensure tenant isolation in all queries
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [ ]\* 1.1 Write property test for tenant isolation
  - **Property 11: Tenant isolation**
  - **Validates: Requirements 6.6**

- [ ]\* 1.2 Write property test for pagination
  - **Property 2: Pagination returns correct page of records**
  - **Validates: Requirements 1.5, 10.1**

- [ ]\* 1.3 Write property test for time block overlap validation
  - **Property 6: Time block overlap validation**
  - **Validates: Requirements 3.3, 9.2**

- [ ]\* 1.4 Write property test for break validation
  - **Property 7: Break validation**
  - **Validates: Requirements 4.2, 4.3, 9.3**

- [ ]\* 1.5 Write property test for break persistence round trip
  - **Property 8: Break persistence round trip**
  - **Validates: Requirements 4.5**

- [ ]\* 1.6 Write unit tests for service methods
  - Test createSplitSchedule with multiple time blocks
  - Test validation methods with edge cases
  - Test error handling with descriptive messages
  - _Requirements: 6.5_

- [x] 2. Refactor API routes to follow api-template.ts
  - [x] 2.1 Refactor GET /api/schedules/users
    - Add Zod validation schema for query parameters
    - Add comprehensive JSDoc comments
    - Implement pagination support
    - Add filtering by userId and date range
    - Add rate limiting with withRateLimit
    - Ensure proper error handling with status codes
    - Remove any business logic (delegate to service)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 1.2, 1.3, 1.5, 10.1_

  - [x] 2.2 Refactor POST /api/schedules/users
    - Add Zod validation schema for request body
    - Add comprehensive JSDoc comments
    - Support both single day and recurring schedules
    - Add rate limiting with withRateLimit
    - Ensure proper error handling with status codes
    - Remove any business logic (delegate to service)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 3.1, 3.4_

  - [x] 2.3 Refactor PUT /api/schedules/users/[id]
    - Add Zod validation schema for request body
    - Add comprehensive JSDoc comments
    - Add rate limiting with withRateLimit
    - Ensure proper error handling with status codes
    - Remove any business logic (delegate to service)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 2.4 Refactor DELETE /api/schedules/users/[id]
    - Add comprehensive JSDoc comments
    - Add rate limiting with withRateLimit
    - Ensure proper error handling with status codes
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [ ]\* 2.5 Write property test for API error status codes
  - **Property 9: API error status codes**
  - **Validates: Requirements 5.3**

- [ ]\* 2.6 Write property test for validation error messages
  - **Property 13: Validation errors include field names**
  - **Validates: Requirements 9.1**

- [ ]\* 2.7 Write unit tests for API routes
  - Test authentication failures return 401
  - Test validation failures return 400 with details
  - Test not found returns 404
  - Test server errors return 500
  - _Requirements: 5.3, 9.1_

- [ ] 3. Checkpoint - Ensure all API and service tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Create Schedule Dialog Component
  - [x] 4.1 Create staff-schedule-dialog.tsx following component-template.tsx
    - Import all UI components from @healthai/ui
    - Define TypeScript interfaces for props and state
    - Implement day mode for single day schedules
    - Implement week mode for multiple day schedules
    - Add user selection dropdown
    - Add schedule type selection
    - Add date range selection (effectiveFrom, effectiveTo)
    - Add service type multi-select
    - Implement proper loading and error states
    - Add JSDoc comments
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 2.1, 2.2, 2.3, 2.5_

  - [x] 4.2 Add time block management to dialog
    - Add UI to add/remove time blocks
    - Display time blocks in a list
    - Add time inputs for start and end times
    - Implement client-side validation for overlapping time blocks
    - Show validation errors inline
    - _Requirements: 3.1, 3.3, 2.6_

  - [x] 4.3 Add break management to dialog
    - Add UI to add/remove breaks within each time block
    - Display breaks in a list under each time block
    - Add time inputs for break start and end times
    - Implement client-side validation for breaks within time blocks
    - Implement client-side validation for overlapping breaks
    - Show validation errors inline
    - _Requirements: 4.1, 4.2, 4.3, 2.6_

  - [x] 4.4 Implement dialog submission logic
    - Handle form submission for create mode
    - Handle form submission for edit mode
    - Call appropriate API endpoints
    - Handle API errors and display user-friendly messages
    - Close dialog on success and trigger parent refresh
    - _Requirements: 2.4, 9.4_

- [ ]\* 4.5 Write property test for edit dialog data loading
  - **Property 3: Edit dialog loads correct schedule data**
  - **Validates: Requirements 2.4**

- [ ]\* 4.6 Write unit tests for dialog component
  - Test day mode renders correctly
  - Test week mode renders correctly
  - Test adding/removing time blocks
  - Test adding/removing breaks
  - Test validation error display
  - Test form submission
  - _Requirements: 2.1, 2.2, 2.3, 2.5, 3.1, 4.1_

- [x] 5. Refactor Staff Schedules Table Component
  - [x] 5.1 Refactor staff-schedules.tsx to follow component-template.tsx
    - Import all UI components from @healthai/ui
    - Define TypeScript interfaces for props and state
    - Replace card-based layout with table layout
    - Add table columns: Staff Name, Role, Day, Time Blocks, Breaks, Service Types, Actions
    - Implement proper loading and error states
    - Add JSDoc comments
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 1.1, 1.8_

  - [x] 5.2 Add filtering controls to table
    - Add date range filter using DatePicker from @healthai/ui
    - Add user filter using Select from @healthai/ui
    - Implement filter state management
    - Call API with filter parameters
    - Update table when filters change
    - _Requirements: 1.2, 1.3_

  - [x] 5.3 Add pagination controls to table
    - Add Pagination component from @healthai/ui
    - Display pagination controls at all times
    - Implement pagination state management
    - Call API with page and pageSize parameters
    - Update table when page changes
    - Display total records and current page info
    - _Requirements: 1.4, 1.5_

  - [x] 5.4 Implement table row rendering
    - Display all schedule data in table cells
    - Group and display multiple time blocks for same user-day
    - Display breaks within time blocks
    - Add edit button that opens dialog with schedule data
    - Add delete button that shows confirmation dialog
    - _Requirements: 1.1, 1.8, 3.2, 4.4_

  - [x] 5.5 Integrate Schedule Dialog with table
    - Add "Create Schedule" button that opens dialog in create mode
    - Pass users list to dialog
    - Handle dialog success callback to refresh table
    - Handle edit action to open dialog in edit mode with schedule data
    - _Requirements: 2.1, 2.4_

- [ ]\* 5.6 Write property test for filtering
  - **Property 1: Filtering returns only matching records**
  - **Validates: Requirements 1.2, 1.3**

- [ ]\* 5.7 Write property test for split schedule display
  - **Property 5: All time blocks for user-day are displayed**
  - **Validates: Requirements 3.2**

- [ ]\* 5.8 Write property test for split schedule creation
  - **Property 4: Split schedules create multiple records**
  - **Validates: Requirements 3.1, 3.4**

- [ ]\* 5.9 Write unit tests for table component
  - Test table renders with data
  - Test filtering updates table
  - Test pagination updates table
  - Test edit button opens dialog with correct data
  - Test delete button shows confirmation
  - Test create button opens dialog
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.8, 2.1, 2.4_

- [ ] 6. Checkpoint - Ensure all UI tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Integration and backward compatibility testing
  - [ ] 7.1 Test backward compatibility with existing data
    - Load existing schedule records from database
    - Verify they display correctly in new table UI
    - Verify they can be edited without data loss
    - Verify they can be deleted
    - _Requirements: 8.4_

  - [ ] 7.2 Test integration with Capacity Management page
    - Verify Staff Schedules component renders within Capacity Management page
    - Verify no breaking changes to existing functionality
    - Test navigation between Capacity → Staff Schedule → Holidays → Breaks
    - _Requirements: 8.1, 8.5_

  - [ ] 7.3 Test integration with breaks API
    - Create schedule with breaks
    - Verify breaks are persisted correctly
    - Verify breaks can be queried via breaks API
    - _Requirements: 8.3_

- [ ]\* 7.4 Write property test for backward compatibility
  - **Property 12: Backward compatibility with existing data**
  - **Validates: Requirements 8.4**

- [ ]\* 7.5 Write integration tests
  - Test end-to-end flow: create → display → filter → edit → delete
  - Test split schedule creation and display
  - Test schedule with breaks creation and display
  - _Requirements: 8.1, 8.5_

- [ ] 8. Final checkpoint - Ensure all tests pass and review with user
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Integration tests validate end-to-end flows
- All code must follow the respective templates (api-template.ts, service-template.ts, component-template.tsx)
- Backward compatibility is critical - existing data must continue to work
