# Migrated Tests from Standalone Portal

This directory contains tests migrated from the existing standalone tenant portal to the integrated healthai-platform tenant app.

## Test Migration Strategy

1. **API Route Tests**: Migrated from `existing tenantportal/app/api/` to maintain API functionality validation
2. **Service Tests**: Migrated from `existing tenantportal/lib/services/` to ensure business logic correctness
3. **Utility Tests**: Migrated from `existing tenantportal/lib/utils/` to validate helper functions
4. **Build Utility Tests**: Migrated from `existing tenantportal/lib/build-utils/` for build process validation

## Adaptations Made

- Updated import paths to use platform packages (`@healthai/database`, `@healthai/services`)
- Modified database mocking to work with platform database client
- Updated authentication mocking to work with platform auth system
- Ensured tests work with Vitest instead of Jest

## Test Categories

### Unit Tests
- Component functionality tests
- Utility function tests
- Service layer tests

### Integration Tests
- API route tests with database operations
- Service integration tests
- Authentication flow tests

### Property-Based Tests
- Schema validation properties
- Business logic properties
- Data integrity properties