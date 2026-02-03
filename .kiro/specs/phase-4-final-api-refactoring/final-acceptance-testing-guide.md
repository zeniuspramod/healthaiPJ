# Phase 4 Final Acceptance Testing Guide

**Date:** January 28, 2026  
**Phase:** Phase 4 Final API Refactoring  
**Status:** Ready for User Testing

---

## Overview

This guide provides comprehensive testing instructions for all refactored APIs in Phase 4. Please test each API to verify that behavior has been preserved and no regressions have been introduced.

---

## Testing Prerequisites

### Required Setup

- ✅ Development environment running
- ✅ Valid authentication token
- ✅ Test tenant with sample data
- ✅ API testing tool (Postman, Insomnia, or curl)

### Test Data Requirements

- At least one test user in the system
- Sample lab tests, packages, and imaging services
- Sample serviceable areas
- Sample WhatsApp templates
- Sample purchase orders
- Sample integrations

---

## Domain 1: Analytics & Reporting

### API 1: GET /api/analytics

**Status:** Partially Complete - Needs Testing

**Test Cases:**

1. **Basic Analytics Retrieval**

   ```bash
   curl -X GET "http://localhost:3000/api/analytics?startDate=2024-01-01&endDate=2024-01-31" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with analytics data (revenue, tests, patients, appointments)

2. **Date Range Filtering**

   ```bash
   curl -X GET "http://localhost:3000/api/analytics?startDate=2024-01-15&endDate=2024-01-20" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with filtered analytics for specified date range

3. **Unauthorized Access**

   ```bash
   curl -X GET "http://localhost:3000/api/analytics"
   ```

   **Expected:** 401 Unauthorized

4. **Invalid Date Format**
   ```bash
   curl -X GET "http://localhost:3000/api/analytics?startDate=invalid" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 400 Bad Request

---

### API 2: GET /api/dashboard/stats

**Status:** Partially Complete - Needs Testing

**Test Cases:**

1. **Dashboard Statistics**

   ```bash
   curl -X GET "http://localhost:3000/api/dashboard/stats" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with dashboard statistics

2. **Unauthorized Access**
   ```bash
   curl -X GET "http://localhost:3000/api/dashboard/stats"
   ```
   **Expected:** 401 Unauthorized

---

## Domain 2: Capacity & Schedule Management

### API 3: GET /api/capacity

**Status:** Complete ✅

**Test Cases:**

1. **List All Capacity Blocks**

   ```bash
   curl -X GET "http://localhost:3000/api/capacity" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with array of capacity blocks

2. **Filter by Date**
   ```bash
   curl -X GET "http://localhost:3000/api/capacity?date=2024-01-28" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with filtered capacity blocks

---

### API 4: POST /api/capacity

**Status:** Complete ✅

**Test Cases:**

1. **Create Capacity Block**

   ```bash
   curl -X POST "http://localhost:3000/api/capacity" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "date": "2024-02-01",
       "startTime": "09:00",
       "endTime": "17:00",
       "capacity": 20
     }'
   ```

   **Expected:** 201 Created with new capacity block

2. **Validation Error - Missing Required Fields**
   ```bash
   curl -X POST "http://localhost:3000/api/capacity" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```
   **Expected:** 400 Bad Request with validation errors

---

### API 5: POST /api/capacity/breaks

**Status:** Complete ✅

**Test Cases:**

1. **Create Break**
   ```bash
   curl -X POST "http://localhost:3000/api/capacity/breaks" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "capacityBlockId": "{capacity_block_id}",
       "startTime": "12:00",
       "endTime": "13:00",
       "reason": "Lunch Break"
     }'
   ```
   **Expected:** 201 Created with new break

---

## Domain 3: Configuration & Integration

### API 6: GET /api/integrations

**Status:** Complete ✅

**Test Cases:**

1. **List All Integrations**
   ```bash
   curl -X GET "http://localhost:3000/api/integrations" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with array of integrations

---

### API 7: POST /api/integrations

**Status:** Complete ✅

**Test Cases:**

1. **Create Integration**
   ```bash
   curl -X POST "http://localhost:3000/api/integrations" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Test Integration",
       "type": "API",
       "config": {}
     }'
   ```
   **Expected:** 201 Created with new integration

---

### API 8: GET /api/integrations/[id]

**Status:** Complete ✅

**Test Cases:**

1. **Get Integration by ID**

   ```bash
   curl -X GET "http://localhost:3000/api/integrations/{integration_id}" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with integration details

2. **Not Found**
   ```bash
   curl -X GET "http://localhost:3000/api/integrations/invalid-id" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 404 Not Found

---

## Domain 5: Serviceable Areas & Geography

### API 9: GET /api/serviceable-areas

**Status:** Complete ✅

**Test Cases:**

1. **List All Serviceable Areas**
   ```bash
   curl -X GET "http://localhost:3000/api/serviceable-areas" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with array of serviceable areas

---

### API 10: POST /api/serviceable-areas

**Status:** Complete ✅

**Test Cases:**

1. **Create Serviceable Area**

   ```bash
   curl -X POST "http://localhost:3000/api/serviceable-areas" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "pincode": "110001",
       "areaName": "Connaught Place",
       "city": "New Delhi",
       "state": "Delhi",
       "homeCollectionFee": 100
     }'
   ```

   **Expected:** 201 Created with new serviceable area

2. **Duplicate Pincode**
   ```bash
   curl -X POST "http://localhost:3000/api/serviceable-areas" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "pincode": "110001",
       "areaName": "Duplicate Area"
     }'
   ```
   **Expected:** 409 Conflict - Pincode already exists

---

### API 11: GET /api/serviceable-areas/[id]

**Status:** Complete ✅

**Test Cases:**

1. **Get Serviceable Area by ID**
   ```bash
   curl -X GET "http://localhost:3000/api/serviceable-areas/{area_id}" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with serviceable area details

---

## Domain 6: Test Catalog Management

### API 12: GET /api/tests

**Status:** Complete ✅

**Test Cases:**

1. **Get Unified Test Catalog**

   ```bash
   curl -X GET "http://localhost:3000/api/tests" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with unified catalog (tests, packages, imaging)

2. **Filter by Type**

   ```bash
   curl -X GET "http://localhost:3000/api/tests?type=TEST" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with only lab tests

3. **Filter by Category**

   ```bash
   curl -X GET "http://localhost:3000/api/tests?category=Hematology" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with tests in Hematology category

4. **Search by Name**
   ```bash
   curl -X GET "http://localhost:3000/api/tests?search=CBC" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with tests matching "CBC"

---

## Domain 7: User Management

### API 13: GET /api/users

**Status:** Complete ✅

**Test Cases:**

1. **List All Users**

   ```bash
   curl -X GET "http://localhost:3000/api/users" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with array of users

2. **Filter by Role**

   ```bash
   curl -X GET "http://localhost:3000/api/users?role=DOCTOR" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with users having DOCTOR role

3. **Search by Name**
   ```bash
   curl -X GET "http://localhost:3000/api/users?search=John" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with users matching "John"

---

### API 14: POST /api/users

**Status:** Complete ✅

**Test Cases:**

1. **Create User**

   ```bash
   curl -X POST "http://localhost:3000/api/users" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "firstName": "John",
       "lastName": "Doe",
       "email": "john.doe@example.com",
       "role": "DOCTOR",
       "phone": "1234567890"
     }'
   ```

   **Expected:** 201 Created with new user

2. **Validation Error - Missing Required Fields**
   ```bash
   curl -X POST "http://localhost:3000/api/users" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "firstName": "John"
     }'
   ```
   **Expected:** 400 Bad Request with validation errors

---

## Domain 8: Purchase Orders

### API 15: GET /api/purchase-orders

**Status:** Complete ✅

**Test Cases:**

1. **List All Purchase Orders**

   ```bash
   curl -X GET "http://localhost:3000/api/purchase-orders" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with array of purchase orders

2. **Filter by Status**

   ```bash
   curl -X GET "http://localhost:3000/api/purchase-orders?status=PENDING" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with pending purchase orders

3. **Filter by Vendor**
   ```bash
   curl -X GET "http://localhost:3000/api/purchase-orders?vendorId={vendor_id}" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with purchase orders for specified vendor

---

### API 16: POST /api/purchase-orders

**Status:** Complete ✅

**Test Cases:**

1. **Create Purchase Order**
   ```bash
   curl -X POST "http://localhost:3000/api/purchase-orders" \
     -H "Authorization: Bearer {token}" \
     -H "Content-Type: application/json" \
     -d '{
       "vendorId": "{vendor_id}",
       "items": [
         {
           "itemName": "Test Item",
           "quantity": 10,
           "unitPrice": 100
         }
       ]
     }'
   ```
   **Expected:** 201 Created with new purchase order

---

## Domain 9: WhatsApp Templates

### API 17: GET /api/whatsapp-templates

**Status:** Complete ✅

**Test Cases:**

1. **List All Templates**

   ```bash
   curl -X GET "http://localhost:3000/api/whatsapp-templates" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with array of WhatsApp templates

2. **Filter by Category**

   ```bash
   curl -X GET "http://localhost:3000/api/whatsapp-templates?category=APPOINTMENT" \
     -H "Authorization: Bearer {token}"
   ```

   **Expected:** 200 OK with templates in APPOINTMENT category

3. **Filter by Active Status**
   ```bash
   curl -X GET "http://localhost:3000/api/whatsapp-templates?isActive=true" \
     -H "Authorization: Bearer {token}"
   ```
   **Expected:** 200 OK with only active templates

---

## Testing Checklist

### Functional Testing

- [ ] All GET endpoints return correct data
- [ ] All POST endpoints create records successfully
- [ ] All PUT endpoints update records successfully
- [ ] All DELETE endpoints remove records successfully
- [ ] Filtering works correctly for all applicable endpoints
- [ ] Search functionality works correctly
- [ ] Pagination works correctly (if applicable)

### Security Testing

- [ ] Unauthorized requests return 401
- [ ] Tenant isolation is maintained (no cross-tenant data access)
- [ ] Input validation prevents invalid data
- [ ] SQL injection attempts are blocked
- [ ] XSS attempts are blocked

### Error Handling

- [ ] Validation errors return 400 with clear messages
- [ ] Not found errors return 404
- [ ] Conflict errors return 409
- [ ] Server errors return 500 with appropriate messages
- [ ] Error messages don't expose sensitive information

### Performance Testing

- [ ] Response times are acceptable (< 200ms for most endpoints)
- [ ] No connection leaks under load
- [ ] Connection pool utilization is reasonable
- [ ] No memory leaks during extended testing

### Regression Testing

- [ ] All existing functionality still works
- [ ] No breaking changes to API contracts
- [ ] Response schemas match documentation
- [ ] Status codes match documentation

---

## Reporting Issues

If you encounter any issues during testing, please document:

1. **API Endpoint:** Which API was being tested
2. **Test Case:** Which specific test case failed
3. **Expected Behavior:** What should have happened
4. **Actual Behavior:** What actually happened
5. **Steps to Reproduce:** How to reproduce the issue
6. **Error Messages:** Any error messages or logs
7. **Environment:** Development/staging/production

---

## Sign-Off

Once all testing is complete, please provide sign-off:

**Tester Name:** \***\*\*\*\*\*\*\***\_\_\_\***\*\*\*\*\*\*\***  
**Date:** \***\*\*\*\*\*\*\***\_\_\_\***\*\*\*\*\*\*\***  
**Status:** [ ] Approved [ ] Approved with Minor Issues [ ] Rejected  
**Comments:** \***\*\*\*\*\*\*\***\_\_\_\***\*\*\*\*\*\*\***

---

**Testing Guide Version:** 1.0  
**Last Updated:** January 28, 2026
