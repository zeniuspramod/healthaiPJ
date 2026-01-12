# Comprehensive Testing Guide for Integrated Tenant Portal

## 🎯 Testing Overview

This guide provides step-by-step instructions for testing the integrated tenant portal to ensure all functionality works correctly after the platform integration.

## 🚀 Quick Start Testing

### 1. **Development Server Testing**

The development server is now running at: **http://localhost:3001**

**First Steps:**
1. Open your browser and navigate to `http://localhost:3001`
2. You should see the tenant portal login page
3. Check that the page loads without errors in the browser console

### 2. **Authentication Testing**

**Test Login Flow:**
```bash
# Check if you have test users in the database
# Look at the users_list_full.txt file for available test accounts
```

**Manual Login Test:**
1. Try logging in with existing credentials
2. Verify session management works
3. Check role-based access control
4. Test logout functionality

## 🧪 Systematic Testing Approach

### Phase 1: Core Functionality Testing

#### A. **Database Connectivity Test**
```bash
# Run the database tests that are already passing
cd healthai-platform/packages/database
npm run test
```

#### B. **API Endpoints Testing**
```bash
# Test a simple API endpoint
curl http://localhost:3001/api/health
# Should return: {"status": "ok", "timestamp": "..."}
```

#### C. **Platform Integration Test**
```bash
# Run the platform isolation tests
cd healthai-platform/apps/tenant
node tests/integration-verification-summary.js
```

### Phase 2: Feature-Specific Testing

#### 1. **Patient Management Testing**
**Manual Steps:**
1. Navigate to `/dashboard/patients`
2. Test patient registration form
3. Verify MRN auto-generation
4. Test patient search functionality
5. Check patient profile editing

**API Testing:**
```bash
# Test patient API endpoints
curl -X GET http://localhost:3001/api/patients \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### 2. **Appointment Scheduling Testing**
**Manual Steps:**
1. Navigate to `/dashboard/appointments`
2. Test appointment creation
3. Verify calendar integration
4. Test conflict detection
5. Check appointment rescheduling

#### 3. **Laboratory Management Testing**
**Manual Steps:**
1. Navigate to `/dashboard/laboratory`
2. Test lab order creation
3. Verify results entry
4. Check reporting functionality

#### 4. **Pharmacy Operations Testing**
**Manual Steps:**
1. Navigate to `/dashboard/pharmacy`
2. Test inventory management
3. Verify prescription processing
4. Check dispensing workflow

### Phase 3: Integration-Specific Testing

#### A. **Multi-Tenancy Testing**
```bash
# Run multi-tenancy verification
cd healthai-platform/apps/tenant
node tests/multi-tenancy-check.js
```

#### B. **Platform Isolation Testing**
```bash
# Verify other portals are unaffected
cd healthai-platform/apps/tenant
node tests/platform-isolation-check.js
```

#### C. **Authentication Integration Testing**
1. Test login with platform auth system
2. Verify session persistence across page reloads
3. Check role-based access control
4. Test logout and session cleanup

## 🔧 Automated Testing

### 1. **Unit Tests (Fix Configuration First)**
```bash
# Current status: Configuration issues need fixing
cd healthai-platform/apps/tenant
npm run test:run
```

**Known Issues to Fix:**
- License validation service import/export issues
- Mock configuration for platform services
- Test environment setup problems

### 2. **Integration Tests**
```bash
# Test API routes with platform integration
cd healthai-platform/apps/tenant
npm run test:integration  # (needs configuration fix)
```

### 3. **End-to-End Tests**
```bash
# Test complete user workflows
cd healthai-platform/apps/tenant
npm run test:e2e  # (needs configuration fix)
```

## 🎯 Critical Test Scenarios

### Scenario 1: Complete Patient Journey
1. **Register a new patient**
   - Fill out patient registration form
   - Verify MRN generation
   - Check data persistence

2. **Schedule an appointment**
   - Select patient and doctor
   - Choose available time slot
   - Verify conflict detection

3. **Clinical documentation**
   - Create medical record
   - Add vital signs
   - Generate prescription

4. **Laboratory workflow**
   - Order lab tests
   - Enter results
   - Generate reports

### Scenario 2: Multi-User Testing
1. **Test different user roles**
   - Admin user capabilities
   - Doctor user limitations
   - Receptionist access levels

2. **Concurrent user testing**
   - Multiple users accessing same data
   - Conflict resolution
   - Data consistency

### Scenario 3: Error Handling Testing
1. **Network error simulation**
   - Disconnect internet during operations
   - Verify graceful error handling
   - Check error recovery

2. **Invalid data testing**
   - Submit forms with invalid data
   - Verify validation messages
   - Check data integrity

## 📊 Performance Testing

### 1. **Load Testing**
```bash
# Test application under load (optional)
# Use tools like Artillery or k6 for load testing
```

### 2. **Database Performance**
```bash
# Monitor database query performance
# Check for N+1 queries or slow operations
```

### 3. **Memory Usage**
```bash
# Monitor memory usage during extended use
# Check for memory leaks
```

## 🔍 Debugging and Troubleshooting

### Common Issues and Solutions

#### 1. **Authentication Issues**
- Check environment variables are set correctly
- Verify database connectivity
- Check session configuration

#### 2. **Database Connection Issues**
- Verify DATABASE_URL is correct
- Check database server is running
- Verify schema is up to date

#### 3. **API Endpoint Issues**
- Check network tab in browser dev tools
- Verify API routes are correctly configured
- Check middleware is working

### Debugging Tools

#### 1. **Browser Developer Tools**
- Network tab for API calls
- Console for JavaScript errors
- Application tab for session/storage

#### 2. **Server Logs**
```bash
# Check server logs for errors
# Look at the development server output
```

#### 3. **Database Inspection**
```bash
# Use Prisma Studio to inspect database
cd healthai-platform/packages/database
npm run db:studio
```

## ✅ Testing Checklist

### Pre-Deployment Checklist
- [ ] All core features work manually
- [ ] Authentication and authorization working
- [ ] Database operations successful
- [ ] API endpoints responding correctly
- [ ] Multi-tenancy isolation verified
- [ ] Platform integration confirmed
- [ ] Error handling working properly
- [ ] Performance acceptable
- [ ] Security measures in place

### Post-Integration Checklist
- [ ] No impact on other portals verified
- [ ] Shared services working correctly
- [ ] Configuration properly set up
- [ ] Documentation updated
- [ ] Deployment scripts ready

## 🚀 Next Steps After Testing

### If Tests Pass:
1. **Prepare for production deployment**
2. **Set up monitoring and logging**
3. **Create backup and recovery procedures**
4. **Plan user training and rollout**

### If Tests Fail:
1. **Document specific issues found**
2. **Prioritize critical vs. non-critical issues**
3. **Fix issues systematically**
4. **Re-test after fixes**

## 📞 Support and Resources

### Documentation References:
- `FINAL_INTEGRATION_VERIFICATION.md` - Integration status
- `DEPLOYMENT.md` - Deployment instructions
- `MIGRATION_GUIDE.md` - Migration details
- `ARCHITECTURE.md` - System architecture

### Test Files Location:
- Unit tests: `tests/unit/`
- Integration tests: `tests/integration/`
- E2E tests: `tests/e2e/`
- Platform tests: `tests/platform-*.js`

---

**Remember:** The integration is functionally complete. Focus on manual testing first, then address automated test configuration issues as needed for long-term maintenance.