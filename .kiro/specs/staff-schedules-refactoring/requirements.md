# Requirements Document

## Introduction

This document specifies the requirements for refactoring the Staff Schedules UI and related APIs in the Capacity Management system. The refactoring aims to modernize the user interface from a card-based layout to a table-based layout with pagination, add support for split schedules and breaks, and ensure all code follows established architectural templates for maintainability and consistency.

## Glossary

- **Staff_Schedules_UI**: The user interface component that displays and manages staff work schedules
- **User_Schedule**: A time block defining when a staff member is available to work
- **Split_Schedule**: Multiple non-contiguous time blocks for a single staff member on the same day
- **Break**: A period within a schedule when a staff member is unavailable
- **Schedule_Type**: Classification of schedule (regular, temporary, override)
- **Service_Type**: Type of service a staff member can provide during their scheduled time
- **Pagination**: Dividing large datasets into discrete pages for improved performance and usability
- **API_Route**: Server endpoint that handles HTTP requests
- **Service_Layer**: Business logic layer that interacts with the database
- **Template_Compliance**: Adherence to established code structure patterns defined in template files

## Requirements

### Requirement 1: Table-Based UI with Pagination and Filtering

**User Story:** As a capacity manager, I want to view staff schedules in a table format with filtering and pagination, so that I can efficiently browse and manage large numbers of schedules.

#### Acceptance Criteria

1. THE Staff_Schedules_UI SHALL display schedules in a table format with columns for staff name, role, day of week, time blocks, breaks, service types, and actions
2. THE Staff_Schedules_UI SHALL provide a date filter to view schedules for a specific date or date range
3. THE Staff_Schedules_UI SHALL provide a user filter to view schedules for specific staff members
4. THE Staff_Schedules_UI SHALL display pagination controls from @healthai/ui package at all times
5. WHEN a user clicks pagination controls, THE Staff_Schedules_UI SHALL load and display the requested page of schedules
6. THE Staff_Schedules_UI SHALL display loading states during data fetching
7. THE Staff_Schedules_UI SHALL follow the component-template.tsx structure
8. THE Staff_Schedules_UI SHALL include an actions column with edit and delete buttons for each schedule row

### Requirement 2: Schedule Management UX

**User Story:** As a capacity manager, I want an intuitive interface to create and modify schedules for a day or week, so that I can efficiently manage staff availability.

#### Acceptance Criteria

1. THE Staff_Schedules_UI SHALL provide a "Create Schedule" button that opens a dialog for schedule creation
2. WHEN creating a schedule, THE System SHALL offer options to create schedules for a single day or multiple days (week view)
3. WHEN creating a weekly schedule, THE Staff_Schedules_UI SHALL display a calendar-style interface showing all 7 days
4. WHEN a user clicks the edit action for a schedule, THE System SHALL open a dialog pre-populated with the schedule's current data
5. THE schedule dialog SHALL allow users to select a staff member, date(s), time blocks, breaks, and service types in a single view
6. THE schedule dialog SHALL provide visual feedback for overlapping time blocks or invalid data
7. WHEN editing a schedule, THE System SHALL allow users to modify the schedule for that specific occurrence or all future occurrences
8. THE Staff_Schedules_UI SHALL provide a quick action to duplicate a schedule to other days or users

### Requirement 3: Split Schedule Support

**User Story:** As a capacity manager, I want to create multiple time blocks for a staff member on the same day, so that I can accommodate split shifts and complex scheduling needs.

#### Acceptance Criteria

1. WHEN creating a schedule, THE Staff_Schedules_UI SHALL allow adding multiple time blocks for the same user and day
2. WHEN displaying schedules, THE Staff_Schedules_UI SHALL show all time blocks for each user-day combination
3. WHEN a user adds a time block, THE System SHALL validate that time blocks do not overlap
4. THE System SHALL persist multiple time blocks as separate schedule records with the same userId and dayOfWeek
5. WHEN editing a schedule, THE Staff_Schedules_UI SHALL allow modifying or removing individual time blocks

### Requirement 4: Break Management

**User Story:** As a capacity manager, I want to add breaks to staff schedules, so that I can accurately represent when staff are unavailable during their shifts.

#### Acceptance Criteria

1. WHEN creating or editing a schedule, THE Staff_Schedules_UI SHALL provide an interface to add breaks
2. WHEN a user adds a break, THE System SHALL validate that the break falls within the schedule time block
3. WHEN a user adds a break, THE System SHALL validate that breaks do not overlap with each other
4. THE Staff_Schedules_UI SHALL display breaks within schedule time blocks in the table view
5. THE System SHALL persist breaks as part of the schedule record's breaks array

### Requirement 5: API Template Compliance

**User Story:** As a developer, I want all schedule APIs to follow the api-template.ts structure, so that the codebase is consistent and maintainable.

#### Acceptance Criteria

1. THE API routes SHALL include validation schemas using Zod for all request inputs
2. THE API routes SHALL include comprehensive JSDoc comments describing endpoints, authentication, parameters, and responses
3. THE API routes SHALL implement proper error handling with specific status codes (400, 401, 404, 500)
4. THE API routes SHALL use rate limiting via withRateLimit wrapper
5. THE API routes SHALL delegate all business logic to the Service_Layer
6. THE API routes SHALL NOT contain raw database queries

### Requirement 6: Service Template Compliance

**User Story:** As a developer, I want the UserScheduleService to follow the service-template.ts structure, so that business logic is organized and testable.

#### Acceptance Criteria

1. THE UserScheduleService SHALL define input types using only fields from the Prisma schema
2. THE UserScheduleService SHALL implement standard CRUD operations (create, findById, findMany, update, delete)
3. THE UserScheduleService SHALL use transactions for multi-step operations
4. THE UserScheduleService SHALL include comprehensive JSDoc comments for all methods
5. THE UserScheduleService SHALL implement proper error handling with descriptive error messages
6. THE UserScheduleService SHALL enforce tenant isolation in all database queries

### Requirement 7: Component Template Compliance

**User Story:** As a developer, I want the Staff Schedules component to follow the component-template.tsx structure, so that UI code is consistent and maintainable.

#### Acceptance Criteria

1. THE Staff_Schedules_UI SHALL import all UI components from @healthai/ui package
2. THE Staff_Schedules_UI SHALL define TypeScript interfaces for all props and state
3. THE Staff_Schedules_UI SHALL implement proper loading and error states
4. THE Staff_Schedules_UI SHALL include JSDoc comments describing the component's purpose and usage
5. THE Staff_Schedules_UI SHALL use proper event handler naming conventions (handle[Action])
6. THE Staff_Schedules_UI SHALL implement accessibility features (labels, ARIA attributes)

### Requirement 8: Integration with Existing Systems

**User Story:** As a capacity manager, I want the refactored Staff Schedules to work seamlessly with the existing Capacity Management page, so that my workflow is not disrupted.

#### Acceptance Criteria

1. THE Staff_Schedules_UI SHALL integrate with the existing Capacity Management page without breaking existing functionality
2. THE Staff_Schedules_UI SHALL use the existing /api/schedules/users endpoints
3. WHEN a schedule is created with breaks, THE System SHALL support integration with the breaks API at POST /api/capacity/breaks
4. THE System SHALL maintain backward compatibility with existing schedule data
5. THE System SHALL support the existing end-to-end testing flow: Capacity → Staff Schedule → Holidays → Breaks

### Requirement 9: Data Validation and Error Handling

**User Story:** As a capacity manager, I want clear error messages when I enter invalid schedule data, so that I can quickly correct mistakes.

#### Acceptance Criteria

1. WHEN a user submits invalid schedule data, THE System SHALL return validation errors with specific field-level messages
2. WHEN time blocks overlap, THE System SHALL prevent creation and display an error message indicating which times conflict
3. WHEN breaks fall outside schedule time blocks, THE System SHALL prevent creation and display an error message
4. WHEN API requests fail, THE Staff_Schedules_UI SHALL display user-friendly error messages
5. THE System SHALL log detailed error information for debugging purposes

### Requirement 10: Performance and Scalability

**User Story:** As a capacity manager, I want the Staff Schedules UI to load quickly even with many schedules, so that I can work efficiently.

#### Acceptance Criteria

1. WHEN loading schedules, THE System SHALL implement pagination to limit records per request
2. THE API routes SHALL include appropriate cache headers for GET requests
3. THE Staff_Schedules_UI SHALL debounce search and filter operations to reduce API calls
4. THE System SHALL use database indexes on frequently queried fields (tenantId, userId, dayOfWeek, effectiveFrom)
5. WHEN fetching schedules, THE System SHALL include only necessary related data to minimize payload size
