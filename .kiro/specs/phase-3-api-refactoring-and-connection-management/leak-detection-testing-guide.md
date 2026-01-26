# Connection Leak Detection and Alerting Testing Guide

## Overview

This guide provides manual testing instructions for the enhanced leak detection and alerting features implemented in Task 4.

## Prerequisites

1. Diagnostic Center application running locally or in test environment
2. Access to application logs (console output)
3. Tool for making HTTP requests (curl, Postman, or browser)
4. Ability to simulate connection load

## What Was Enhanced in Task 4

Task 4 added the following enhancements to the ConnectionMonitor:

1. **Proactive Leak Scanning**: Periodic scanning every 30 seconds for long-held connections
2. **Enhanced Threshold Alerting**: Alert cooldown to prevent log spam
3. **Stack Trace Tracking**: Optional stack trace capture for debugging
4. **Comprehensive Logging**: Detailed logging during critical states
5. **Alert State Tracking**: Tracks how long utilization stays above thresholds

## Test Scenarios

### Test 1: Verify Enhanced Logging Structure

**Objective**: Confirm that the enhanced logging is working correctly

**Steps**:

1. Start the application
2. Monitor the console logs
3. Trigger some database operations (view patients, create appointments, etc.)
4. Observe the log output

**Expected Log Patterns**:

```
[CONNECTION MONITOR] Initialized
[CONNECTION] Acquired: conn-123 for getDiagnosticTenantContext(tenant-1) (tenant: tenant-1)
[CONNECTION] Released: conn-123 after 250ms
```

**Validation**:

- ✓ Logs show connection acquisition with context
- ✓ Logs show connection release with duration
- ✓ Log format is clear and informative

---

### Test 2: Warning Threshold Alert (80% Utilization)

**Objective**: Verify warning alerts when utilization exceeds 80%

**Note**: This test requires simulating high load to reach 8+ concurrent connections

**Steps**:

1. Use a load testing tool to generate concurrent requests
2. Monitor application logs during load
3. Check for warning messages

**Load Test Command** (example):

```bash
# Generate load to trigger 8+ concurrent connections
ab -n 500 -c 8 http://localhost:3000/api/patients
```

**Expected Log Output**:

```
[CONNECTION] Pool utilization at 80% (warning threshold: 80%)
```

**Validation**:

- ✓ Warning log appears when utilization reaches 80%
- ✓ Warning includes current utilization percentage
- ✓ Warning includes threshold value
- ✓ Subsequent warnings respect 1-minute cooldown

**Health Endpoint Check**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response**:

```json
{
  "status": "warning",
  "metrics": {
    "activeConnections": 8,
    "utilizationPercentage": 80
  },
  "warnings": ["Connection pool utilization high (80% >= 80%)"]
}
```

---

### Test 3: Critical Threshold Alert (95% Utilization)

**Objective**: Verify critical alerts and detailed logging when utilization exceeds 95%

**Steps**:

1. Generate very high load to reach 10 concurrent connections
2. Monitor application logs
3. Check for critical error messages with connection details

**Load Test Command**:

```bash
# Generate high load to trigger 10 concurrent connections
ab -n 1000 -c 10 http://localhost:3000/api/patients
```

**Expected Log Output**:

```
[CONNECTION] Pool utilization at 100% (critical threshold: 95%)
[CONNECTION CRITICAL] Pool exhausted: {
  activeConnections: 10,
  connections: [
    {
      id: 'conn-123',
      heldFor: '2s',
      context: 'getDiagnosticTenantContext(tenant-1)',
      tenantId: 'tenant-1',
      stackTrace: 'Not captured'
    },
    // ... more connections
  ]
}
```

**Validation**:

- ✓ Critical error log appears when utilization reaches 95%+
- ✓ Detailed connection information is logged
- ✓ Each connection shows: id, duration held, context, tenant
- ✓ Stack trace status is indicated
- ✓ Subsequent critical alerts respect 1-minute cooldown

**Health Endpoint Check**:

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

**Expected Response**:

```json
{
  "status": "critical",
  "metrics": {
    "activeConnections": 10,
    "utilizationPercentage": 100
  },
  "warnings": ["Connection pool utilization critical (100% >= 95%)"]
}
```

---

### Test 4: Alert Cooldown Verification

**Objective**: Verify that alerts respect the 1-minute cooldown period

**Steps**:

1. Trigger a warning or critical alert (using load test)
2. Keep the load sustained
3. Monitor logs for 2 minutes
4. Count how many times the same alert appears

**Expected Behavior**:

- First alert appears immediately
- No duplicate alerts for 1 minute
- Second alert appears after 1 minute (if condition persists)
- Alerts continue every 1 minute while condition persists

**Validation**:

- ✓ Same alert type doesn't spam logs
- ✓ Alerts appear approximately every 60 seconds
- ✓ Different alert types are independent (warning and critical can both alert)

---

### Test 5: Proactive Leak Detection (30-Second Scan)

**Objective**: Verify periodic leak scanning detects long-held connections

**Note**: This test is difficult to perform manually as it requires holding a connection for 60+ seconds. This will be fully testable after Task 5 integration.

**Current Behavior**:

- Leak scanning runs every 30 seconds
- Detects connections held longer than 60 seconds
- Logs error with connection details

**Expected Log Output** (when leak detected):

```
[CONNECTION LEAK] Connection held too long: {
  connectionId: 'conn-123',
  duration: '75s',
  context: 'getDiagnosticTenantContext(tenant-1)',
  tenantId: 'tenant-1',
  acquiredAt: '2024-01-26T10:30:00.000Z',
  stackTrace: 'Not captured'
}
```

**Validation**:

- ✓ Leak detection runs periodically (every 30s)
- ✓ Detects connections held >60 seconds
- ✓ Logs detailed information about leaked connection
- ✓ Respects alert cooldown (won't spam for same connection)

---

### Test 6: Stack Trace Capture (Optional Feature)

**Objective**: Verify stack trace capture works when enabled

**Note**: This feature is currently not integrated with the client factory. It will be fully testable after Task 5 integration.

**How It Works**:

```typescript
// Normal tracking (no stack trace)
monitor.trackAcquisition("conn-123", "getDiagnosticTenantContext(tenant-1)");

// With stack trace (for debugging)
monitor.trackAcquisition(
  "conn-123",
  "getDiagnosticTenantContext(tenant-1)",
  "tenant-1",
  true,
);
```

**Expected Behavior**:

- When `captureStack=false` (default): No stack trace captured
- When `captureStack=true`: First 8 stack frames captured
- Stack traces appear in leak detection logs
- Stack traces appear in critical state logs

**Validation**:

- ✓ Stack trace capture is optional (default: false)
- ✓ When enabled, captures first 8 frames
- ✓ Stack traces appear in relevant logs
- ✓ Performance impact is minimal when disabled

---

### Test 7: Health Endpoint During Various States

**Objective**: Verify health endpoint reflects current state accurately

**Test Cases**:

**Case 1: Normal State**

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: `status: "healthy"`, no warnings

**Case 2: Warning State** (during 80%+ load)

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: `status: "warning"`, utilization warning in warnings array

**Case 3: Critical State** (during 95%+ load)

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: `status: "critical"`, critical warning in warnings array

**Validation**:

- ✓ Health status matches current utilization
- ✓ Warnings array contains appropriate messages
- ✓ Metrics are accurate
- ✓ Response is always fast (< 100ms)

---

### Test 8: Recovery After High Load

**Objective**: Verify system recovers properly after load decreases

**Steps**:

1. Generate high load (80%+ utilization)
2. Observe warning/critical alerts
3. Stop load test
4. Wait 10-30 seconds
5. Check health endpoint
6. Monitor logs

**Expected Behavior**:

- Utilization decreases as connections are released
- Status returns to "healthy"
- Warnings array becomes empty
- Alert states are reset
- No lingering alerts or errors

**Validation**:

- ✓ Utilization returns to baseline (< 20%)
- ✓ Status changes back to "healthy"
- ✓ No warnings in health response
- ✓ Logs show normal operation
- ✓ Alert tracking is reset

---

## Verification Checklist

After completing all tests, verify:

- [ ] Enhanced logging is working (acquisition, release, warnings, errors)
- [ ] Warning threshold (80%) triggers appropriate alerts
- [ ] Critical threshold (95%) triggers detailed logging
- [ ] Alert cooldown prevents log spam (1-minute intervals)
- [ ] Proactive leak scanning runs every 30 seconds
- [ ] Stack trace tracking is implemented (testable after Task 5)
- [ ] Health endpoint reflects current state accurately
- [ ] System recovers properly after high load
- [ ] No TypeScript errors or runtime errors
- [ ] Performance is acceptable (< 100ms for health checks)

## Important Notes

### Current Limitations

1. **No Active Connection Tracking Yet**: The ConnectionMonitor is implemented but not yet integrated with the actual connection acquisition/release in the client factory (Task 5).

2. **Metrics May Show Zero**: Until Task 5 integration, metrics will show 0 active connections because tracking calls aren't being made.

3. **Focus on Structure**: At this stage, focus testing on:
   - Log message formats and structure
   - Alert cooldown logic
   - Health endpoint response format
   - Code quality and TypeScript compliance

4. **Full Testing After Task 5**: Complete functionality testing (including actual leak detection) will occur after Task 5 when the ConnectionMonitor is integrated with the client factory.

### Testing Strategy

For now, you can verify:

- ✓ Code compiles without errors
- ✓ Health endpoint is accessible
- ✓ Response format is correct
- ✓ Log messages have proper structure
- ✓ Alert cooldown logic is implemented

Full integration testing will happen in Task 5 and Task 6 (load testing).

## Troubleshooting

### Issue: No Logs Appearing

**Possible Causes**:

- Application not running
- Log level too high (only showing errors)
- ConnectionMonitor not initialized

**Solution**:

1. Verify application is running
2. Check console output for `[CONNECTION MONITOR] Initialized`
3. Ensure log level includes INFO and WARN messages

---

### Issue: Alerts Appearing Too Frequently

**Possible Causes**:

- Alert cooldown not working
- Multiple different alert keys being used

**Solution**:

1. Check that alert cooldown is set to 60000ms (1 minute)
2. Verify `shouldAlert()` and `recordAlert()` methods are being called
3. Check that alert keys are consistent

---

### Issue: Stack Traces Not Appearing

**Expected Behavior**:

- Stack traces only appear when `captureStack=true` is passed to `trackAcquisition()`
- By default, stack traces are NOT captured (performance optimization)
- Stack trace status will show "Not captured" in logs

**Solution**:

- This is expected behavior
- Stack trace capture will be configurable in Task 5 integration
- For now, verify the structure is in place

---

## Success Criteria

Task 4 implementation is successful if:

1. ✓ Enhanced leak detection logic is implemented
2. ✓ Utilization threshold monitoring works (80% warning, 95% critical)
3. ✓ Long-held connection detection is implemented (60s timeout)
4. ✓ Stack trace tracking is implemented (optional parameter)
5. ✓ Alert cooldown prevents log spam (1-minute intervals)
6. ✓ Proactive leak scanning runs periodically (30-second intervals)
7. ✓ Detailed logging during critical state
8. ✓ No TypeScript errors
9. ✓ Code follows established patterns
10. ✓ Health endpoint continues to work correctly

## Next Steps

After successful testing and approval:

1. Task 5: Fix identified connection leaks in existing services
2. Task 5: Integrate ConnectionMonitor with client factory
3. Task 6: Load testing to verify zero connection leaks

## Summary

Task 4 has enhanced the ConnectionMonitor with:

- ✅ Proactive leak scanning (every 30 seconds)
- ✅ Enhanced threshold alerting with cooldown
- ✅ Stack trace tracking for debugging
- ✅ Comprehensive logging strategy
- ✅ Alert state tracking

The implementation is complete and ready for integration in Task 5.
