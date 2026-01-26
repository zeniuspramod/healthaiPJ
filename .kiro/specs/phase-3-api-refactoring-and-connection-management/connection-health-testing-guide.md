# Connection Health Endpoint Testing Guide

## Overview

This guide provides manual testing instructions for the `/api/health/connections` endpoint that monitors database connection pool health.

## Prerequisites

1. Diagnostic Center application running locally or in test environment
2. Access to the application URL (e.g., `http://localhost:3000`)
3. Tool for making HTTP requests (curl, Postman, or browser)

## Test Scenarios

### Test 1: Basic Health Check (Normal Load)

**Objective**: Verify the endpoint returns health metrics under normal conditions

**Steps**:

1. Ensure the application is running with minimal load
2. Make a GET request to the health endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response** (200 OK):

```json
{
  "status": "healthy",
  "metrics": {
    "activeConnections": 0-3,
    "idleConnections": 7-10,
    "totalConnections": 10,
    "utilizationPercentage": 0-30,
    "averageAcquisitionTime": 0-50,
    "longestHeldConnection": 0-1000,
    "potentialLeaks": []
  },
  "warnings": [],
  "timestamp": "2024-01-26T10:30:00.000Z"
}
```

**Validation**:

- ✓ Status code is 200
- ✓ `status` field is "healthy"
- ✓ `activeConnections` + `idleConnections` = `totalConnections` (10)
- ✓ `utilizationPercentage` is less than 80%
- ✓ `warnings` array is empty
- ✓ `potentialLeaks` array is empty
- ✓ `timestamp` is a valid ISO 8601 date string

---

### Test 2: Health Check During Active Usage

**Objective**: Verify metrics update correctly during active database operations

**Steps**:

1. Open multiple browser tabs/windows to the diagnostic center application
2. Perform various operations (view patients, create appointments, etc.)
3. While operations are running, call the health endpoint

**Request**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response** (200 OK):

```json
{
  "status": "healthy",
  "metrics": {
    "activeConnections": 2-5,
    "idleConnections": 5-8,
    "totalConnections": 10,
    "utilizationPercentage": 20-50,
    "averageAcquisitionTime": 10-100,
    "longestHeldConnection": 100-5000,
    "potentialLeaks": []
  },
  "warnings": [],
  "timestamp": "2024-01-26T10:35:00.000Z"
}
```

**Validation**:

- ✓ Status code is 200
- ✓ `status` field is "healthy" (if utilization < 80%)
- ✓ `activeConnections` is greater than Test 1
- ✓ `utilizationPercentage` reflects increased usage
- ✓ `averageAcquisitionTime` is reasonable (< 200ms)
- ✓ No warnings if utilization is below 80%

---

### Test 3: Verify Response Format

**Objective**: Ensure all required fields are present and correctly typed

**Steps**:

1. Call the health endpoint
2. Inspect the response structure

**Request**:

```bash
curl -X GET "http://localhost:3000/api/health/connections" | jq
```

**Expected Response Structure**:

```json
{
  "status": "string (healthy|warning|critical)",
  "metrics": {
    "activeConnections": "number",
    "idleConnections": "number",
    "totalConnections": "number",
    "utilizationPercentage": "number",
    "averageAcquisitionTime": "number",
    "longestHeldConnection": "number",
    "potentialLeaks": "array of strings"
  },
  "warnings": "array of strings",
  "timestamp": "ISO 8601 string"
}
```

**Validation**:

- ✓ All required fields are present
- ✓ Field types match expected types
- ✓ Numbers are non-negative
- ✓ Arrays are valid (even if empty)
- ✓ Timestamp is valid ISO 8601 format

---

### Test 4: Multiple Consecutive Requests

**Objective**: Verify the endpoint handles multiple requests correctly

**Steps**:

1. Make 5-10 consecutive requests to the health endpoint
2. Observe the metrics changes

**Request**:

```bash
for i in {1..10}; do
  echo "Request $i:"
  curl -X GET "http://localhost:3000/api/health/connections"
  echo ""
  sleep 1
done
```

**Expected Behavior**:

- ✓ All requests return 200 OK
- ✓ Metrics update between requests
- ✓ No errors or timeouts
- ✓ Response time is consistent (< 100ms)

---

### Test 5: Cache Headers Verification

**Objective**: Ensure health check responses are not cached

**Steps**:

1. Make a request and inspect response headers
2. Verify cache control headers

**Request**:

```bash
curl -v -X GET "http://localhost:3000/api/health/connections"
```

**Expected Headers**:

```
Cache-Control: no-store, no-cache, must-revalidate
```

**Validation**:

- ✓ Cache-Control header is present
- ✓ Header prevents caching
- ✓ Each request returns fresh data

---

### Test 6: Browser Access

**Objective**: Verify the endpoint is accessible via browser

**Steps**:

1. Open a web browser
2. Navigate to: `http://localhost:3000/api/health/connections`
3. Observe the JSON response

**Expected Behavior**:

- ✓ Browser displays JSON response
- ✓ Response is formatted and readable
- ✓ No authentication required
- ✓ No CORS errors

---

## Advanced Testing Scenarios

### Test 7: Simulated High Load (Warning Threshold)

**Objective**: Verify warning status when utilization exceeds 80%

**Note**: This test requires generating significant load on the application

**Steps**:

1. Use a load testing tool (e.g., Apache Bench, k6) to generate concurrent requests
2. Monitor the health endpoint during load

**Load Test Command** (example using Apache Bench):

```bash
# Generate 50 concurrent requests to trigger database operations
ab -n 1000 -c 50 http://localhost:3000/api/patients
```

**Health Check During Load**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response** (if utilization > 80%):

```json
{
  "status": "warning",
  "metrics": {
    "activeConnections": 8-9,
    "idleConnections": 1-2,
    "totalConnections": 10,
    "utilizationPercentage": 80-94,
    "averageAcquisitionTime": 50-200,
    "longestHeldConnection": 1000-30000,
    "potentialLeaks": []
  },
  "warnings": [
    "Connection pool utilization high (80% >= 80%)"
  ],
  "timestamp": "2024-01-26T10:40:00.000Z"
}
```

**Validation**:

- ✓ `status` changes to "warning" when utilization >= 80%
- ✓ `warnings` array contains utilization warning
- ✓ Metrics accurately reflect high load

---

### Test 8: Recovery After Load

**Objective**: Verify metrics return to normal after load decreases

**Steps**:

1. After completing Test 7, stop the load test
2. Wait 10-30 seconds
3. Check the health endpoint again

**Request**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response**:

```json
{
  "status": "healthy",
  "metrics": {
    "activeConnections": 0-2,
    "idleConnections": 8-10,
    "totalConnections": 10,
    "utilizationPercentage": 0-20,
    "averageAcquisitionTime": 10-50,
    "longestHeldConnection": 0-1000,
    "potentialLeaks": []
  },
  "warnings": [],
  "timestamp": "2024-01-26T10:45:00.000Z"
}
```

**Validation**:

- ✓ `status` returns to "healthy"
- ✓ `activeConnections` decreases to baseline
- ✓ `utilizationPercentage` drops below 80%
- ✓ `warnings` array is empty
- ✓ Connection pool has recovered

---

## Troubleshooting

### Issue: Endpoint Returns 404

**Possible Causes**:

- Application not running
- Incorrect URL
- Route file not properly created

**Solution**:

1. Verify application is running: `npm run dev` or check process
2. Confirm URL is correct: `http://localhost:3000/api/health/connections`
3. Check that `apps/diagnostic-center/app/api/health/connections/route.ts` exists

---

### Issue: Endpoint Returns 500

**Possible Causes**:

- ConnectionMonitor not properly initialized
- Import error in route file

**Solution**:

1. Check application logs for errors
2. Verify ConnectionMonitor is exported from `@healthai/services`
3. Restart the application

---

### Issue: Metrics Always Show 0 Active Connections

**Possible Causes**:

- ConnectionMonitor not integrated with client factory yet
- No tracking calls being made

**Solution**:

- This is expected at this stage - Task 3 only implements the monitoring infrastructure
- Task 5 will integrate tracking with the actual connection acquisition/release
- For now, verify the endpoint structure and response format are correct

---

## Success Criteria

The connection health endpoint implementation is successful if:

1. ✓ Endpoint is accessible at `/api/health/connections`
2. ✓ Returns 200 OK status code
3. ✓ Response includes all required fields (status, metrics, warnings, timestamp)
4. ✓ Response format matches the specification
5. ✓ No authentication required (public endpoint)
6. ✓ Cache headers prevent caching
7. ✓ Endpoint responds quickly (< 100ms)
8. ✓ Multiple consecutive requests work correctly
9. ✓ No errors in application logs

## Next Steps

After successful testing:

1. User approval to proceed
2. Task 4: Implement connection leak detection and alerting
3. Task 5: Integrate ConnectionMonitor with client factory to track actual connections
4. Task 6: Load testing to verify zero connection leaks

## Notes

- At this stage (Task 3), the ConnectionMonitor is implemented but not yet integrated with the actual connection acquisition/release in the client factory
- Metrics may show 0 active connections until Task 5 integration is complete
- Focus testing on endpoint availability, response format, and structure
- Full functionality testing will occur after Task 5 integration
