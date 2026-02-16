# Code Quality Standards - MANDATORY

This document defines non-negotiable code quality standards. These are not suggestions - they are requirements for every line of code generated.

## Core Principle

Write code as a senior developer with 15+ years of experience would. No shortcuts. No "good enough". Production-ready from the first keystroke.

## Before Writing ANY Code

1. **Read existing code first** - Understand patterns already in use
2. **Identify reusable utilities** - Check if similar logic exists elsewhere
3. **Plan the structure** - Think before typing

## DRY (Don't Repeat Yourself) - ZERO TOLERANCE

### Constants

- ANY value used more than once MUST be extracted to a constant
- Constants go at the TOP of the file or in a dedicated config module
- URLs, error messages, magic numbers, status codes - ALL must be constants

```typescript
// ❌ NEVER DO THIS
const redirectUrl = `${baseUrl}/callback`;
// ... 50 lines later ...
const redirectUrl = `${baseUrl}/callback`; // DUPLICATE!

// ✅ ALWAYS DO THIS
const REDIRECT_URL = `${baseUrl}/callback`;
// Use REDIRECT_URL everywhere
```

### Logic

- If you write similar code twice, STOP and extract to a function
- Before writing a utility function, check if one exists in:
  - `packages/services/src/` (shared services)
  - `lib/utils.ts` (app utilities)
  - `@healthai/*` packages

## Function Design

### Size Limits

- Maximum 30 lines per function (excluding JSDoc comments and inline comments)
- JSDoc comments are REQUIRED and do NOT count toward line limits
- If function logic exceeds 30 lines, split into smaller focused functions

### Documentation Requirements

**ALL code must have JSDoc documentation** - This is non-negotiable for:

- Functions and methods
- API routes and handlers
- React components
- Services and repositories
- Contracts (schemas and types)
- Error classes
- Utility functions
- Constants (when non-obvious)

JSDoc should include:

- Brief description of what the code does
- `@param` tags for all parameters
- `@returns` tag describing return value
- `@throws` tag if function can throw errors
- `@example` tag showing typical usage
- For React components: `@component` tag and prop descriptions

````typescript
// ✅ CORRECT - Function with JSDoc
/**
 * Retrieves user by ID with role information
 *
 * @param userId - Unique identifier for the user
 * @param includeRoles - Whether to include role details
 * @returns User object with optional roles
 * @throws {UserNotFoundError} If user doesn't exist
 *
 * @example
 * ```typescript
 * const user = await getUserById('user_123', true)
 * console.log(user.roles)
 * ```
 */
export async function getUserById(
  userId: string,
  includeRoles = false,
): Promise<UserWithRoles> {
  // Function logic here (max 30 lines)
}

// ✅ CORRECT - API Route with JSDoc
/**
 * GET /api/v1/patients
 *
 * Retrieves paginated list of patients for the current tenant
 * Supports filtering by status, search term, and date range
 *
 * @route GET /api/v1/patients
 * @access Requires authentication and patient:read permission
 * @returns {PatientListResponse} Paginated patient list with metadata
 *
 * @example
 * GET /api/v1/patients?status=active&page=1&pageSize=20
 */
export async function GET(request: NextRequest) {
  // Handler logic
}

// ✅ CORRECT - React Component with JSDoc
/**
 * Patient registration form component
 *
 * Handles new patient registration with validation and submission
 * Includes personal details, contact info, and emergency contacts
 *
 * @component
 * @param {PatientFormProps} props - Component props
 * @param {Function} props.onSuccess - Callback after successful registration
 * @param {Function} props.onCancel - Callback when form is cancelled
 *
 * @example
 * ```tsx
 * <PatientForm
 *   onSuccess={() => router.push('/patients')}
 *   onCancel={() => router.back()}
 * />
 * ```
 */
export function PatientForm({ onSuccess, onCancel }: PatientFormProps) {
  // Component logic
}

// ✅ CORRECT - Service with JSDoc
/**
 * Patient Service
 *
 * Handles all patient-related business logic including CRUD operations,
 * search, and patient record management with tenant isolation
 *
 * @class PatientService
 */
export class PatientService {
  /**
   * Creates a new patient record
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Patient creation data
   * @returns Created patient with generated ID
   * @throws {PatientError} If validation fails or duplicate found
   */
  static async create(
    tenantId: string,
    data: CreatePatientRequest,
  ): Promise<PatientResponse> {
    // Method logic
  }
}

// ✅ CORRECT - Error Class with JSDoc
/**
 * Patient-specific error class
 *
 * Used for all patient domain errors with standardized error codes
 *
 * @extends {Error}
 * @example
 * ```typescript
 * throw new PatientError(
 *   PatientErrorCodes.NF_NOT_FOUND,
 *   'Patient not found'
 * )
 * ```
 */
export class PatientError extends Error {
  // Error class implementation
}

// ✅ CORRECT - Schema with JSDoc
/**
 * Patient creation request schema
 *
 * Validates all required fields for patient registration
 * Includes India-specific validations (phone, Aadhaar, etc.)
 *
 * @schema
 */
export const createPatientRequestSchema = z.object({
  // Schema definition
});
````

### Single Responsibility

- One function = one job
- If you need "and" to describe what it does, split it

### Naming

- Function names should describe WHAT it does, not HOW
- `getUserById` not `queryDatabaseForUser`

### Early Returns

```typescript
// ❌ NEVER - nested conditionals
function process(user) {
  if (user) {
    if (user.isActive) {
      if (user.hasPermission) {
        // actual logic buried here
      }
    }
  }
}

// ✅ ALWAYS - early returns
function process(user) {
  if (!user) return null;
  if (!user.isActive) return null;
  if (!user.hasPermission) return null;

  // actual logic at top level
}
```

## Error Handling

### Domain-Specific Errors

- Use error classes from `*.errors.ts` files
- Never throw generic `Error('message')`

### No Silent Failures

- Every catch block must either:
  - Re-throw with context
  - Log and handle gracefully
  - Return a meaningful error response

### Consistent Format

```typescript
// ✅ Standard error response
return {
  success: false,
  error: {
    code: "DOMAIN_ERROR_CODE",
    message: "Human readable message",
    timestamp: new Date().toISOString(),
  },
};
```

## TypeScript Standards

### No `any`

- NEVER use `any` type
- Use `unknown` if type is truly unknown, then narrow it

### Explicit Return Types

- All exported functions must have explicit return types

### Strict Null Checks

- Handle null/undefined explicitly
- Use optional chaining and nullish coalescing

## Code Organization

### File Structure

```typescript
// 1. Imports (external, then internal, then relative)
// 2. Constants and types
// 3. Helper functions (private)
// 4. Main exports (public API)
```

### File Size

- Maximum 300 lines per file
- If larger, split by responsibility

## Self-Review Checklist

Before marking ANY task complete, verify:

- [ ] No duplicate constants or magic values
- [ ] No repeated logic blocks
- [ ] All functions under 30 lines (excluding JSDoc)
- [ ] No `any` types
- [ ] Error handling is consistent
- [ ] Existing utilities are reused
- [ ] Code follows patterns in the codebase
- [ ] **ALL code has proper JSDoc documentation**
- [ ] JSDoc includes description, params, returns, and examples
- [ ] Components have `@component` tag and prop descriptions
- [ ] API routes have `@route` and `@access` tags
- [ ] Services and classes have class-level documentation

## When Unsure

If there's ambiguity about the right approach:

1. STOP and ask the user
2. Present options with trade-offs
3. Let the user decide

Do NOT make assumptions. Do NOT take shortcuts to "just get it working".

## Quality Over Speed

Taking 5 extra minutes to write clean code saves hours of debugging and refactoring later. Never sacrifice quality for speed.
