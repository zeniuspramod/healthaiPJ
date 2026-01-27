# Design Document: Staff Schedules Refactoring

## Overview

This design document outlines the refactoring of the Staff Schedules UI and related APIs in the Capacity Management system. The refactoring transforms the current card-based interface into a modern table-based interface with advanced features including split schedules, break management, filtering, and pagination. All code will be refactored to follow established architectural templates (api-template.ts, service-template.ts, component-template.tsx) to ensure consistency and maintainability.

### Goals

1. Modernize the UI from card-based to table-based with pagination
2. Add support for split schedules (multiple time blocks per day)
3. Add support for break management within schedules
4. Implement date and user filtering capabilities
5. Refactor all APIs to follow api-template.ts structure
6. Refactor UserScheduleService to follow service-template.ts structure
7. Refactor UI components to follow component-template.tsx structure
8. Maintain backward compatibility with existing data and integrations

### Non-Goals

- Changing the underlying database schema
- Modifying the breaks API structure
- Implementing real-time schedule updates
- Adding mobile-specific optimizations

## Architecture

### System Components

```mermaid
graph TB
    UI[Staff Schedules UI Component]
    Dialog[Schedule Dialog Component]
    API[API Routes /api/schedules/users]
    Service[UserScheduleService]
    DB[(Database - UserSchedule)]

    UI -->|HTTP Requests| API
    Dialog -->|HTTP Requests| API
    API -->|Validation & Auth| API
    API -->|Business Logic| Service
    Service -->|Prisma Queries| DB

    UI -->|Opens| Dialog
```

### Data Flow

1. **Read Flow**: UI → API (GET) → Service.findMany() → Database → Service → API → UI
2. **Create Flow**: Dialog → API (POST) → Validation → Service.create() → Database → Service → API → Dialog → UI refresh
3. **Update Flow**: Dialog → API (PUT) → Validation → Service.update() → Database → Service → API → Dialog → UI refresh
4. **Delete Flow**: UI → API (DELETE) → Service.delete() → Database → Service → API → UI refresh

### Template Compliance

All components will strictly follow these templates:

- **API Routes**: `documentation/templates/api-template.ts`
  - Zod validation schemas
  - Comprehensive JSDoc comments
  - Rate limiting with withRateLimit
  - No business logic in routes
  - Proper error handling

- **Service Layer**: `documentation/templates/service-template.ts`
  - Types from schema-types.ts only
  - Standard CRUD operations
  - Transaction support for multi-step operations
  - Comprehensive JSDoc comments
  - Tenant isolation

- **UI Components**: `documentation/templates/component-template.tsx`
  - Import from @healthai/ui package
  - TypeScript interfaces for props/state
  - Proper loading and error states
  - Event handler naming conventions
  - Accessibility features

## Components and Interfaces

### 1. Staff Schedules Table Component

**File**: `apps/diagnostic-center/components/capacity/staff-schedules.tsx`

**Purpose**: Main component displaying schedules in a table format with filtering and pagination

**Props Interface**:

```typescript
interface StaffSchedulesProps {
  // No props - standalone component
}
```

**State Interface**:

```typescript
interface StaffSchedulesState {
  schedules: UserSchedule[];
  users: User[];
  loading: boolean;
  error: string | null;

  // Pagination
  currentPage: number;
  pageSize: number;
  totalRecords: number;

  // Filters
  selectedUserId: string | null;
  selectedDateRange: { start: Date; end: Date } | null;

  // Dialog state
  dialogOpen: boolean;
  selectedSchedule: UserSchedule | null;
  dialogMode: "create" | "edit";
}
```

**Key Features**:

- Table with columns: Staff Name, Role, Day, Time Blocks, Breaks, Service Types, Actions
- Date range filter (date picker)
- User dropdown filter
- Pagination controls (always visible)
- Edit and Delete actions per row
- Create Schedule button

**UI Components Used** (from @healthai/ui):

- Table, TableHeader, TableBody, TableRow, TableCell
- Button
- Select (for user filter)
- DatePicker (for date filter)
- Pagination
- AlertDialog (for delete confirmation)
- Badge (for schedule types and service types)

### 2. Schedule Dialog Component

**File**: `apps/diagnostic-center/components/capacity/staff-schedule-dialog.tsx`

**Purpose**: Dialog for creating and editing schedules with support for split schedules and breaks

**Props Interface**:

```typescript
interface StaffScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: UserSchedule | null; // null for create, populated for edit
  users: User[];
  onSuccess: () => void;
  mode: "day" | "week"; // Single day or week view
}
```

**State Interface**:

```typescript
interface ScheduleDialogState {
  loading: boolean;
  error: string | null;

  // Form data
  userId: string;
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo: Date | null;

  // For day mode
  dayOfWeek: number;
  timeBlocks: TimeBlock[];

  // For week mode
  weekSchedule: Map<number, TimeBlock[]>; // dayOfWeek -> time blocks

  // Service types
  serviceTypes: string[];
}

interface TimeBlock {
  id: string; // temporary ID for UI
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  breaks: Break[];
}

interface Break {
  id: string; // temporary ID for UI
  startTime: string;
  endTime: string;
  type: string;
}
```

**Key Features**:

- Toggle between day and week mode
- User selection dropdown
- Schedule type selection
- Date range selection (effectiveFrom, effectiveTo)
- Multiple time blocks per day (split schedules)
- Add/remove time blocks
- Add/remove breaks within time blocks
- Service type multi-select
- Validation for overlapping time blocks
- Validation for breaks within time blocks
- Visual feedback for validation errors

**UI Components Used** (from @healthai/ui):

- Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
- Button
- Select
- Input (for time inputs)
- Label
- Tabs (for day/week mode)
- Card (for time blocks)
- Badge
- Alert (for validation errors)

### 3. API Routes

#### GET /api/schedules/users

**Purpose**: Fetch schedules with filtering and pagination

**Query Parameters**:

```typescript
{
  userId?: string
  startDate?: string  // ISO date
  endDate?: string    // ISO date
  page?: number       // default: 1
  pageSize?: number   // default: 20
}
```

**Response**:

```typescript
{
  schedules: UserSchedule[]
  pagination: {
    currentPage: number
    pageSize: number
    totalRecords: number
    totalPages: number
  }
}
```

**Validation Schema**:

```typescript
const QuerySchema = z.object({
  userId: z.string().uuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive())
    .optional(),
  pageSize: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive().max(100))
    .optional(),
});
```

#### POST /api/schedules/users

**Purpose**: Create new schedule(s) - supports single or multiple days

**Request Body**:

```typescript
{
  userId: string
  scheduleType: 'regular' | 'temporary' | 'override'
  effectiveFrom: string  // ISO date
  effectiveTo?: string   // ISO date

  // For single day
  dayOfWeek?: number
  startTime?: string
  endTime?: string
  breaks?: Break[]

  // For multiple days (recurring)
  daysOfWeek?: number[]
  timeBlocks?: TimeBlock[]  // Applied to all days

  serviceTypes: string[]
}
```

**Response**:

```typescript
UserSchedule | UserSchedule[]  // Single or array depending on input
```

**Validation Schema**:

```typescript
const BreakSchema = z.object({
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  type: z.string(),
});

const CreateScheduleSchema = z
  .object({
    userId: z.string().uuid(),
    scheduleType: z.enum(["regular", "temporary", "override"]),
    effectiveFrom: z.string().datetime(),
    effectiveTo: z.string().datetime().optional(),
    dayOfWeek: z.number().int().min(0).max(6).optional(),
    startTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
    endTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
    breaks: z.array(BreakSchema).optional(),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
    serviceTypes: z.array(z.string()),
  })
  .refine(
    (data) =>
      (data.dayOfWeek !== undefined) !== (data.daysOfWeek !== undefined),
    { message: "Must provide either dayOfWeek or daysOfWeek, not both" },
  );
```

#### PUT /api/schedules/users/[id]

**Purpose**: Update existing schedule

**Request Body**:

```typescript
{
  scheduleType?: 'regular' | 'temporary' | 'override'
  effectiveFrom?: string
  effectiveTo?: string
  dayOfWeek?: number
  startTime?: string
  endTime?: string
  breaks?: Break[]
  serviceTypes?: string[]
  isActive?: boolean
}
```

**Response**:

```typescript
UserSchedule;
```

**Validation Schema**:

```typescript
const UpdateScheduleSchema = z.object({
  scheduleType: z.enum(["regular", "temporary", "override"]).optional(),
  effectiveFrom: z.string().datetime().optional(),
  effectiveTo: z.string().datetime().optional(),
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  breaks: z.array(BreakSchema).optional(),
  serviceTypes: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});
```

#### DELETE /api/schedules/users/[id]

**Purpose**: Delete schedule (soft delete preferred)

**Response**:

```typescript
{
  success: true;
}
```

### 4. Service Layer

**File**: `packages/services/src/diagnostic/user-schedule-service.ts`

**New/Updated Methods**:

```typescript
class UserScheduleService {
  // Enhanced findMany with pagination
  static async findMany(
    tenantId: string,
    filters: UserScheduleFilters,
  ): Promise<PaginatedResult<UserScheduleFromSchema>>;

  // Validate time blocks don't overlap
  static async validateTimeBlocks(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    excludeScheduleId?: string,
  ): Promise<ValidationResult>;

  // Validate breaks are within time block
  static validateBreaks(
    timeBlock: TimeBlock,
    breaks: Break[],
  ): ValidationResult;

  // Create multiple time blocks (split schedule)
  static async createSplitSchedule(
    tenantId: string,
    userId: string,
    dayOfWeek: number,
    timeBlocks: TimeBlock[],
    commonData: CommonScheduleData,
  ): Promise<UserScheduleFromSchema[]>;
}
```

**Type Definitions**:

```typescript
interface UserScheduleFilters {
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  pageSize?: number;
  isActive?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
  };
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

interface CommonScheduleData {
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo?: Date;
  serviceTypes: string[];
}
```

## Data Models

### UserSchedule (Existing Prisma Model)

```prisma
model UserSchedule {
  id            String   @id @default(cuid())
  tenantId      String
  userId        String
  scheduleType  String   // 'regular' | 'temporary' | 'override'
  effectiveFrom DateTime
  effectiveTo   DateTime?
  dayOfWeek     Int      // 0-6 (Sunday-Saturday)
  startTime     String   // "09:00"
  endTime       String   // "17:00"
  breaks        Json     // Array of { startTime, endTime, type }
  serviceTypes  String[] // Array of service type strings
  isActive      Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  user          User     @relation(fields: [userId], references: [id])

  @@index([tenantId, userId])
  @@index([tenantId, dayOfWeek])
  @@index([tenantId, effectiveFrom])
}
```

**Note**: The schema remains unchanged. Split schedules are represented as multiple UserSchedule records with the same userId and dayOfWeek but different time ranges.

### Break Structure (JSON)

```typescript
interface Break {
  startTime: string; // "10:00"
  endTime: string; // "10:15"
  type: string; // "coffee", "lunch", "personal"
}
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property Reflection

After analyzing all acceptance criteria, I've identified the following testable properties. Here's the reflection to eliminate redundancy:

**Redundancy Analysis**:

- Properties 3.3 (time block overlap validation) and 9.2 (overlap prevention with error) test the same underlying behavior - they can be combined into one comprehensive property
- Properties 4.2 (break within time block) and 9.3 (break validation with error) test the same behavior - they can be combined
- Properties 4.3 (break overlap validation) can be combined with the break validation property
- Properties 1.2 and 1.3 (date and user filtering) are similar filtering operations and can be tested as a general filtering property
- Properties 3.1 and 3.4 (creating multiple time blocks and persisting them) test the same behavior - they can be combined

**Final Property Set** (after removing redundancy):

1. Filtering returns only matching records (covers 1.2, 1.3)
2. Pagination returns correct page of records (covers 1.5, 10.1)
3. Edit dialog loads correct schedule data (covers 2.4)
4. Split schedules create multiple records (covers 3.1, 3.4)
5. All time blocks for user-day are displayed (covers 3.2)
6. Time block overlap validation (covers 3.3, 9.2)
7. Break validation (covers 4.2, 4.3, 9.3)
8. Break persistence (covers 4.5)
9. API error status codes (covers 5.3)
10. Service error messages (covers 6.5)
11. Tenant isolation (covers 6.6)
12. Backward compatibility (covers 8.4)
13. Validation error messages (covers 9.1)

### Correctness Properties

Property 1: Filtering returns only matching records
_For any_ set of schedules and any filter criteria (userId, date range), applying the filter should return only schedules that match all specified criteria
**Validates: Requirements 1.2, 1.3**

Property 2: Pagination returns correct page of records
_For any_ set of schedules and any page number with page size, requesting that page should return at most pageSize records starting at the correct offset, and the total count should match the actual number of records
**Validates: Requirements 1.5, 10.1**

Property 3: Edit dialog loads correct schedule data
_For any_ schedule record, opening the edit dialog for that schedule should pre-populate all form fields with the schedule's current values
**Validates: Requirements 2.4**

Property 4: Split schedules create multiple records
_For any_ user, day, and set of non-overlapping time blocks, creating a split schedule should result in exactly N separate schedule records where N is the number of time blocks, all with the same userId and dayOfWeek
**Validates: Requirements 3.1, 3.4**

Property 5: All time blocks for user-day are displayed
_For any_ user and day with N schedule records, the UI should display all N time blocks in the table
**Validates: Requirements 3.2**

Property 6: Time block overlap validation
_For any_ user and day, attempting to create or update a schedule with a time block that overlaps an existing time block should be rejected with an error message indicating the conflicting times
**Validates: Requirements 3.3, 9.2**

Property 7: Break validation
_For any_ schedule time block and set of breaks, all breaks must fall within the time block boundaries (break.startTime >= block.startTime AND break.endTime <= block.endTime), and no two breaks should overlap, otherwise the operation should be rejected with a descriptive error
**Validates: Requirements 4.2, 4.3, 9.3**

Property 8: Break persistence round trip
_For any_ schedule with breaks, creating the schedule then retrieving it should return the same breaks array with all break times and types preserved
**Validates: Requirements 4.5**

Property 9: API error status codes
_For any_ invalid API request, the response should have the appropriate HTTP status code: 400 for validation errors, 401 for unauthorized, 404 for not found, 500 for server errors
**Validates: Requirements 5.3**

Property 10: Service error messages are descriptive
_For any_ error thrown by UserScheduleService, the error message should include specific information about what went wrong (e.g., which field failed validation, which resource was not found)
**Validates: Requirements 6.5**

Property 11: Tenant isolation
_For any_ two different tenants, querying schedules for tenant A should never return schedules belonging to tenant B, regardless of query parameters
**Validates: Requirements 6.6**

Property 12: Backward compatibility with existing data
_For any_ existing schedule record in the database, the refactored system should be able to read, display, and update that record without data loss or corruption
**Validates: Requirements 8.4**

Property 13: Validation errors include field names
_For any_ invalid schedule data submitted to the API, the validation error response should include the specific field names that failed validation along with error messages
**Validates: Requirements 9.1**

## Error Handling

### Client-Side Error Handling

**UI Component Errors**:

- Network failures: Display "Unable to connect to server" message with retry button
- Validation errors: Display field-level error messages inline with form fields
- Permission errors: Display "You don't have permission to perform this action"
- Not found errors: Display "Schedule not found" and refresh the list

**Error State Management**:

```typescript
interface ErrorState {
  message: string;
  type: "network" | "validation" | "permission" | "notfound" | "server";
  field?: string; // For validation errors
  retryable: boolean;
}
```

### Server-Side Error Handling

**API Route Errors**:

- 400 Bad Request: Zod validation failures, business rule violations
- 401 Unauthorized: Missing or invalid authentication
- 404 Not Found: Schedule ID doesn't exist
- 500 Internal Server Error: Unexpected errors, database failures

**Service Layer Errors**:

- Throw descriptive errors with context
- Use custom error classes for different error types
- Log errors with full context for debugging

**Error Response Format**:

```typescript
{
  error: string  // User-friendly message
  details?: any  // Additional error details (validation errors, etc.)
  code?: string  // Error code for client handling
}
```

### Validation Error Handling

**Time Block Overlap**:

```typescript
{
  error: "Time block overlaps with existing schedule",
  details: {
    field: "timeBlocks",
    conflictingSchedule: {
      id: "...",
      startTime: "09:00",
      endTime: "12:00"
    },
    attemptedTime: {
      startTime: "11:00",
      endTime: "14:00"
    }
  }
}
```

**Break Validation**:

```typescript
{
  error: "Break falls outside schedule time block",
  details: {
    field: "breaks",
    break: { startTime: "08:00", endTime: "08:15" },
    timeBlock: { startTime: "09:00", endTime: "17:00" }
  }
}
```

## Testing Strategy

### Dual Testing Approach

This feature will use both unit tests and property-based tests to ensure comprehensive coverage:

**Unit Tests**: Focus on specific examples, edge cases, and integration points

- Specific UI interactions (button clicks, dialog opening)
- Specific validation scenarios (empty fields, invalid formats)
- API endpoint responses for known inputs
- Service method behavior for specific cases
- Edge cases (midnight times, same start/end times)

**Property-Based Tests**: Verify universal properties across all inputs

- Filtering correctness across random filter combinations
- Pagination correctness across random page numbers and sizes
- Time block overlap detection across random time ranges
- Break validation across random break and time block combinations
- Tenant isolation across random tenant IDs
- Data persistence round trips across random schedule data

### Property-Based Testing Configuration

**Library**: fast-check (for TypeScript/JavaScript)

**Configuration**:

- Minimum 100 iterations per property test
- Each test tagged with feature name and property number
- Tag format: `Feature: staff-schedules-refactoring, Property N: [property text]`

**Example Property Test Structure**:

```typescript
import fc from "fast-check";

describe("Feature: staff-schedules-refactoring, Property 6: Time block overlap validation", () => {
  it("should reject overlapping time blocks", () => {
    fc.assert(
      fc.property(
        fc.record({
          userId: fc.uuid(),
          dayOfWeek: fc.integer({ min: 0, max: 6 }),
          existingBlock: fc.record({
            startTime: fc.timeString(),
            endTime: fc.timeString(),
          }),
          newBlock: fc.record({
            startTime: fc.timeString(),
            endTime: fc.timeString(),
          }),
        }),
        async (data) => {
          // Test that overlapping blocks are rejected
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Test Coverage Goals

**Unit Tests**:

- API routes: 80% coverage
- Service methods: 90% coverage
- UI components: 70% coverage (focus on logic, not rendering)

**Property Tests**:

- All 13 correctness properties implemented
- Each property tested with minimum 100 iterations
- Focus on data validation, business rules, and data integrity

### Integration Testing

**End-to-End Flow**:

1. Create schedule with breaks
2. Verify schedule appears in table
3. Filter by user and date
4. Edit schedule
5. Verify changes persisted
6. Delete schedule
7. Verify schedule removed

**Integration Points**:

- Staff Schedules ↔ Capacity Management page
- Staff Schedules ↔ Breaks API
- Staff Schedules ↔ User API
- Staff Schedules ↔ Holidays (existing flow)

### Manual Testing Checklist

- [ ] Table displays all columns correctly
- [ ] Pagination controls work and are always visible
- [ ] Date filter returns correct schedules
- [ ] User filter returns correct schedules
- [ ] Create dialog opens and closes properly
- [ ] Day mode allows creating single day schedule
- [ ] Week mode allows creating schedules for multiple days
- [ ] Split schedules (multiple time blocks) can be created
- [ ] Breaks can be added to time blocks
- [ ] Overlapping time blocks are rejected with clear error
- [ ] Breaks outside time blocks are rejected with clear error
- [ ] Edit dialog loads existing schedule data
- [ ] Schedule updates persist correctly
- [ ] Delete confirmation works
- [ ] Schedule deletion works
- [ ] Loading states display during API calls
- [ ] Error messages are clear and helpful
- [ ] Accessibility: keyboard navigation works
- [ ] Accessibility: screen reader announces changes
