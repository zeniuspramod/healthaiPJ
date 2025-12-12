# Test Tenants Cleanup

## Summary
Successfully cleared all test tenant data from the database.

## Tenants Deleted
Total: **10 tenants**

1. City General Hospital (contact@hospital.com)
2. Active Tenant (active-1765256733888@example.com)
3. Test Tenant 0 (test-1765256733881-0@example.com)
4. Test Tenant (test-1765256733871@example.com)
5. Test Tenant (test-1765256733860@example.com)
6. Test Tenant (test-1765256733853@example.com)
7. Original Name (test-1765256733844@example.com)
8. Tenant 1 (duplicate-1765256733834@example.com)
9. Test Clinic (test-1765256733823@example.com)
10. Test Hospital (test-1765256733426@example.com)

## Related Data Automatically Deleted
Due to cascade delete constraints in the database schema, the following related data was also removed:

- Subscriptions
- Integration Assignments
- Tenant Specialties
- Tenant Activity Logs
- Tenant Metrics
- Database Instances
- Database Backup Schedules

## Script Used
Created `scripts/clear-test-tenants.ts` which:
- Lists all tenants in the database
- Deletes all tenants using `deleteMany()`
- Relies on Prisma cascade deletes to clean up related data
- Provides detailed logging of the cleanup process

## How to Run Again
If you need to clear test tenants in the future:

```bash
cd super-admin-portal
npx tsx scripts/clear-test-tenants.ts
```

## Database State
The database now contains only:
- Super Admin user (preserved)
- Specialties (preserved)
- Subscription Plans (preserved)
- License Types (preserved)
- Integration Templates (preserved)

All tenant-specific data has been removed, providing a clean slate for production or further testing.

## Date
December 9, 2025
