/**
 * API Contract Template (Contract-First Development)
 * 
 * PURPOSE: Define API contract BEFORE implementation
 * This contract serves as the source of truth for:
 * - Frontend developers (what to expect)
 * - Backend developers (what to implement)
 * - QA testers (what to validate)
 * 
 * WORKFLOW:
 * 1. Human creates UI mockup
 * 2. AI extracts this contract from mockup
 * 3. Human reviews and approves contract (CHECKPOINT 1)
 * 4. AI generates backend/frontend scaffolds
 * 5. Human reviews scaffolds (CHECKPOINT 2)
 * 6. AI implements functionality
 * 
 * AI AGENT RULES:
 * 1. Extract contract from UI mockup/requirements
 * 2. Be explicit about ALL fields and types
 * 3. Document ALL validation rules
 * 4. Include example requests/responses
 * 5. Mark human touchpoints clearly
 * 6. Wait for human approval before proceeding
 */

// ============================================================================
// HUMAN TOUCHPOINT #1: CONTRACT DEFINITION
// ============================================================================
// 🚨 STOP: Human must review and approve this contract before proceeding
// 
// Review Questions:
// - Does this match the UI mockup?
// - Are all required fields present?
// - Are field types correct?
// - Are validation rules appropriate?
// - Are error cases covered?
// 
// Once approved, AI can proceed to scaffold generation
// ============================================================================

// ============================================================================
// SECTION 1: API METADATA
// ============================================================================

export const API_CONTRACT = {
  /**
   * API Endpoint
   */
  endpoint: '/api/v1/[RESOURCE_PATH]',
  
  /**
   * HTTP Method
   */
  method: '[GET|POST|PUT|PATCH|DELETE]',
  
  /**
   * API Version
   */
  version: 'v1',
  
  /**
   * Feature Name
   */
  feature: '[FEATURE_NAME]',
  
  /**
   * Description
   */
  description: '[WHAT_THIS_API_DOES]',
  
  /**
   * Authentication Required
   */
  requiresAuth: true,
  
  /**
   * Required Roles
   */
  requiredRoles: ['[ROLE_1]', '[ROLE_2]'],
  
  /**
   * Rate Limit
   */
  rateLimit: {
    requests: 60,
    window: '1m'
  },
  
  /**
   * Cache Strategy
   */
  cache: {
    enabled: false,
    ttl: 0
  }
} as const

// ============================================================================
// SECTION 2: REQUEST CONTRACT
// ============================================================================

/**
 * Request URL Parameters
 * 
 * Example: /api/v1/patients/:patientId/appointments/:appointmentId
 */
export interface RequestParams {
  // [paramName]: string
  // Example: patientId: string
}

/**
 * Request Query Parameters
 * 
 * Example: ?page=1&limit=10&status=active
 */
export interface RequestQuery {
  // [queryName]?: string | number | boolean
  // Example: page?: number
  // Example: limit?: number
  // Example: status?: 'active' | 'inactive'
}

/**
 * Request Body
 * 
 * Define ALL fields that can be sent in request body
 */
export interface RequestBody {
  // Required fields
  // [fieldName]: [type]
  
  // Optional fields
  // [fieldName]?: [type]
  
  // Nested objects
  // [objectName]: {
  //   [nestedField]: [type]
  // }
  
  // Arrays
  // [arrayName]: [type][]
}

/**
 * Request Validation Rules
 * 
 * Document ALL validation rules here
 */
export const VALIDATION_RULES = {
  // [fieldName]: {
  //   required: boolean
  //   type: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object'
  //   minLength?: number
  //   maxLength?: number
  //   min?: number
  //   max?: number
  //   pattern?: string
  //   enum?: string[]
  //   custom?: string // Describe custom validation
  // }
  
  // Example:
  // firstName: {
  //   required: true,
  //   type: 'string',
  //   minLength: 1,
  //   maxLength: 50,
  //   pattern: '^[a-zA-Z ]+$'
  // },
  // email: {
  //   required: true,
  //   type: 'string',
  //   pattern: '^[^@]+@[^@]+\\.[^@]+$'
  // },
  // age: {
  //   required: false,
  //   type: 'number',
  //   min: 0,
  //   max: 120
  // }
} as const

// ============================================================================
// SECTION 3: RESPONSE CONTRACT
// ============================================================================

/**
 * Success Response (200/201)
 * 
 * Define EXACT structure of successful response
 */
export interface SuccessResponse {
  // Single resource
  // [fieldName]: [type]
  
  // List of resources
  // data: [ResourceType][]
  // pagination: {
  //   page: number
  //   limit: number
  //   total: number
  //   totalPages: number
  // }
  
  // Creation response
  // id: string
  // message: string
}

/**
 * Error Response (4xx/5xx)
 * 
 * Define EXACT structure of error responses
 */
export interface ErrorResponse {
  error: string
  message: string
  details?: Array<{
    field: string
    message: string
  }>
  requestId?: string
}

/**
 * Response Status Codes
 * 
 * Document ALL possible status codes and when they occur
 */
export const STATUS_CODES = {
  // Success codes
  200: 'OK - Request successful',
  201: 'Created - Resource created successfully',
  204: 'No Content - Resource deleted successfully',
  
  // Client error codes
  400: 'Bad Request - Validation error or malformed request',
  401: 'Unauthorized - Authentication required or invalid',
  403: 'Forbidden - Insufficient permissions',
  404: 'Not Found - Resource does not exist',
  409: 'Conflict - Resource conflict (duplicate, constraint violation)',
  422: 'Unprocessable Entity - Semantic validation error',
  
  // Server error codes
  500: 'Internal Server Error - Unexpected server error',
  503: 'Service Unavailable - Temporary unavailability'
} as const

// ============================================================================
// SECTION 4: EXAMPLE REQUESTS & RESPONSES
// ============================================================================

/**
 * Example Request
 * 
 * Provide realistic example of API request
 */
export const EXAMPLE_REQUEST = {
  method: '[METHOD]',
  url: '/api/v1/[RESOURCE_PATH]',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  },
  body: {
    // Example request body
  }
}

/**
 * Example Success Response
 * 
 * Provide realistic example of successful response
 */
export const EXAMPLE_SUCCESS_RESPONSE = {
  status: 200,
  body: {
    // Example response body
  }
}

/**
 * Example Error Response
 * 
 * Provide realistic example of error response
 */
export const EXAMPLE_ERROR_RESPONSE = {
  status: 400,
  body: {
    error: 'Validation error',
    message: 'Invalid request data',
    details: [
      {
        field: '[fieldName]',
        message: '[Error message]'
      }
    ]
  }
}

// ============================================================================
// SECTION 5: BUSINESS RULES
// ============================================================================

/**
 * Business Rules
 * 
 * Document ALL business logic rules that apply to this API
 */
export const BUSINESS_RULES = [
  // '[RULE_1]',
  // '[RULE_2]',
  // '[RULE_3]',
  
  // Example:
  // 'Patient must be at least 18 years old',
  // 'Appointment duration must be in 15-minute increments',
  // 'Cannot schedule appointments in the past',
  // 'Maximum 10 appointments per day per provider'
]

/**
 * Side Effects
 * 
 * Document ALL side effects of this API call
 */
export const SIDE_EFFECTS = [
  // '[SIDE_EFFECT_1]',
  // '[SIDE_EFFECT_2]',
  
  // Example:
  // 'Sends confirmation email to patient',
  // 'Creates notification for provider',
  // 'Updates patient last visit date',
  // 'Triggers reminder scheduling'
]

// ============================================================================
// SECTION 6: DEPENDENCIES
// ============================================================================

/**
 * External Dependencies
 * 
 * List ALL external services/APIs this endpoint depends on
 */
export const DEPENDENCIES = {
  // services: ['[SERVICE_NAME]'],
  // apis: ['[EXTERNAL_API]'],
  // integrations: ['[INTEGRATION_NAME]'],
  
  // Example:
  // services: ['TwilioService', 'EmailService'],
  // apis: ['Insurance Verification API'],
  // integrations: ['Razorpay Payment Gateway']
}

/**
 * Database Tables
 * 
 * List ALL database tables this endpoint reads/writes
 */
export const DATABASE_TABLES = {
  // reads: ['[TABLE_NAME]'],
  // writes: ['[TABLE_NAME]'],
  
  // Example:
  // reads: ['Patient', 'Provider', 'Appointment'],
  // writes: ['Appointment', 'Notification']
}

// ============================================================================
// SECTION 7: TESTING REQUIREMENTS
// ============================================================================

/**
 * Test Cases
 * 
 * Define ALL test cases that must pass
 */
export const TEST_CASES = [
  // {
  //   name: '[TEST_NAME]',
  //   description: '[WHAT_IS_BEING_TESTED]',
  //   input: { /* test input */ },
  //   expectedOutput: { /* expected output */ },
  //   expectedStatus: 200
  // },
  
  // Example:
  // {
  //   name: 'Create patient with valid data',
  //   description: 'Should create patient when all required fields are provided',
  //   input: {
  //     firstName: 'John',
  //     lastName: 'Doe',
  //     phone: '+1234567890',
  //     dateOfBirth: '1990-01-01',
  //     gender: 'male'
  //   },
  //   expectedOutput: {
  //     id: 'patient-123',
  //     message: 'Patient created successfully'
  //   },
  //   expectedStatus: 201
  // },
  // {
  //   name: 'Reject invalid phone number',
  //   description: 'Should return 400 when phone number is invalid',
  //   input: {
  //     firstName: 'John',
  //     lastName: 'Doe',
  //     phone: 'invalid',
  //     dateOfBirth: '1990-01-01',
  //     gender: 'male'
  //   },
  //   expectedOutput: {
  //     error: 'Validation error',
  //     details: [
  //       { field: 'phone', message: 'Invalid phone number' }
  //     ]
  //   },
  //   expectedStatus: 400
  // }
]

/**
 * Edge Cases
 * 
 * Document ALL edge cases to test
 */
export const EDGE_CASES = [
  // '[EDGE_CASE_1]',
  // '[EDGE_CASE_2]',
  
  // Example:
  // 'Empty request body',
  // 'Missing required fields',
  // 'Invalid field types',
  // 'Duplicate resource',
  // 'Resource not found',
  // 'Unauthorized access',
  // 'Tenant isolation violation'
]

// ============================================================================
// SECTION 8: PERFORMANCE REQUIREMENTS
// ============================================================================

/**
 * Performance Requirements
 * 
 * Define performance expectations
 */
export const PERFORMANCE = {
  // Response time targets
  p50: '< 100ms',
  p95: '< 200ms',
  p99: '< 500ms',
  
  // Throughput
  requestsPerSecond: 100,
  
  // Database queries
  maxQueries: 5,
  
  // Payload size
  maxRequestSize: '1MB',
  maxResponseSize: '5MB'
}

// ============================================================================
// SECTION 9: SECURITY REQUIREMENTS
// ============================================================================

/**
 * Security Requirements
 * 
 * Document ALL security considerations
 */
export const SECURITY = {
  // Authentication
  authentication: 'JWT Bearer token required',
  
  // Authorization
  authorization: 'Role-based access control',
  
  // Tenant isolation
  tenantIsolation: 'All queries filtered by tenantId',
  
  // Input sanitization
  inputSanitization: 'All inputs validated and sanitized',
  
  // Rate limiting
  rateLimiting: '60 requests per minute per user',
  
  // Sensitive data
  sensitiveFields: [
    // '[FIELD_NAME]',
    // Example: 'password', 'ssn', 'creditCard'
  ],
  
  // Audit logging
  auditLogging: true
}

// ============================================================================
// HUMAN TOUCHPOINT #2: CONTRACT APPROVAL
// ============================================================================
// 🚨 CHECKPOINT: Human must approve this contract before implementation
// 
// Approval Checklist:
// [ ] All fields match UI mockup
// [ ] Validation rules are correct
// [ ] Business rules are complete
// [ ] Test cases cover all scenarios
// [ ] Performance requirements are realistic
// [ ] Security requirements are adequate
// [ ] No missing fields or edge cases
// 
// Once approved, AI can proceed to:
// 1. Generate backend scaffold (service + API route)
// 2. Generate frontend scaffold (component + API client)
// 3. Generate test scaffold (unit + integration tests)
// ============================================================================

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: API metadata complete
// [ ] Section 2: Request contract defined
// [ ] Section 3: Response contract defined
// [ ] Section 4: Examples provided
// [ ] Section 5: Business rules documented
// [ ] Section 6: Dependencies listed
// [ ] Section 7: Test cases defined
// [ ] Section 8: Performance requirements set
// [ ] Section 9: Security requirements documented
// [ ] Human touchpoints marked
// [ ] All placeholders filled
// [ ] Contract matches UI mockup
// [ ] Ready for human review

// ============================================================================
// NEXT STEPS AFTER APPROVAL
// ============================================================================
// 1. AI generates backend scaffold:
//    - Service class (packages/services/src/dental/[feature]/[feature].service.ts)
//    - API route (apps/dental/app/api/v1/[resource]/route.ts)
//    - Validation schema ([feature].validation.ts)
//    - Types ([feature].types.ts)
// 
// 2. AI generates frontend scaffold:
//    - Component (apps/dental/components/[feature]/[Component].tsx)
//    - API client hook (apps/dental/hooks/use-[feature].ts)
// 
// 3. AI generates test scaffold:
//    - Service tests ([feature].service.test.ts)
//    - API tests ([feature].api.test.ts)
//    - Component tests ([Component].test.tsx)
// 
// 4. Human reviews scaffolds (CHECKPOINT 2)
// 
// 5. AI implements functionality
// 
// 6. Human performs functional testing (CHECKPOINT 3)
// 
// 7. Human performs UX validation (CHECKPOINT 4)
// 
// 8. Human gives final approval (CHECKPOINT 5)
