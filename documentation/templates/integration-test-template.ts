/**
 * Integration Test Template
 * 
 * MANDATORY: All integration tests MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Test CURRENT behavior (before refactoring)
 * 3. Test MUST pass before any code changes
 * 4. Test MUST still pass after refactoring
 * 5. Cover happy path + error cases
 * 6. Use real database (not mocks)
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { testRequest, createTestUser, cleanupTestData } from '@healthai/testing'

// ============================================================================
// SECTION 1: TEST SETUP (Required)
// ============================================================================

describe('[HTTP_METHOD] /api/[ROUTE_PATH] - Integration Test', () => {
  // Test data
  let testUser: any
  let authToken: string
  let testTenantId: string
  
  // Additional test data
  // let test[Entity]: any

  // --------------------------------------------------------------------------
  // Setup: Run once before all tests
  // --------------------------------------------------------------------------
  beforeAll(async () => {
    // Create test user with authentication
    testUser = await createTestUser({
      role: '[ROLE]',  // admin, user, etc.
      tenantId: '[TENANT_ID]'  // or generate new
    })
    
    authToken = testUser.token
    testTenantId = testUser.tenantId
    
    // Create test data if needed
    // test[Entity] = await create[Entity](testTenantId, { ... })
  })

  // --------------------------------------------------------------------------
  // Cleanup: Run once after all tests
  // --------------------------------------------------------------------------
  afterAll(async () => {
    // Clean up test data
    await cleanupTestData(testTenantId)
  })

  // --------------------------------------------------------------------------
  // Reset: Run before each test (optional)
  // --------------------------------------------------------------------------
  beforeEach(async () => {
    // Reset state if needed
  })

  // ==========================================================================
  // SECTION 2: HAPPY PATH TESTS (Required)
  // ==========================================================================

  describe('Happy Path', () => {
    it('should [DESCRIBE_EXPECTED_BEHAVIOR]', async () => {
      // Arrange: Set up test data
      const requestData = {
        // [field]: [value]
      }

      // Act: Make API request
      const response = await testRequest
        .[http_method]('/api/[route_path]')
        .set('Authorization', `Bearer ${authToken}`)
        .send(requestData)

      // Assert: Verify response
      expect(response.status).toBe([EXPECTED_STATUS])
      expect(response.body).toHaveProperty('[EXPECTED_FIELD]')
      
      // Verify response structure
      expect(response.body).toMatchObject({
        // [field]: expect.[matcher]()
      })
      
      // Verify database state (if applicable)
      // const dbRecord = await getFromDatabase(...)
      // expect(dbRecord).toMatchObject({ ... })
    })

    it('should [DESCRIBE_ANOTHER_BEHAVIOR]', async () => {
      // Additional happy path test
    })
  })

  // ==========================================================================
  // SECTION 3: VALIDATION TESTS (Required)
  // ==========================================================================

  describe('Validation', () => {
    it('should return 400 when [FIELD] is missing', async () => {
      const invalidData = {
        // Missing required field
      }

      const response = await testRequest
        .[http_method]('/api/[route_path]')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error')
      expect(response.body.error).toContain('[FIELD]')
    })

    it('should return 400 when [FIELD] is invalid', async () => {
      const invalidData = {
        [field]: '[INVALID_VALUE]'
      }

      const response = await testRequest
        .[http_method]('/api/[route_path]')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error')
    })
  })

  // ==========================================================================
  // SECTION 4: AUTHENTICATION TESTS (Required)
  // ==========================================================================

  describe('Authentication', () => {
    it('should return 401 when not authenticated', async () => {
      const response = await testRequest
        .[http_method]('/api/[route_path]')
        // No Authorization header

      expect(response.status).toBe(401)
      expect(response.body).toHaveProperty('error')
      expect(response.body.error).toContain('Unauthorized')
    })

    it('should return 401 with invalid token', async () => {
      const response = await testRequest
        .[http_method]('/api/[route_path]')
        .set('Authorization', 'Bearer invalid-token')

      expect(response.status).toBe(401)
    })
  })

  // ==========================================================================
  // SECTION 5: AUTHORIZATION TESTS (If Applicable)
  // ==========================================================================

  describe('Authorization', () => {
    it('should return 403 when user lacks permission', async () => {
      // Create user with insufficient permissions
      const limitedUser = await createTestUser({
        role: 'viewer',
        tenantId: testTenantId
      })

      const response = await testRequest
        .[http_method]('/api/[route_path]')
        .set('Authorization', `Bearer ${limitedUser.token}`)

      expect(response.status).toBe(403)
      expect(response.body).toHaveProperty('error')
    })
  })

  // ==========================================================================
  // SECTION 6: ERROR HANDLING TESTS (Required)
  // ==========================================================================

  describe('Error Handling', () => {
    it('should return 404 when resource not found', async () => {
      const response = await testRequest
        .[http_method]('/api/[route_path]/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)

      expect(response.status).toBe(404)
      expect(response.body).toHaveProperty('error')
      expect(response.body.error).toContain('not found')
    })

    it('should return 500 on server error', async () => {
      // Trigger server error (if possible)
      // Example: Invalid database state, network error, etc.
    })
  })

  // ==========================================================================
  // SECTION 7: EDGE CASES (Required)
  // ==========================================================================

  describe('Edge Cases', () => {
    it('should handle [EDGE_CASE_1]', async () => {
      // Test edge case
      // Example: Empty array, null values, boundary values, etc.
    })

    it('should handle [EDGE_CASE_2]', async () => {
      // Test another edge case
    })
  })

  // ==========================================================================
  // SECTION 8: BUSINESS LOGIC TESTS (If Applicable)
  // ==========================================================================

  describe('Business Logic', () => {
    it('should [DESCRIBE_BUSINESS_RULE]', async () => {
      // Test specific business rule
      // Example: Discount calculation, status transitions, etc.
    })
  })

  // ==========================================================================
  // SECTION 9: SIDE EFFECTS TESTS (If Applicable)
  // ==========================================================================

  describe('Side Effects', () => {
    it('should emit [EVENT_NAME] event', async () => {
      // Test that side effects occur
      // Example: Socket.IO events, notifications, etc.
    })

    it('should update related [ENTITY]', async () => {
      // Test cascading updates
    })
  })
})

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Test setup complete
// [ ] Section 2: Happy path tests (at least 1)
// [ ] Section 3: Validation tests (at least 2)
// [ ] Section 4: Authentication tests (at least 1)
// [ ] Section 5: Authorization tests (if applicable)
// [ ] Section 6: Error handling tests (at least 1)
// [ ] Section 7: Edge cases (at least 2)
// [ ] Section 8: Business logic tests (if applicable)
// [ ] Section 9: Side effects tests (if applicable)
// [ ] All tests pass
// [ ] Tests use real database (not mocks)
// [ ] Cleanup after tests
// [ ] Clear test descriptions

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: GET /api/tests

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { testRequest, createTestUser, cleanupTestData } from '@healthai/testing'

describe('GET /api/tests - Integration Test', () => {
  let testUser: any
  let authToken: string

  beforeAll(async () => {
    testUser = await createTestUser({ role: 'admin' })
    authToken = testUser.token
  })

  afterAll(async () => {
    await cleanupTestData(testUser.tenantId)
  })

  describe('Happy Path', () => {
    it('should return list of active tests with parameters', async () => {
      const response = await testRequest
        .get('/api/tests')
        .set('Authorization', `Bearer ${authToken}`)

      expect(response.status).toBe(200)
      expect(Array.isArray(response.body)).toBe(true)
      
      if (response.body.length > 0) {
        const test = response.body[0]
        expect(test).toHaveProperty('id')
        expect(test).toHaveProperty('name')
        expect(test).toHaveProperty('code')
        expect(test).toHaveProperty('isActive')
        expect(test).toHaveProperty('parameters')
        expect(Array.isArray(test.parameters)).toBe(true)
      }
    })

    it('should return only active tests', async () => {
      const response = await testRequest
        .get('/api/tests')
        .set('Authorization', `Bearer ${authToken}`)

      expect(response.status).toBe(200)
      response.body.forEach((test: any) => {
        expect(test.isActive).toBe(true)
      })
    })
  })

  describe('Authentication', () => {
    it('should return 401 without authentication', async () => {
      const response = await testRequest.get('/api/tests')
      expect(response.status).toBe(401)
    })
  })

  describe('Edge Cases', () => {
    it('should return tests sorted by name', async () => {
      const response = await testRequest
        .get('/api/tests')
        .set('Authorization', `Bearer ${authToken}`)

      expect(response.status).toBe(200)
      
      if (response.body.length > 1) {
        const names = response.body.map((t: any) => t.name)
        const sortedNames = [...names].sort()
        expect(names).toEqual(sortedNames)
      }
    })
  })
})
*/
