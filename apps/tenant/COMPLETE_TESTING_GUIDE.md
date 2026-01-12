# 🧪 Complete Tenant Portal Testing Guide

## 🎯 Overview

This guide provides step-by-step instructions for testing the tenant portal after the authentication architecture alignment and platform integration. The portal is now fully integrated with the unified authentication system.

## 🚀 Quick Start - How to Test the Tenant Portal

### Step 1: Start the Development Server

```bash
cd healthai-platform/apps/tenant
npm run dev
```

The server will start on **http://localhost:3001**

### Step 2: Access the Portal

1. Open your browser and go to: **http://localhost:3001**
2. You should see the login page with:
   - Blue gradient background
   - Professional healthcare portal styling
   - Email and password input fields
   - "Sign In" button

### Step 3: Test Authentication

#### Option A: Use Existing User
Try logging in with: `pramod.joshi@zeniusit.com`

Common passwords to try:
- `password`
- `admin123`
- `zenius@123`
- `password123`

#### Option B: Create a Test User
```bash
# Create a new test user
node reset-user-password.js test@example.com TestPassword123!
```

#### Option C: Reset Existing User Password
```bash
# Reset password for existing user
node reset-user-password.js pramod.joshi@zeniusit.com NewPassword123!
```

### Step 4: Verify Successful Login

After successful login, you should:
1. Be redirected to `/dashboard`
2. See the main dashboard with navigation sidebar
3. Have access to all healthcare management features

## 🔍 Comprehensive Testing Scenarios

### 1. Authentication Testing

#### A. Login Flow Testing
```bash
# Test the authentication system
node test-auth-integration.js
```

**Manual Tests:**
1. **Valid Login**: Use correct credentials
2. **Invalid Login**: Try wrong password
3. **Non-existent User**: Try email not in system
4. **Session Persistence**: Refresh page, should stay logged in
5. **Logout**: Click logout, should redirect to login page

#### B. MFA Testing (if enabled)
1. Navigate to `/dashboard/profile/mfa`
2. Set up MFA with authenticator app
3. Test login with MFA token
4. Test backup codes

### 2. Core Healthcare Features Testing

#### A. Patient Management
**Navigate to:** `/dashboard/patients`

**Test Cases:**
1. **Patient Registration**
   - Fill out new patient form
   - Verify MRN auto-generation
   - Check required field validation
   - Submit and verify patient is created

2. **Patient Search**
   - Search by name
   - Search by MRN
   - Search by phone number
   - Verify search results accuracy

3. **Patient Profile**
   - View patient details
   - Edit patient information
   - Add medical history
   - Upload documents

#### B. Appointment Scheduling
**Navigate to:** `/dashboard/appointments`

**Test Cases:**
1. **Create Appointment**
   - Select patient
   - Choose doctor
   - Pick available time slot
   - Add appointment notes
   - Verify appointment is saved

2. **Calendar View**
   - Switch between day/week/month views
   - Verify appointments display correctly
   - Test drag-and-drop rescheduling

3. **Conflict Detection**
   - Try to book overlapping appointments
   - Verify system prevents conflicts
   - Check warning messages

#### C. Clinical Records
**Navigate to:** `/dashboard/clinical`

**Test Cases:**
1. **Medical Records**
   - Create new medical record
   - Add vital signs
   - Document symptoms
   - Save and retrieve records

2. **Prescriptions**
   - Create prescription
   - Select medications
   - Set dosage and instructions
   - Generate prescription document

3. **Treatment Plans**
   - Create treatment plan
   - Add multiple treatments
   - Set follow-up schedules
   - Track progress

#### D. Laboratory Management
**Navigate to:** `/dashboard/laboratory`

**Test Cases:**
1. **Lab Orders**
   - Create lab order
   - Select test types
   - Assign to patient
   - Track order status

2. **Results Entry**
   - Enter lab results
   - Upload result documents
   - Mark as reviewed
   - Generate reports

3. **Imaging**
   - Order imaging studies
   - Upload images
   - Add radiologist reports
   - View imaging history

#### E. Pharmacy Operations
**Navigate to:** `/dashboard/pharmacy`

**Test Cases:**
1. **Inventory Management**
   - Add new medications
   - Update stock levels
   - Set reorder points
   - Track expiration dates

2. **Prescription Processing**
   - Process incoming prescriptions
   - Check drug interactions
   - Dispense medications
   - Update inventory

3. **Sales and Billing**
   - Process over-the-counter sales
   - Apply discounts
   - Generate receipts
   - Track daily sales

### 3. Advanced Feature Testing

#### A. Inpatient Management
**Navigate to:** `/dashboard/inpatient`

**Test Cases:**
1. **Admissions**
   - Admit new patient
   - Assign bed
   - Set admission details
   - Track admission status

2. **Ward Management**
   - View ward occupancy
   - Transfer patients
   - Discharge patients
   - Manage bed availability

#### B. Surgery Management
**Navigate to:** `/dashboard/surgery`

**Test Cases:**
1. **Surgery Scheduling**
   - Schedule surgery
   - Book operation theater
   - Assign surgical team
   - Set pre-op requirements

2. **Theater Management**
   - View theater availability
   - Manage equipment
   - Track surgery progress
   - Post-op documentation

#### C. Staff Management
**Navigate to:** `/dashboard/staff`

**Test Cases:**
1. **Staff Registration**
   - Add new staff member
   - Set roles and permissions
   - Assign specialties
   - Configure schedules

2. **User Management**
   - Create user accounts
   - Assign roles
   - Manage permissions
   - Reset passwords

### 4. Integration Testing

#### A. Platform Integration Tests
```bash
# Run platform integration verification
node tests/integration-verification-summary.js
```

#### B. Multi-Tenancy Tests
```bash
# Verify tenant isolation
node tests/multi-tenancy-check.js
```

#### C. API Integration Tests
```bash
# Test API endpoints
node tests/api-isolation-check.js
```

### 5. Performance Testing

#### A. Load Testing
1. **Multiple Users**: Test with multiple browser tabs
2. **Large Data Sets**: Create many patients/appointments
3. **Concurrent Operations**: Multiple users performing actions
4. **Database Performance**: Monitor query response times

#### B. Browser Performance
1. **Page Load Times**: Measure initial load
2. **Navigation Speed**: Test between pages
3. **Memory Usage**: Monitor for memory leaks
4. **Network Requests**: Check for unnecessary API calls

## 🔧 API Testing

### Health Check
```bash
curl http://localhost:3001/api/health
# Expected: {"status": "ok", "timestamp": "..."}
```

### Authentication Endpoints
```bash
# Test CSRF token
curl http://localhost:3001/api/auth/csrf

# Test session (requires authentication)
curl http://localhost:3001/api/auth/session
```

### Healthcare API Endpoints
```bash
# Test patients API (requires authentication)
curl -X GET http://localhost:3001/api/patients \
  -H "Authorization: Bearer YOUR_TOKEN"

# Test appointments API
curl -X GET http://localhost:3001/api/appointments \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🐛 Troubleshooting Common Issues

### 1. Login Issues

**Problem**: Cannot log in with existing credentials
**Solutions:**
1. Reset password: `node reset-user-password.js email@example.com newPassword123!`
2. Check user exists in auth_identities table
3. Verify user is active
4. Check browser console for errors

**Problem**: "Invalid credentials" error
**Solutions:**
1. Verify email is exactly correct
2. Check password case sensitivity
3. Try different browsers
4. Clear browser cache

### 2. Page Loading Issues

**Problem**: Pages load without styling
**Solutions:**
1. Hard refresh: Ctrl+F5 (Windows) or Cmd+Shift+R (Mac)
2. Check if CSS files are loading in Network tab
3. Verify Tailwind CSS is compiled
4. Restart development server

**Problem**: JavaScript errors in console
**Solutions:**
1. Check browser compatibility
2. Clear browser cache
3. Check for missing dependencies
4. Restart development server

### 3. Database Issues

**Problem**: Database connection errors
**Solutions:**
1. Verify DATABASE_URL environment variable
2. Check database server is running
3. Run database migrations
4. Check database permissions

**Problem**: Data not saving
**Solutions:**
1. Check browser Network tab for API errors
2. Verify database schema is up to date
3. Check validation errors
4. Monitor server logs

### 4. Feature-Specific Issues

**Problem**: Appointments not showing in calendar
**Solutions:**
1. Check date filters
2. Verify appointment data in database
3. Check timezone settings
4. Refresh calendar view

**Problem**: Patient search not working
**Solutions:**
1. Check search query format
2. Verify database indexes
3. Check search API endpoint
4. Test with different search terms

## ✅ Testing Checklist

### Pre-Testing Setup
- [ ] Development server running on port 3001
- [ ] Database connected and accessible
- [ ] Environment variables configured
- [ ] Test user credentials available

### Authentication Testing
- [ ] Login with valid credentials works
- [ ] Invalid credentials show error message
- [ ] Session persists across page refreshes
- [ ] Logout redirects to login page
- [ ] MFA setup and verification (if enabled)

### Core Features Testing
- [ ] Patient registration and management
- [ ] Appointment scheduling and calendar
- [ ] Clinical records and documentation
- [ ] Laboratory orders and results
- [ ] Pharmacy inventory and dispensing
- [ ] Inpatient admissions and management
- [ ] Surgery scheduling and theater management
- [ ] Staff and user management

### Integration Testing
- [ ] Platform services integration verified
- [ ] Multi-tenancy isolation confirmed
- [ ] API endpoints responding correctly
- [ ] Database operations successful
- [ ] Authentication architecture aligned

### Performance Testing
- [ ] Page load times acceptable
- [ ] Multiple user scenarios tested
- [ ] Large data set handling verified
- [ ] Memory usage monitored

### Browser Compatibility
- [ ] Chrome testing completed
- [ ] Firefox testing completed
- [ ] Edge testing completed
- [ ] Mobile responsiveness verified

## 🎉 Success Criteria

The tenant portal is working correctly when:

1. **Authentication**: Users can log in and access appropriate features
2. **Core Features**: All healthcare management features function properly
3. **Data Integrity**: Information is saved and retrieved correctly
4. **Performance**: Pages load quickly and respond smoothly
5. **Integration**: Platform services work seamlessly
6. **Security**: Proper access control and data protection
7. **User Experience**: Intuitive navigation and professional appearance

## 📞 Support Resources

### Documentation
- `AUTHENTICATION_ARCHITECTURE_COMPLETE.md` - Auth system status
- `FINAL_INTEGRATION_VERIFICATION.md` - Integration verification
- `DEPLOYMENT.md` - Deployment instructions
- `TROUBLESHOOTING_GUIDE.md` - Common issues and solutions

### Test Scripts
- `test-auth-integration.js` - Authentication testing
- `tests/integration-verification-summary.js` - Platform integration
- `tests/multi-tenancy-check.js` - Multi-tenancy verification
- `reset-user-password.js` - Password management

### Quick Commands
```bash
# Start development server
npm run dev

# Create test user
node reset-user-password.js test@example.com TestPassword123!

# Run integration tests
node tests/integration-verification-summary.js

# Check authentication status
node check-user-simple.js
```

---

**🎯 Ready to Test!** The tenant portal is fully integrated and ready for comprehensive testing. Start with the authentication flow and work through each healthcare feature systematically.