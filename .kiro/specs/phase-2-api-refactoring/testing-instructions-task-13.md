# Manual Testing Instructions: GET /api/imaging-orders

**API:** GET /api/imaging-orders  
**Task:** 13 - Refactor GET /api/imaging-orders  
**Date:** January 25, 2026

---

## Prerequisites

1. **Authentication:** Ensure you have a valid session/token
2. **Test Data:** Have imaging orders in your diagnostic center
3. **Tool:** Use Postman, Insomnia, curl, or browser DevTools

---

## Base URL

```
http://localhost:3000/api/imaging-orders
```

Replace with your actual domain in production.

---

## Test Cases

### Test 1: List All Orders (No Filters)

**Purpose:** Verify basic functionality returns all orders

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of imaging orders
- Each order should include:
  - Core fields: `id`, `orderNumber`, `queueToken`, `status`, `priority`
  - Patient: `id`, `firstName`, `lastName`, `mrn`
  - Service: `id`, `name`, `category` (may be null)
  - Items: Array of order items
  - Timestamps: `createdAt`, etc.

**Validation:**

- ✅ Returns array of orders
- ✅ Orders are sorted by `createdAt` ascending (oldest first)
- ✅ All orders belong to your tenant
- ✅ Patient and items are included

---

### Test 2: Filter by Single Status

**Purpose:** Verify status filtering works

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?status=scheduled" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders with `status: "scheduled"`

**Validation:**

- ✅ Only returns orders with specified status
- ✅ All returned orders have `status: "scheduled"`

**Repeat with other statuses:**

- `?status=in_progress`
- `?status=completed`
- `?status=cancelled`

---

### Test 3: Filter by Multiple Statuses (Comma-Separated)

**Purpose:** Verify multiple status filtering works

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?status=scheduled,in_progress" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders with either status

**Validation:**

- ✅ Returns orders with `status: "scheduled"` OR `status: "in_progress"`
- ✅ No orders with other statuses

---

### Test 4: Filter by Patient ID

**Purpose:** Verify patient filtering works

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?patientId={patient-id}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders for specified patient

**Validation:**

- ✅ All returned orders have matching `patientId`
- ✅ Patient details are included

---

### Test 5: Search by Order Number

**Purpose:** Verify search functionality

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?search=IMG-" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders matching search term

**Validation:**

- ✅ Returns orders with matching order number
- ✅ Search is case-insensitive

---

### Test 6: Search by Patient Name

**Purpose:** Verify patient name search

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?search=John" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders for patients with matching name

**Validation:**

- ✅ Returns orders where patient firstName or lastName contains "John"
- ✅ Search is case-insensitive

---

### Test 7: Search by MRN

**Purpose:** Verify MRN search

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?search={mrn}" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders for patient with matching MRN

**Validation:**

- ✅ Returns orders for patient with matching MRN
- ✅ Search is case-insensitive

---

### Test 8: Pagination - First Page

**Purpose:** Verify pagination works

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?skip=0&take=10" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Object with pagination metadata

```json
{
  "orders": [...], // Array of 10 orders
  "total": 50,     // Total count
  "pageSize": 10,
  "currentPage": 1
}
```

**Validation:**

- ✅ Returns object (not array) when pagination params used
- ✅ `orders` array has max 10 items
- ✅ `total` shows total count
- ✅ `currentPage` is 1

---

### Test 9: Pagination - Second Page

**Purpose:** Verify pagination navigation

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?skip=10&take=10" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Object with second page of results

**Validation:**

- ✅ Returns different orders than first page
- ✅ `currentPage` is 2
- ✅ `total` remains same

---

### Test 10: Date Range Filter

**Purpose:** Verify date filtering

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?dateFrom=2026-01-01&dateTo=2026-01-31" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders within date range

**Validation:**

- ✅ All returned orders have `createdAt` within specified range
- ✅ Orders outside range are excluded

---

### Test 11: Combined Filters

**Purpose:** Verify multiple filters work together

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?status=scheduled&patientId={id}&skip=0&take=5" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Paginated results matching all filters

**Validation:**

- ✅ All filters applied correctly
- ✅ Pagination works with filters
- ✅ Results match all criteria

---

### Test 12: Invalid Pagination - Negative Skip

**Purpose:** Verify validation works

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?skip=-1" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid skip parameter" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Returns error message

---

### Test 13: Invalid Pagination - Take Too Large

**Purpose:** Verify take limit validation

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?take=200" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid take parameter (must be between 1 and 100)" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Enforces max limit of 100

---

### Test 14: Invalid Date Format

**Purpose:** Verify date validation

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?dateFrom=invalid-date" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 400 Bad Request
- Body: `{ "error": "Invalid dateFrom parameter" }`

**Validation:**

- ✅ Returns 400 status
- ✅ Returns error message

---

### Test 15: Unauthorized Access

**Purpose:** Verify authentication is required

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders"
```

**Expected Response:**

- Status: 401 Unauthorized
- Body: `{ "error": "Unauthorized" }`

**Validation:**

- ✅ Returns 401 status
- ✅ Blocks access without authentication

---

### Test 16: Empty Result Set

**Purpose:** Verify behavior with no matches

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?status=nonexistent" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: `[]` (empty array)

**Validation:**

- ✅ Returns 200 status (not 404)
- ✅ Returns empty array
- ✅ No errors thrown

---

### Test 17: Backward Compatibility - No Pagination Params

**Purpose:** Verify backward compatibility

**Request:**

```bash
curl -X GET "http://localhost:3000/api/imaging-orders?status=scheduled" \
  -H "Cookie: {your-session-cookie}"
```

**Expected Response:**

- Status: 200 OK
- Body: Array of orders (NOT object with pagination)

**Validation:**

- ✅ Returns array directly (backward compatible)
- ✅ No pagination metadata when skip/take not provided
- ✅ Existing clients continue to work

---

## Edge Cases to Test

### Edge Case 1: Very Large Dataset

- Test with tenant having 1000+ orders
- Verify performance is acceptable
- Verify pagination works correctly

### Edge Case 2: Special Characters in Search

- Test search with special characters: `?search=O'Brien`
- Verify no SQL injection or errors

### Edge Case 3: Multiple Comma-Separated Statuses

- Test: `?status=scheduled,in_progress,completed`
- Verify all statuses are included

### Edge Case 4: Date Range - Same Day

- Test: `?dateFrom=2026-01-25&dateTo=2026-01-25`
- Verify orders from that day are returned

---

## Performance Testing

### Performance Test 1: Response Time

- Measure response time for various query combinations
- Should be < 500ms for typical datasets
- Should be < 2s for large datasets with pagination

### Performance Test 2: Large Result Sets

- Test without pagination on large dataset
- Verify default limit (50) is applied
- Verify no memory issues

---

## Regression Testing

### Regression 1: Existing Functionality

- Verify all existing status filters still work
- Verify response structure unchanged (when no pagination)
- Verify ordering (createdAt asc) preserved

### Regression 2: Related Data

- Verify patient data still included
- Verify service data still included
- Verify items still included

---

## Browser Testing (Optional)

If you have a UI that uses this API:

1. **Open Imaging Orders Page**
   - Verify orders load correctly
   - Verify filters work
   - Verify pagination works (if implemented)

2. **Check Network Tab**
   - Verify API calls are successful
   - Verify response format is correct
   - Verify no console errors

---

## Success Criteria

All tests should pass with:

- ✅ Correct HTTP status codes
- ✅ Correct response structure
- ✅ Correct data filtering
- ✅ Correct pagination
- ✅ Correct error handling
- ✅ Backward compatibility maintained
- ✅ No raw database queries in code
- ✅ Template compliance verified

---

## Reporting Issues

If any test fails, please report:

1. Test case number and name
2. Expected behavior
3. Actual behavior
4. Request details (URL, headers, body)
5. Response details (status, body)
6. Screenshots (if applicable)

---

## Next Steps After Testing

Once all tests pass and you approve:

1. Mark Task 13 as complete
2. Proceed to Task 14: Refactor GET /api/imaging-orders/[id]

---

**Testing Completed By:** **\*\*\*\***\_**\*\*\*\***  
**Date:** **\*\*\*\***\_**\*\*\*\***  
**Status:** ☐ Approved ☐ Changes Needed  
**Notes:** **\*\*\*\***\_**\*\*\*\***
