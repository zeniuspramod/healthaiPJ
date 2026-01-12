# Database Integration Tests

This directory contains integration tests for the database operations, focusing on schema migration, data integrity, and multi-tenancy isolation.

## Test Structure

### Integration Tests (`integration/`)

- **database-operations.test.ts**: Comprehensive integration tests covering:
  - Schema migration and data integrity
  - Multi-tenancy isolation
  - Cross-tenant data protection
  - Relationship preservation

## Running Tests

```bash
# Run all tests
npm run test

# Run only integration tests
npm run test:integration

# Run tests in watch mode
npm run test:watch
```

## Test Requirements

### Environment Variables

The tests require the following environment variables:

- `DATABASE_URL`: PostgreSQL connection string for the shared application database
- `MANAGEMENT_DATABASE_URL`: PostgreSQL connection string for the management database (defaults to DATABASE_URL)
- `DIAGNOSTIC_DATABASE_URL`: PostgreSQL connection string for the diagnostic database (defaults to DATABASE_URL)

### Database Setup

Before running tests, ensure:

1. PostgreSQL is running and accessible
2. Test databases exist and are accessible
3. Database schemas are up to date (run `npm run db:generate` and `npm run db:push:*`)

## Test Coverage

### Schema Migration and Data Integrity

- **Model Preservation**: Verifies all existing data models from the tenant portal schema are preserved
- **Relationship Integrity**: Tests that all relationships and constraints are maintained
- **Multi-tenancy Fields**: Ensures all models include proper `tenantId` fields

### Multi-Tenancy Isolation

- **Data Isolation**: Verifies tenant data is properly isolated when filtered by `tenantId`
- **Cross-tenant Protection**: Tests that application logic prevents cross-tenant data access
- **Complex Query Isolation**: Validates isolation in complex queries with joins and includes

## Test Data Management

Tests use a comprehensive cleanup strategy:

1. **Before Each Test**: Clean up any existing test data
2. **After Each Test**: Clean up test data created during the test
3. **After All Tests**: Clean up test tenants and disconnect database clients

## Key Test Scenarios

### Schema Integration Tests

1. **Model Creation**: Tests creation of core models (Patient, User, UserSession, TenantConfig)
2. **Relationship Testing**: Creates related data and verifies foreign key relationships
3. **Cascade Operations**: Tests cascade delete operations

### Multi-Tenancy Tests

1. **Basic Isolation**: Creates data for different tenants and verifies isolation
2. **Data Integrity**: Tests complex scenarios with multiple related entities
3. **Query Isolation**: Verifies isolation in complex queries with multiple joins

## Troubleshooting

### Common Issues

1. **Database Connection Errors**: Ensure PostgreSQL is running and connection strings are correct
2. **Schema Mismatch**: Run `npm run db:generate` to regenerate Prisma clients
3. **Permission Errors**: Ensure database user has necessary permissions

### Test Failures

If tests fail:

1. Check database connectivity
2. Verify schema is up to date
3. Ensure test database is clean before running tests
4. Check for any database constraint violations

## Requirements Validation

These tests validate the following requirements:

- **Requirement 1.4**: Database schema integration and data integrity
- **Requirement 8.3**: Multi-tenancy isolation and platform stability

The tests ensure that:
- All existing data models are preserved during integration
- Multi-tenancy isolation is maintained
- No cross-tenant data leakage occurs
- Database operations maintain referential integrity