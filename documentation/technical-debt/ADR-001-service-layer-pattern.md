# ADR-001: Service Layer Pattern
**Status**: Accepted  
**Date**: 2026-01-12  
**Context**: Platform Standards §3.1
---
## Context
The HealthAI Platform has multiple portals accessing different databases (Management, Application, Diagnostic). We need consistent data access patterns to:
1. **Enable Testing**: Mock services instead of databases
2. **Enforce Business Logic**: Centralize validation and rules
3. **Maintain Consistency**: Same patterns across all portals
4. **Support Multi-Tenancy**: Proper tenant context handling
### Current Problems
- Direct database imports bypass business logic
- Inconsistent patterns across portals
- Hard to test (can't mock database)
- Tenant context violations
---
## Decision
**All database access MUST go through the service layer or factory functions.**
### Allowed Patterns
#### ✅ Pattern 1: Use Service Layer (Preferred)
```typescript
import { LabOrderService } from '@healthai/services'
// Service handles tenant context, validation, business logic
const orders = await LabOrderService.findMany(tenantId, { 
  status: 'pending' 
})
```
**Benefits**:
- Business logic centralized
- Easy to test (mock service)
- Consistent validation
- Audit logging built-in
#### ✅ Pattern 2: Use Context Factory
```typescript
import { getDiagnosticTenantContext } from '@healthai/database'
// Factory ensures proper connection pooling and tenant isolation
const { db } = await getDiagnosticTenantContext(tenantId)
const orders = await db.labOrder.findMany({ 
  where: { tenantId, status: 'pending' } 
})
```
**Benefits**:
- Proper connection pooling
- Tenant isolation guaranteed
- Database routing handled
### Forbidden Patterns
#### ❌ Pattern 1: Direct Database Import
```typescript
import { managementDb } from '@healthai/database'
// FORBIDDEN: Bypasses service layer, no business logic
const orders = await managementDb.labOrder.findMany({ ... })
```
**Problems**:
- No business logic
- Hard to test
- No audit logging
- Violates Platform Standards
#### ❌ Pattern 2: Direct Prisma Client
```typescript
import { PrismaClient } from '@prisma/client'
// FORBIDDEN: Breaks connection pooling, wrong client
const prisma = new PrismaClient()
```
**Problems**:
- Connection pool exhaustion
- Wrong database client
- No tenant context
---
## Consequences
### Positive
- ✅ **Testable**: Services can be mocked
- ✅ **Consistent**: Same patterns everywhere
- ✅ **Maintainable**: Business logic in one place
- ✅ **Auditable**: Centralized logging
- ✅ **Secure**: Validation enforced
### Negative
- ❌ **More Boilerplate**: Need to create services
- ❌ **Learning Curve**: Developers must learn pattern
- ❌ **Refactoring Needed**: Existing code must be updated
---
## Enforcement
### 1. ESLint Rules
```javascript
// .eslintrc.js
'no-restricted-imports': [
  'error',
  {
    patterns: [
      {
        group: ['@healthai/database'],
        importNames: ['managementDb', 'diagnosticDb'],
        message: 'Use service layer or context factory'
      }
    ]
  }
]
```
### 2. Code Review Checklist
- [ ] Uses service layer or context factory
- [ ] No direct database imports
- [ ] Proper tenant context handling
- [ ] Business logic in service (not route)
### 3. CI/CD Checks
- ESLint fails if direct DB imports found
- Build fails if service layer bypassed
---
## Exceptions
### Exception 1: Super Admin Portal
**Allowed**: `apps/super-admin` can import `managementDb`
**Reason**: It IS the management portal, directly manages Management DB
**Constraint**: Still must use proper patterns, no raw queries in components
### Exception 2: Test Files
**Allowed**: Test files can use direct DB access
**Reason**: Setup/teardown, test data creation
**Constraint**: Only in `*.test.ts` files
### Exception 3: Database Package
**Allowed**: `packages/database` can use direct Prisma
**Reason**: It provides the abstraction layer
---
## Migration Path
### Phase 1: Prevent New Violations (Week 1)
1. Add ESLint rules
2. Add pre-commit hooks
3. Update documentation
### Phase 2: Fix Existing Violations (Weeks 2-10)
1. Identify all direct DB imports (grep search)
2. Create missing services
3. Refactor routes to use services
4. Add tests
### Phase 3: Verify (Week 11)
1. Run ESLint on entire codebase
2. Verify no violations
3. Update Platform Standards
---
## References
- Platform Standards: `documentation/Platform_Standards.md` §3.1
- Database Package: `packages/database/README.md`
- Services Package: `packages/services/README.md`
---
## Related ADRs
- ADR-002: Database Access Pattern
- ADR-003: Authentication Architecture
- ADR-004: Multi-Tenancy Strategy
