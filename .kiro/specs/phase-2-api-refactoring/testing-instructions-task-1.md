# Manual Testing Instructions: GET /api/lab-orders

## Test 1: List All Lab Orders (No Filters)

```bash
GET http://localhost:3000/api/lab-orders
```

**Expected:** 200 OK with array of lab orders (up to 100), sorted by createdAt desc

## Test 2: Filter by Single Status

```bash
GET http://localhost:3000/api/lab-orders?status=pending
```

**Expected:** 200 OK with only pending orders

## Test 3: Filter by Multiple Statuses

```bash
GET http://localhost:3000/api/lab-orders?status=pending,collected
```

**Expected:** 200 OK with orders having status "pending" OR "collected"

## Test 4: Search by Order Number

```bash
GET http://localhost:3000/api/lab-orders?search=ORD-123
```

**Expected:** 200 OK with orders matching orderNumber (case-insensitive)

## Test 5: Search by Patient Name

```bash
GET http://localhost:3000/api/lab-orders?search=John
```

**Expected:** 200 OK with orders where patient firstName or lastName contains "John"

## Test 6: Search by Patient Phone

```bash
GET http://localhost:3000/api/lab-orders?search=9876543210
```

**Expected:** 200 OK with orders where patient phone contains the number

## Test 7: Filter by Date

```bash
GET http://localhost:3000/api/lab-orders?date=2026-01-24
```

**Expected:** 200 OK with orders created on 2026-01-24 (00:00:00 to 23:59:59)

## Test 8: Combined Filters

```bash
GET http://localhost:3000/api/lab-orders?status=pending&search=John&date=2026-01-24
```

**Expected:** 200 OK with orders matching ALL criteria

## Test 9: Empty Results

```bash
GET http://localhost:3000/api/lab-orders?search=NONEXISTENT12345
```

**Expected:** 200 OK with empty array []

## Test 10: Unauthorized Access

```bash
GET http://localhost:3000/api/lab-orders
(without authentication)
```

**Expected:** 401 Unauthorized

## Verification Checklist

- [ ] All orders belong to authenticated user's tenant
- [ ] Test parameters have `referenceRange` field calculated correctly
- [ ] Package parameters are flattened from all tests
- [ ] Results and samples are included when available
- [ ] Maximum 100 orders returned
- [ ] Orders sorted by createdAt descending
- [ ] Response structure matches previous implementation exactly
