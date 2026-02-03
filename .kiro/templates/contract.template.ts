/**
 * API Contract Template
 * 
 * This template defines the API contract for a feature.
 * It serves as the source of truth for both frontend and backend implementation.
 * 
 * HUMAN TOUCHPOINT: Review this contract before implementation begins
 * Checkpoint: contract-review.md
 */

// ═══════════════════════════════════════════════════════════
// FEATURE: {FEATURE_NAME}
// ═══════════════════════════════════════════════════════════

/**
 * API Endpoints
 */
export const API_ENDPOINTS = {
  // List endpoint
  list: {
    method: 'GET' as const,
    path: '/api/v1/{resource}',
    description: 'List all {resource} with pagination',
    
    // Query parameters
    queryParams: {
      page: { type: 'number', default: 1, description: 'Page number' },
      limit: { type: 'number', default: 10, description: 'Items per page (10, 20, 50, 100)' },
      search: { type: 'string', optional: true, description: 'Search query' },
      sortBy: { type: 'string', optional: true, description: 'Sort field' },
      order: { type: 'asc' | 'desc', optional: true, description: 'Sort order' },
      // Add filters here
    },
    
    // Response format
    response: {
      success: {
        status: 200,
        body: {
          data: 'Array<{Resource}>',
          pagination: {
            page: 'number',
            limit: 'number',
            total: 'number',
            totalPages: 'number',
            hasNext: 'boolean',
            hasPrev: 'boolean',
          },
        },
      },
      errors: {
        401: 'Unauthorized',
        500: 'Internal server error',
      },
    },
  },
  
  // Get single endpoint
  get: {
    method: 'GET' as const,
    path: '/api/v1/{resource}/{id}',
    description: 'Get single {resource} by ID',
    
    // Path parameters
    pathParams: {
      id: { type: 'string', description: 'Resource ID' },
    },
    
    // Response format
    response: {
      success: {
        status: 200,
        body: '{Resource}',
      },
      errors: {
        401: 'Unauthorized',
        404: 'Not found',
        500: 'Internal server error',
      },
    },
  },
  
  // Create endpoint
  create: {
    method: 'POST' as const,
    path: '/api/v1/{resource}',
    description: 'Create new {resource}',
    
    // Request body
    requestBody: {
      // Define required fields
      field1: { type: 'string', required: true, validation: 'min 1, max 50' },
      field2: { type: 'string', required: true, validation: 'email format' },
      field3: { type: 'Date', required: true, validation: 'not in future' },
      // Add more fields
    },
    
    // Response format
    response: {
      success: {
        status: 201,
        body: {
          id: 'string',
          message: 'string',
          // Include created resource
        },
      },
      errors: {
        400: 'Validation error',
        401: 'Unauthorized',
        409: 'Conflict (duplicate)',
        500: 'Internal server error',
      },
    },
  },
  
  // Update endpoint
  update: {
    method: 'PUT' as const,
    path: '/api/v1/{resource}/{id}',
    description: 'Update {resource}',
    
    // Path parameters
    pathParams: {
      id: { type: 'string', description: 'Resource ID' },
    },
    
    // Request body (same as create, but all optional)
    requestBody: {
      field1: { type: 'string', optional: true, validation: 'min 1, max 50' },
      field2: { type: 'string', optional: true, validation: 'email format' },
      // Add more fields
    },
    
    // Response format
    response: {
      success: {
        status: 200,
        body: {
          id: 'string',
          message: 'string',
          // Include updated resource
        },
      },
      errors: {
        400: 'Validation error',
        401: 'Unauthorized',
        404: 'Not found',
        409: 'Conflict',
        500: 'Internal server error',
      },
    },
  },
  
  // Delete endpoint
  delete: {
    method: 'DELETE' as const,
    path: '/api/v1/{resource}/{id}',
    description: 'Delete {resource}',
    
    // Path parameters
    pathParams: {
      id: { type: 'string', description: 'Resource ID' },
    },
    
    // Response format
    response: {
      success: {
        status: 200,
        body: {
          id: 'string',
          message: 'string',
        },
      },
      errors: {
        401: 'Unauthorized',
        404: 'Not found',
        409: 'Conflict (has dependencies)',
        500: 'Internal server error',
      },
    },
  },
};

/**
 * Data Types
 */
export interface {Resource} {
  id: string;
  tenantId: string;
  
  // Add fields here
  field1: string;
  field2: string;
  field3: Date;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

export interface Create{Resource}Input {
  // Required fields only
  field1: string;
  field2: string;
  field3: Date;
}

export interface Update{Resource}Input {
  // All fields optional
  field1?: string;
  field2?: string;
  field3?: Date;
}

/**
 * Validation Rules
 */
export const VALIDATION_RULES = {
  field1: {
    required: true,
    minLength: 1,
    maxLength: 50,
    errorMessage: 'Field1 must be 1-50 characters',
  },
  field2: {
    required: true,
    format: 'email',
    errorMessage: 'Invalid email format',
  },
  field3: {
    required: true,
    maxDate: 'today',
    errorMessage: 'Date cannot be in the future',
  },
};

/**
 * Business Logic Requirements
 */
export const BUSINESS_RULES = {
  // Define business rules here
  tenantIsolation: 'All queries must filter by tenantId',
  uniqueConstraints: ['field2 must be unique per tenant'],
  cascadeDelete: 'Cannot delete if has related records',
  
  // Dental-specific rules (if applicable)
  toothNumbers: 'Must be 1-32',
  procedureCodes: 'Must be valid ADA codes',
  operatoryAssignment: 'Check availability before assignment',
};

/**
 * Security Requirements
 */
export const SECURITY_REQUIREMENTS = {
  authentication: 'Required for all endpoints',
  authorization: {
    list: ['dentist', 'hygienist', 'admin'],
    get: ['dentist', 'hygienist', 'admin'],
    create: ['dentist', 'admin'],
    update: ['dentist', 'admin'],
    delete: ['admin'],
  },
  tenantIsolation: 'Enforced at database level',
  inputValidation: 'Zod schemas for all inputs',
  auditLogging: 'Log all create/update/delete operations',
};

/**
 * Performance Requirements
 */
export const PERFORMANCE_REQUIREMENTS = {
  listEndpoint: 'Response time < 200ms (p95)',
  getEndpoint: 'Response time < 100ms (p95)',
  createEndpoint: 'Response time < 300ms (p95)',
  updateEndpoint: 'Response time < 300ms (p95)',
  deleteEndpoint: 'Response time < 200ms (p95)',
  
  pagination: 'Default 10 records, max 100',
  caching: 'SWR on frontend, 5 second deduplication',
};

/**
 * UI/UX Requirements
 */
export const UX_REQUIREMENTS = {
  listView: {
    defaultPageSize: 10,
    pageSizeOptions: [10, 20, 50, 100],
    alwaysShowPagination: true,
    searchPlaceholder: 'Search {resource}...',
    emptyState: 'No {resource} yet. Click "New {Resource}" to get started.',
  },
  
  createForm: {
    requiredFieldsMarked: true,
    validationOnBlur: true,
    errorMessagesInline: true,
    successMessage: '{Resource} created successfully',
    redirectAfterCreate: 'detail view',
  },
  
  updateForm: {
    prefilledWithCurrentData: true,
    optimisticUpdate: true,
    successMessage: '{Resource} updated successfully',
  },
  
  deleteAction: {
    confirmationDialog: true,
    confirmationMessage: 'Are you sure you want to delete this {resource}?',
    successMessage: '{Resource} deleted successfully',
  },
};

// ═══════════════════════════════════════════════════════════
// HUMAN TOUCHPOINT CHECKLIST
// ═══════════════════════════════════════════════════════════

/**
 * Before approving this contract, verify:
 * 
 * [ ] API endpoints follow RESTful conventions
 * [ ] Request/response formats are clear
 * [ ] Validation rules are comprehensive
 * [ ] Business logic requirements are complete
 * [ ] Security requirements are defined
 * [ ] Performance requirements are realistic
 * [ ] UI/UX requirements match mockup
 * [ ] Dental-specific requirements captured (if applicable)
 * [ ] Tenant isolation enforced
 * [ ] No cross-domain dependencies
 * 
 * See: .kiro/checkpoints/contract-review.md
 */
