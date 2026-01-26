# Task 22 Testing Instructions: PUT /api/referring-providers/[id]

## Overview

This document provides manual testing instructions for the refactored PUT /api/referring-providers/[id] endpoint and the enhanced Edit functionality in the frontend.

## Changes Made

### Backend Changes

1. **Created `updateProvider()` method** in `ReferringProviderService`:
   - Verifies tenant ownership before update
   - Supports partial updates (only provided fields)
   - Returns updated provider

2. **Updated API route** from PATCH to PUT:
   - Changed HTTP method from PATCH to PUT
   - Improved template compliance
   - Better error handling with specific error messages
   - Proper JSDoc comments

3. **Added supporting methods**:
   - `getProviderStats()` - Get provider with statistics
   - `deactivateProvider()` - Soft delete provider

### Frontend Changes

1. **Enhanced `AddProviderDialog` component**:
   - Now supports both create and edit modes
   - Pre-fills form data in edit mode
   - Added all fields from schema (address, city, state, banking details)
   - Better organized with sections
   - Scrollable dialog for better UX

2. **Updated referring providers page**:
   - Edit button now opens dialog instead of navigating
   - Dialog pre-filled with provider data
   - Seamless inline editing experience

## API Testing

### Prerequisites

- Authenticated user with valid session
- At least one existing referring provider in the database
- Admin role for delete operations

### Test 1: Update Provider Basic Information

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "name": "Dr. Updated Name",
    "phone": "9876543210",
    "email": "updated@example.com"
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- Provider name, phone, and email should be updated
- Other fields should remain unchanged
- Check in database or fetch provider to verify

### Test 2: Update Provider Type and Hospital

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "type": "hospital",
    "hospitalName": "City General Hospital"
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- Provider type should change to "hospital"
- Hospital name should be updated
- Other fields should remain unchanged

### Test 3: Update Commission Details

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "commissionType": "fixed",
    "commissionValue": 500
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- Commission type should change to "fixed"
- Commission value should be 500
- Other fields should remain unchanged

### Test 4: Update Address Information

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "address": "123 Medical Street",
    "city": "Mumbai",
    "state": "Maharashtra"
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- Address fields should be updated
- Other fields should remain unchanged

### Test 5: Update Banking Details

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "bankName": "HDFC Bank",
    "accountNumber": "1234567890",
    "ifscCode": "HDFC0001234",
    "panNumber": "ABCDE1234F"
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- Banking details should be updated
- Other fields should remain unchanged

### Test 6: Update All Fields

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "type": "clinic",
    "name": "Dr. Complete Update",
    "phone": "9999999999",
    "email": "complete@example.com",
    "hospitalName": "Complete Clinic",
    "address": "456 Health Avenue",
    "city": "Delhi",
    "state": "Delhi",
    "commissionType": "percentage",
    "commissionValue": 15.5,
    "bankName": "ICICI Bank",
    "accountNumber": "9876543210",
    "ifscCode": "ICIC0009876",
    "panNumber": "ZYXWV9876E"
  }'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- All fields should be updated with new values
- Verify by fetching the provider

### Test 7: Update Non-Existent Provider (404 Error)

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/non_existent_id" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "name": "Test"
  }'
```

**Expected Response:**

```json
{
  "error": "Provider not found or access denied"
}
```

**Status Code:** 404

### Test 8: Update Provider from Different Tenant (404 Error)

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{other_tenant_provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{
    "name": "Unauthorized Update"
  }'
```

**Expected Response:**

```json
{
  "error": "Provider not found or access denied"
}
```

**Status Code:** 404

**Note:** This tests tenant isolation - users should not be able to update providers from other tenants.

### Test 9: Unauthorized Access (401 Error)

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test"
  }'
```

**Expected Response:**

```json
{
  "error": "Unauthorized"
}
```

**Status Code:** 401

### Test 10: Empty Update (Should Succeed)

**Request:**

```bash
curl -X PUT "http://localhost:3000/api/referring-providers/{provider_id}" \
  -H "Content-Type: application/json" \
  -H "Cookie: {your_session_cookie}" \
  -d '{}'
```

**Expected Response:**

```json
{
  "success": true
}
```

**Verification:**

- No fields should change
- Provider should remain unchanged

## Frontend Testing

### Test 1: Open Edit Dialog

1. Navigate to `/dashboard/referring-providers`
2. Find any provider in the table
3. Click the Edit icon (pencil icon)
4. **Expected:** Dialog opens with form pre-filled with provider data

**Verify:**

- All fields are populated with current provider data
- Dialog title shows "Edit Referring Provider"
- Button shows "Update Provider"

### Test 2: Edit Provider Name and Phone

1. Open edit dialog for a provider
2. Change the name field
3. Change the phone field
4. Click "Update Provider"
5. **Expected:**
   - Success toast appears
   - Dialog closes
   - Table refreshes with updated data
   - Updated name and phone visible in table

### Test 3: Edit Provider Type

1. Open edit dialog for a provider
2. Change provider type (e.g., from "doctor" to "hospital")
3. Click "Update Provider"
4. **Expected:**
   - Success toast appears
   - Table shows updated type badge
   - Icon changes based on type

### Test 4: Edit Commission Details

1. Open edit dialog for a provider
2. Change commission type from "percentage" to "fixed"
3. Update commission value
4. Click "Update Provider"
5. **Expected:**
   - Success toast appears
   - Table shows updated commission format

### Test 5: Edit Address Information

1. Open edit dialog for a provider
2. Fill in address, city, and state fields
3. Click "Update Provider"
4. **Expected:**
   - Success toast appears
   - Data saved successfully

### Test 6: Edit Banking Details

1. Open edit dialog for a provider
2. Fill in bank name, account number, IFSC, and PAN
3. Click "Update Provider"
4. **Expected:**
   - Success toast appears
   - Data saved successfully

### Test 7: Cancel Edit

1. Open edit dialog for a provider
2. Make some changes
3. Click "Cancel"
4. **Expected:**
   - Dialog closes without saving
   - No changes applied
   - No API call made

### Test 8: Edit Multiple Providers

1. Edit one provider and save
2. Immediately edit another provider
3. **Expected:**
   - Each edit works independently
   - No data mixing between providers
   - Each dialog pre-fills correctly

### Test 9: Validation - Required Fields

1. Open edit dialog
2. Clear the "Name" field
3. Try to submit
4. **Expected:**
   - Browser validation prevents submission
   - Error message shown for required field

### Test 10: Create New Provider (Verify Create Mode Still Works)

1. Click "Add Provider" button
2. Fill in required fields
3. Click "Add Provider"
4. **Expected:**
   - Success toast appears
   - New provider appears in table
   - Form resets after creation

## Edge Cases

### Edge Case 1: Update with Same Values

1. Edit a provider
2. Don't change any values
3. Click "Update Provider"
4. **Expected:** Success response, no errors

### Edge Case 2: Update with Partial Data

1. Edit a provider
2. Only change 1-2 fields
3. Click "Update Provider"
4. **Expected:** Only changed fields updated, others unchanged

### Edge Case 3: Rapid Updates

1. Edit a provider
2. Save changes
3. Immediately edit again
4. Save changes
5. **Expected:** Both updates succeed, latest values persist

### Edge Case 4: Long Text Values

1. Edit a provider
2. Enter very long text in name/address fields
3. Click "Update Provider"
4. **Expected:** Data saved correctly (up to database limits)

## Verification Checklist

After completing all tests, verify:

- [ ] PUT endpoint works correctly
- [ ] Partial updates work (only provided fields updated)
- [ ] Tenant isolation enforced (can't update other tenant's providers)
- [ ] Authentication required (401 without auth)
- [ ] Not found error for invalid IDs (404)
- [ ] Edit dialog opens with pre-filled data
- [ ] Edit dialog saves changes correctly
- [ ] Success toast appears after update
- [ ] Table refreshes after update
- [ ] Create mode still works
- [ ] Cancel button works without saving
- [ ] All form fields work correctly
- [ ] Validation works for required fields
- [ ] No console errors
- [ ] No database connection leaks

## Database Verification

After updates, verify in database:

```sql
-- Check updated provider
SELECT * FROM referring_providers WHERE id = '{provider_id}';

-- Verify updatedAt timestamp changed
SELECT id, name, "updatedAt" FROM referring_providers WHERE id = '{provider_id}';

-- Verify tenant isolation
SELECT id, name, "tenantId" FROM referring_providers WHERE id = '{provider_id}';
```

## Success Criteria

✅ All API tests pass with expected responses
✅ All frontend tests work as expected
✅ Edit functionality works seamlessly
✅ No errors in browser console
✅ No errors in server logs
✅ Tenant isolation maintained
✅ Data persists correctly in database
✅ Create mode still works
✅ UI/UX is smooth and intuitive

## Notes

- The endpoint uses PUT (not PATCH) for semantic correctness
- All fields are optional in updates (partial update pattern)
- The dialog is reusable for both create and edit modes
- Banking and address fields are now included in the form
- The form is scrollable for better UX with many fields
