# Shared Utilities Documentation

This document describes the location and usage of shared utilities in the tenant portal application, following the DRY (Don't Repeat Yourself) principle.

## Overview

All duplicate code has been consolidated into shared utility files to maintain a single source of truth for common functionality. This improves maintainability, reduces bugs, and ensures consistency across the application.

## Utility Locations

### 1. Date Utilities

**Location**: `apps/tenant/lib/utils/date-utils.ts`

**Purpose**: Date formatting, parsing, and manipulation functions

**Available Functions**:

- `formatDate(date)` - Format date as "Jan 1, 2024"
- `formatDateTime(date)` - Format date with time as "Jan 1, 2024, 3:30 PM"
- `formatTime(date)` - Format time only as "3:30 PM"
- `calculateAge(dateOfBirth)` - Calculate age from date of birth
- `getRelativeTime(date)` - Get relative time like "2h ago", "3d ago"

**Usage Example**:

```typescript
import { formatDate, formatDateTime, calculateAge } from "@/lib/utils/date-utils"

const formattedDate = formatDate(new Date())
const age = calculateAge(patient.dateOfBirth)
```

### 2. Format Utilities

**Location**: `apps/tenant/lib/utils/format-utils.ts`

**Purpose**: String formatting functions for phone numbers, currency, names, addresses

**Available Functions**:

- `formatPhoneNumber(phone)` - Format phone as "(123) 456-7890"
- `formatCurrency(amount, currency, locale)` - Format currency with proper symbols
- `getInitials(firstName, lastName)` - Get initials like "JD"
- `getFullName(firstName, lastName)` - Get full name
- `getStatusColor(status)` - Get Tailwind color classes for status badges
- `formatAddress(address)` - Format address object as string

**Usage Example**:

```typescript
import { formatPhoneNumber, formatCurrency, getInitials } from "@/lib/utils/format-utils"

const phone = formatPhoneNumber("+11234567890") // "(123) 456-7890"
const price = formatCurrency(1000, "INR", "en-IN") // "₹1,000.00"
const initials = getInitials("John", "Doe") // "JD"
```

### 3. API Utilities

**Location**: `apps/tenant/lib/utils/api-utils.ts`

**Purpose**: API response formatting, error handling, logging, pagination

**Available Functions**:

- `createSuccessResponse(data, statusCode, message)` - Create standardized success response
- `createErrorResponse(error, statusCode)` - Create standardized error response
- `logError(action, error, context)` - Log errors with audit trail
- `logInfo(action, message, context)` - Log info messages
- `getPaginationParams(searchParams, tenantId)` - Extract pagination parameters
- `validateFileUpload(fileName, fileType, fileSize, tenantId)` - Validate file uploads
- `getRequestContext(request)` - Extract IP and user agent from request
- `createLogContext(request, session, action, entityType, entityId)` - Create log context

**Usage Example**:

```typescript
import { createSuccessResponse, createErrorResponse, logError } from "@/lib/utils/api-utils"

// In API routes
try {
  const data = await service.getData()
  return createSuccessResponse(data, 200, "Data fetched successfully")
} catch (error) {
  await logError("FETCH_DATA_ERROR", error, { tenantId, userId })
  return createErrorResponse("Failed to fetch data", 500)
}
```

### 4. Common Validation Schemas

**Location**: `apps/tenant/lib/validations/common.ts`

**Purpose**: Shared Zod validation schemas used across multiple features

**Available Schemas**:

- `EmailSchema` - Email validation with lowercase transformation
- `PhoneSchema` - International phone number validation
- `NameSchema` - Name validation (1-255 characters)
- `UUIDSchema` - UUID format validation
- `DateSchema` - Date validation (string or Date object)
- `DateOfBirthSchema` - Date of birth with past date validation
- `GenderSchema` - Gender enum validation
- `BloodTypeSchema` - Blood type enum validation
- `AddressSchema` - Address string validation
- `PositiveNumberSchema` - Positive number validation
- `NonNegativeNumberSchema` - Non-negative number validation
- `RequiredStringSchema` - Required string validation
- `OptionalStringSchema` - Optional string validation
- `URLSchema` - URL format validation
- `StatusSchema` - Common status enum validation
- `PrioritySchema` - Common priority enum validation
- `PaginationSchema` - Pagination parameters validation
- `SearchSchema` - Search query validation
- `DateRangeSchema` - Date range filter validation

**Helper Functions**:

- `isValidPhone(phone)` - Check if phone is valid
- `isValidEmail(email)` - Check if email is valid
- `isValidUUID(id)` - Check if UUID is valid
- `sanitizeString(input)` - Trim and remove extra spaces
- `parseDate(dateString)` - Parse and validate date string

**Usage Example**:

```typescript
import { EmailSchema, PhoneSchema, NameSchema, DateOfBirthSchema } from "@/lib/validations/common"
import { z } from "zod"

// Use in your feature-specific validation schemas
export const CreatePatientSchema = z.object({
  firstName: NameSchema,
  lastName: NameSchema,
  email: EmailSchema,
  phone: PhoneSchema,
  dateOfBirth: DateOfBirthSchema,
})
```

### 5. Common Type Definitions

**Location**: `apps/tenant/lib/types/common-types.ts`

**Purpose**: Shared TypeScript type definitions used across multiple features

**Available Types**:

#### API Response Types

- `ApiResponse<T>` - Standard API response wrapper
- `SuccessResponse` - Success response without data
- `ErrorResponse` - Error response
- `PaginatedResponse<T>` - Paginated response with data and pagination meta
- `PaginationMeta` - Pagination metadata
- `PaginationParams` - Pagination request parameters

#### Filter Types

- `BaseFilters` - Common filter fields (search, page, pageSize, sortBy, sortOrder)
- `DateRangeFilter` - Date range filter
- `StatusFilter` - Status filter

#### Entity Types

- `BaseEntity` - Common entity fields (id, tenantId, createdAt, updatedAt)
- `Timestamps` - Timestamp fields
- `SoftDelete` - Soft delete fields
- `TenantIsolation` - Tenant isolation field

#### Common Enums

- `CommonStatus` - Common status values
- `CommonPriority` - Common priority values
- `Gender` - Gender values
- `BloodType` - Blood type values

#### Utility Types

- `DeepPartial<T>` - Make all properties optional recursively
- `DeepRequired<T>` - Make all properties required recursively
- `PickByValue<T, V>` - Pick properties by value type
- `OmitByValue<T, V>` - Omit properties by value type
- `KeysOfType<T, U>` - Extract keys of specific type
- `Nullable<T>` - T | null
- `Optional<T>` - T | undefined
- `Maybe<T>` - T | null | undefined

#### Request/Response Types

- `CreateRequest<T>` - Generic create request type
- `UpdateRequest<T>` - Generic update request type
- `IdParam` - ID parameter for routes
- `TenantIdParam` - Tenant ID parameter for routes

#### Validation Types

- `ValidationError` - Validation error structure
- `ValidationResult` - Validation result with errors

#### Audit Types

- `AuditLog` - Audit log entry
- `ActivityLog` - Activity log entry

#### File Types

- `FileMetadata` - File upload metadata
- `ImageMetadata` - Image metadata
- `DocumentMetadata` - Document metadata

**Usage Example**:

```typescript
import { ApiResponse, PaginatedResponse, BaseFilters, BaseEntity } from "@/lib/types/common-types"

// Use in your feature-specific types
export interface Patient extends BaseEntity {
  firstName: string
  lastName: string
  email: string
}

export interface PatientFilters extends BaseFilters {
  gender?: string
  ageMin?: number
  ageMax?: number
}

// API response types
export type PatientResponse = ApiResponse<Patient>
export type PatientsResponse = PaginatedResponse<Patient>
```

## Migration Guide

### Before (Duplicate Code)

```typescript
// In multiple files
const formatDate = (date: Date) => {
  return date.toLocaleDateString()
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount)
}

// Duplicate validation schemas
const EmailSchema = z.string().email().toLowerCase()
const PhoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/)
```

### After (Shared Utilities)

```typescript
// Import from shared utilities
import { formatDate } from "@/lib/utils/date-utils"
import { formatCurrency } from "@/lib/utils/format-utils"
import { EmailSchema, PhoneSchema } from "@/lib/validations/common"

// Use directly
const formattedDate = formatDate(new Date())
const price = formatCurrency(1000, "INR", "en-IN")
```

## Benefits

1. **Single Source of Truth**: Each function exists in only one place
2. **Consistency**: Same formatting/validation logic across the entire application
3. **Maintainability**: Update once, apply everywhere
4. **Testability**: Test shared utilities once, benefit everywhere
5. **Reduced Bundle Size**: No duplicate code in the bundle
6. **Type Safety**: Shared types ensure consistency across features

## Rules

1. **Never duplicate utility functions** - Always check if a shared utility exists first
2. **Import from shared locations** - Use the paths documented above
3. **Extend, don't duplicate** - If you need a variation, extend the shared utility
4. **Document new utilities** - Add new shared utilities to this document
5. **Follow naming conventions** - Use clear, descriptive names for utilities

## Adding New Shared Utilities

When adding a new shared utility:

1. **Check for duplicates** - Search the codebase to see if similar functionality exists
2. **Choose the right location**:
   - Date operations → `date-utils.ts`
   - String formatting → `format-utils.ts`
   - API operations → `api-utils.ts`
   - Validation schemas → `validations/common.ts`
   - Type definitions → `types/common-types.ts`
3. **Add JSDoc comments** - Document parameters, return types, and usage
4. **Export properly** - Use named exports for better tree-shaking
5. **Update this document** - Add the new utility to the appropriate section
6. **Write tests** - Add unit tests for the new utility

## Examples

### Example 1: Using Date Utilities

```typescript
import { formatDate, formatDateTime, getRelativeTime } from '@/lib/utils/date-utils'

// In a component
const AppointmentCard = ({ appointment }) => {
  return (
    <div>
      <p>Date: {formatDate(appointment.date)}</p>
      <p>Time: {formatDateTime(appointment.date)}</p>
      <p>Created: {getRelativeTime(appointment.createdAt)}</p>
    </div>
  )
}
```

### Example 2: Using Format Utilities

```typescript
import { formatPhoneNumber, formatCurrency, getInitials } from '@/lib/utils/format-utils'

// In a component
const PatientCard = ({ patient }) => {
  return (
    <div>
      <Avatar>{getInitials(patient.firstName, patient.lastName)}</Avatar>
      <p>Phone: {formatPhoneNumber(patient.phone)}</p>
      <p>Balance: {formatCurrency(patient.balance, 'INR', 'en-IN')}</p>
    </div>
  )
}
```

### Example 3: Using Validation Schemas

```typescript
import { z } from "zod"
import { EmailSchema, PhoneSchema, NameSchema } from "@/lib/validations/common"

// Create feature-specific schema using shared schemas
export const CreateStaffSchema = z.object({
  firstName: NameSchema,
  lastName: NameSchema,
  email: EmailSchema,
  phone: PhoneSchema,
  department: z.string().min(1, "Department is required"),
  position: z.string().min(1, "Position is required"),
})
```

### Example 4: Using Common Types

```typescript
import { ApiResponse, PaginatedResponse, BaseFilters } from "@/lib/types/common-types"

// Define feature-specific types using common types
export interface Staff {
  id: string
  firstName: string
  lastName: string
  email: string
}

export interface StaffFilters extends BaseFilters {
  department?: string
  position?: string
}

// API response types
export type StaffResponse = ApiResponse<Staff>
export type StaffListResponse = PaginatedResponse<Staff>
```

### Example 5: Using API Utilities

```typescript
import { createSuccessResponse, createErrorResponse, logError } from "@/lib/utils/api-utils"

// In an API route
export async function GET(request: Request) {
  try {
    const data = await fetchData()
    return createSuccessResponse(data, 200, "Data fetched successfully")
  } catch (error) {
    await logError("FETCH_ERROR", error, { userId, tenantId })
    return createErrorResponse("Failed to fetch data", 500)
  }
}
```

## Verification

To verify no duplication remains:

1. **Search for duplicate functions**:

   ```bash
   # Search for formatDate implementations
   grep -r "formatDate.*=" apps/tenant/

   # Search for formatCurrency implementations
   grep -r "formatCurrency.*=" apps/tenant/

   # Search for duplicate validation schemas
   grep -r "EmailSchema.*=" apps/tenant/lib/validations/
   ```

2. **Check imports**:

   ```bash
   # All date formatting should import from date-utils
   grep -r "formatDate" apps/tenant/ | grep "import"

   # All currency formatting should import from format-utils
   grep -r "formatCurrency" apps/tenant/ | grep "import"
   ```

3. **Verify single source of truth**:
   - Each utility function should exist in only one file
   - All other files should import from that single location
   - No inline implementations of shared functionality

## Maintenance

This document should be updated whenever:

- New shared utilities are added
- Existing utilities are modified
- Utilities are moved to different locations
- New patterns emerge that should be shared

Last Updated: 2026-02-01
