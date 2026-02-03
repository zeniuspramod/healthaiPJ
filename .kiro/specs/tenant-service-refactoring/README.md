# Tenant Service Refactoring Spec

## Overview

This spec outlines the refactoring of the monolithic `TenantService` (1490 lines) into a set of focused, single-responsibility services following established patterns in the codebase.

## Problem

The current `TenantService` has:

- 1490 lines of code
- Massive code duplication (config building repeated 3x, error handling copy-pasted)
- Poor abstraction (no separation of concerns)
- Inconsistent validation
- Excessive nesting (5-6 levels deep)
- Logging bloat

## Solution

Refactor into focused services following the **single responsibility principle** and the **service-template.ts** standard:

### Service Architecture

```
packages/services/src/platform/tenant/
├── tenant-orchestrator.service.ts      # Facade (main entry point) ~250 lines
├── tenant-creation.service.ts          # Tenant record creation ~150 lines
├── tenant-provisioning.service.ts      # Database provisioning ~150 lines
├── tenant-config.service.ts            # Config seeding (all types) ~200 lines
├── tenant-subscription.service.ts      # Subscription management ~100 lines
├── tenant-query.service.ts             # Tenant retrieval ~100 lines
├── tenant-modification.service.ts      # Tenant updates ~100 lines
├── tenant-utils.ts                     # Shared utilities ~100 lines
├── tenant-logger.ts                    # Structured logging ~50 lines
└── tenant-types.ts                     # Type definitions
```

**Total**: ~1200 lines (vs 1490) with better organization and zero duplication

### Key Design Decisions

1. **Single Config Service** (not separate builders)
   - Frontend sends same fields for all tenant types
   - Service intelligently routes based on type and specialty
   - No code duplication

2. **Orchestrator Pattern** (like lab-order, imaging-order)
   - Facade service coordinates workflow
   - Delegates to specialized services
   - Maintains backward compatibility

3. **Service Template Compliance**
   - All services follow `service-template.ts`
   - Clear type definitions
   - CRUD operations where applicable
   - Business logic methods
   - Helper methods (private)

## Benefits

1. **Maintainability**: Clear, focused services (each < 200 lines)
2. **Testability**: Small, isolated units easy to test
3. **Type Safety**: 100% TypeScript coverage
4. **Performance**: No regression
5. **Extensibility**: Easy to add new features
6. **Backward Compatibility**: Existing code continues to work

## Timeline

- **Week 1**: Foundation, utilities, and core services
- **Week 2**: Query/modification services, orchestrator, migration
- **Week 3**: Documentation and cleanup

**Total**: ~3 weeks

## Files

- `requirements.md` - User stories and acceptance criteria
- `design.md` - Detailed architecture and implementation design
- `tasks.md` - Step-by-step implementation tasks

## Success Criteria

- [ ] Code reduction: 1490 → ~1200 lines with better organization
- [ ] Zero code duplication (DRY score > 95%)
- [ ] Service template compliance
- [ ] Unit test coverage > 90%
- [ ] Integration test coverage > 80%
- [ ] No performance regression
- [ ] 100% TypeScript type coverage
- [ ] All tests passing
- [ ] Code review approved
- [ ] Documentation complete

## Next Steps

1. Review requirements document
2. Review design document
3. Review tasks document
4. Get approval from senior engineer
5. Begin Phase 1 implementation

## References

- Existing patterns: `lab-order-orchestrator.service.ts`, `imaging-order-query.service.ts`
- Template: `documentation/templates/service-template.ts`
- ADR: `documentation/technical-debt/ADR-001-service-layer-pattern.md`
