# @healthai/testing

Shared testing utilities and configuration for all HealthAI portals.

## Installation

This package is already available in the monorepo. Add it to your portal's `package.json`:

```json
{
  "devDependencies": {
    "@healthai/testing": "*"
  }
}
```

## Usage

### 1. Setup Vitest Configuration

Create `vitest.config.ts` in your portal:

```typescript
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['@healthai/testing/setup'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', '**/*.test.ts', '**/*.config.ts']
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './')
    }
  }
})
```

### 2. Write Tests

```typescript
import { describe, it, expect } from 'vitest'
import { mockManagementDb, mockSession, createTestTenant } from '@healthai/testing'

describe('Tenant API', () => {
  it('should fetch tenant by ID', async () => {
    // Arrange
    const testTenant = createTestTenant({ id: 'tenant-1', name: 'Test Lab' })
    mockManagementDb.tenant.findUnique.mockResolvedValue(testTenant)
    
    // Act
    const result = await getTenantById('tenant-1')
    
    // Assert
    expect(result).toEqual(testTenant)
    expect(mockManagementDb.tenant.findUnique).toHaveBeenCalledWith({
      where: { id: 'tenant-1' }
    })
  })
})
```

## Available Exports

### Mocks

- `mockManagementDb` - Mock Management database client
- `mockDiagnosticDb` - Mock Diagnostic database client
- `mockApplicationDb` - Mock Application database client
- `mockGetTenantContext()` - Mock tenant context factory
- `mockGetDiagnosticTenantContext()` - Mock diagnostic context factory
- `mockSession()` - Create mock NextAuth session
- `mockAuth` - Mock NextAuth v5 auth function
- `mockUserResolverService` - Mock UserResolverService
- `mockTenantService` - Mock TenantService
- `mockAuthService` - Mock AuthService

### Fixtures

- `createTestTenant()` - Create test tenant data
- `createTestAuthIdentity()` - Create test auth identity
- `createTestLabOrder()` - Create test lab order
- `createTestPatient()` - Create test patient
- `createTestUser()` - Create test user/staff

### Helpers

- `wait(ms)` - Wait for specified milliseconds
- `createMockRequest()` - Create mock Next.js request
- `createMockResponse()` - Create mock Next.js response
- `createMockContext()` - Create mock Next.js context
- `expectToThrow()` - Assert function throws error
- `spyOnConsole()` - Spy on console methods

### Setup

- `setupTestEnvironment(portal)` - Setup portal-specific test environment
- `createTestContext()` - Create test context with all mocks

## Best Practices

1. **Reset mocks after each test** - Automatically done via `setupFiles`
2. **Use fixtures for test data** - Consistent, reusable test data
3. **Mock at the service layer** - Not at the database level when possible
4. **Test business logic, not implementation** - Focus on behavior
5. **Keep tests isolated** - No shared state between tests

## Example Test Structure

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { mockManagementDb, createTestTenant, setupTestEnvironment } from '@healthai/testing'

describe('TenantService', () => {
  setupTestEnvironment('diagnostic-center')
  
  beforeEach(() => {
    // Additional setup if needed
  })
  
  describe('findById', () => {
    it('should return tenant when found', async () => {
      // Test implementation
    })
    
    it('should return null when not found', async () => {
      // Test implementation
    })
  })
})
```

## Contributing

When adding new mocks, fixtures, or helpers:

1. Add them to the appropriate file in `src/mocks/`, `src/fixtures/`, or `src/helpers/`
2. Export them from the respective `index.ts`
3. Update this README with usage examples
4. Add JSDoc comments for IDE autocomplete
