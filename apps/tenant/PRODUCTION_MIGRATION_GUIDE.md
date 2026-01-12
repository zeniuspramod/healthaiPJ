# Production Migration Execution Guide

## Overview

This guide provides step-by-step instructions for executing the authentication architecture migration in production. The migration transforms the tenant portal from legacy password storage in the User table to the unified authentication architecture using auth_identities in the super admin database.

## Prerequisites

### 1. Environment Validation
- [ ] Run production readiness validation: `npx tsx scripts/validate-production-readiness.ts`
- [ ] Ensure all critical checks pass
- [ ] Address any warnings that could impact migration

### 2. Backup Preparation
- [ ] Create full database backup of management database
- [ ] Create full database backup of all tenant databases
- [ ] Verify backup integrity and restoration procedures
- [ ] Document backup locations and restoration commands

### 3. Team Preparation
- [ ] Notify all stakeholders of maintenance window
- [ ] Ensure support team is on standby
- [ ] Prepare rollback communication plan
- [ ] Set up monitoring and alerting

### 4. System Preparation
- [ ] Scale down non-essential services
- [ ] Increase database connection limits if needed
- [ ] Prepare monitoring dashboards
- [ ] Set up log aggregation for migration tracking

## Migration Execution Steps

### Phase 1: Pre-Migration Validation (15 minutes)

1. **Run Final Validation**
   ```bash
   cd healthai-platform/apps/tenant
   npx tsx scripts/validate-production-readiness.ts
   ```

2. **Verify System Health**
   - Check database connectivity
   - Verify service dependencies
   - Confirm backup systems are ready

3. **Create Migration Checkpoint**
   - Document current system state
   - Record baseline metrics
   - Create rollback decision matrix

### Phase 2: Migration Execution (30-60 minutes)

1. **Execute Production Migration**
   ```bash
   cd healthai-platform/apps/tenant
   npx tsx scripts/production-migration.ts
   ```

2. **Monitor Migration Progress**
   - Watch console output for errors
   - Monitor database performance
   - Track memory and CPU usage
   - Check for any service disruptions

3. **Handle Migration Issues**
   - If critical errors occur, follow rollback procedures
   - For warnings, assess impact and continue if safe
   - Document all issues for post-migration review

### Phase 3: Post-Migration Validation (15 minutes)

1. **Verify Migration Results**
   - Check migration report for success status
   - Validate user authentication works
   - Test sample user logins across tenants

2. **System Health Check**
   - Verify all services are responding
   - Check database performance metrics
   - Confirm no data corruption

3. **User Acceptance Testing**
   - Test login functionality
   - Verify user profiles are intact
   - Check MFA and password reset features

### Phase 4: Monitoring and Cleanup (Ongoing)

1. **Extended Monitoring**
   - Monitor authentication performance
   - Watch for any user login issues
   - Track system stability metrics

2. **Gradual Cleanup**
   - Schedule password field nullification (after 24-48 hours)
   - Plan removal of deprecated code (after 1 week)
   - Update documentation and training materials

## Rollback Procedures

### When to Rollback
- Critical migration failures (>10% of tenants fail)
- Authentication system completely broken
- Data corruption detected
- System performance severely degraded

### Rollback Steps

1. **Immediate Actions**
   ```bash
   # Stop the migration if still running
   # Execute rollback for affected tenants
   npx tsx scripts/test-migration-rollback.ts
   ```

2. **Database Restoration**
   - Restore management database from backup
   - Restore affected tenant databases from backup
   - Verify data integrity after restoration

3. **Service Recovery**
   - Restart all services
   - Verify authentication works with restored data
   - Test critical user flows

4. **Communication**
   - Notify stakeholders of rollback
   - Provide timeline for retry attempt
   - Document lessons learned

## Monitoring and Alerts

### Key Metrics to Monitor
- Authentication success rate
- Database connection pool usage
- Memory and CPU utilization
- Error rates in application logs
- User login attempt patterns

### Alert Thresholds
- Authentication failure rate > 5%
- Database response time > 2 seconds
- Memory usage > 80%
- Error rate > 1% of requests

## Post-Migration Tasks

### Immediate (0-24 hours)
- [ ] Monitor system stability
- [ ] Address any user-reported issues
- [ ] Verify all authentication features work
- [ ] Update monitoring dashboards

### Short-term (1-7 days)
- [ ] Clear password fields from User tables
- [ ] Update documentation
- [ ] Train support team on new architecture
- [ ] Plan removal of deprecated code

### Long-term (1-4 weeks)
- [ ] Remove legacy authentication code
- [ ] Update deployment procedures
- [ ] Conduct post-migration review
- [ ] Document lessons learned

## Troubleshooting Guide

### Common Issues and Solutions

#### Migration Fails for Some Tenants
- **Symptoms**: Partial migration success, some tenants show errors
- **Diagnosis**: Check migration report for specific tenant errors
- **Solution**: Re-run migration for failed tenants individually
- **Prevention**: Validate tenant data integrity before migration

#### Authentication Failures After Migration
- **Symptoms**: Users cannot log in, authentication errors
- **Diagnosis**: Check AuthIdentity records exist for users
- **Solution**: Verify user-to-identity mapping, re-run validation
- **Prevention**: Thorough pre-migration testing

#### Performance Degradation
- **Symptoms**: Slow login times, database timeouts
- **Diagnosis**: Check database connection pools, query performance
- **Solution**: Scale database resources, optimize queries
- **Prevention**: Load testing before migration

#### Data Inconsistencies
- **Symptoms**: User profiles don't match, missing data
- **Diagnosis**: Compare pre and post-migration data
- **Solution**: Run data reconciliation scripts
- **Prevention**: Comprehensive validation scripts

## Success Criteria

### Migration Success
- [ ] All active tenants migrated successfully
- [ ] Zero authentication failures
- [ ] All user data preserved
- [ ] System performance maintained
- [ ] No critical errors in logs

### Rollback Success (if needed)
- [ ] All systems restored to pre-migration state
- [ ] Authentication works with original data
- [ ] No data loss or corruption
- [ ] System performance restored
- [ ] Clear timeline for retry

## Contact Information

### Migration Team
- **Migration Lead**: [Name] - [Contact]
- **Database Admin**: [Name] - [Contact]
- **DevOps Engineer**: [Name] - [Contact]
- **Support Lead**: [Name] - [Contact]

### Escalation Contacts
- **Technical Director**: [Name] - [Contact]
- **CTO**: [Name] - [Contact]
- **On-call Engineer**: [Phone] - [Email]

## Scripts and Tools

### Migration Scripts
- `scripts/production-migration.ts` - Main production migration
- `scripts/staging-migration.ts` - Staging environment testing
- `scripts/validate-production-readiness.ts` - Pre-migration validation
- `scripts/test-migration-rollback.ts` - Rollback testing

### Execution Commands
```bash
# Production readiness check
npx tsx scripts/validate-production-readiness.ts

# Execute production migration
npx tsx scripts/production-migration.ts

# Test rollback procedures
npx tsx scripts/test-migration-rollback.ts

# Staging migration test
npx tsx scripts/staging-migration.ts
```

### Monitoring Commands
```bash
# Check database connections
psql $MANAGEMENT_DATABASE_URL -c "SELECT COUNT(*) FROM pg_stat_activity WHERE state = 'active';"

# Check AuthIdentity records
psql $MANAGEMENT_DATABASE_URL -c "SELECT COUNT(*) FROM auth_identities;"

# Check system memory
free -h

# Check application logs
tail -f /var/log/tenant-portal/application.log
```

## Final Checklist

### Pre-Migration
- [ ] All prerequisites completed
- [ ] Team briefed and ready
- [ ] Backups created and verified
- [ ] Monitoring systems active
- [ ] Rollback procedures tested

### During Migration
- [ ] Migration executing successfully
- [ ] No critical errors observed
- [ ] System performance stable
- [ ] Team monitoring progress
- [ ] Ready to rollback if needed

### Post-Migration
- [ ] Migration completed successfully
- [ ] All validation checks pass
- [ ] User authentication working
- [ ] System performance normal
- [ ] Documentation updated

---

**Remember**: The goal is a successful migration with zero downtime and zero data loss. If in doubt, rollback and retry after addressing issues.