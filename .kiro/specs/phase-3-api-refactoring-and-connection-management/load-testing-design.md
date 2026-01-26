# Load Testing Design: Connection Leak Verification

## Overview

This document defines the load testing approach for verifying zero connection leaks in the Phase 3 connection management implementation. The load test will stress the system with concurrent requests while monitoring connection pool metrics to ensure proper connection lifecycle management.

## Load Testing Tool

**Tool**: Apache Bench (ab) or Artillery

**Rationale**:

- **Apache Bench (ab)**: Simple, built-in on most systems, perfect for basic load testing
- **Artillery**: More advanced, supports complex scenarios, better reporting
- **Recommendation**: Start with Apache Bench for simplicity, escalate to Artillery if needed

## Load Testing Parameters

### Test Configuration

| Parameter                | Value                     | Rationale                                                 |
| ------------------------ | ------------------------- | --------------------------------------------------------- |
| **Concurrent Requests**  | 100                       | Sufficient to stress connection pool (max 10 connections) |
| **Total Requests**       | 1000                      | Enough iterations to detect leaks                         |
| **Test Duration**        | ~2-3 minutes              | Long enough to observe connection behavior                |
| **Target Endpoint**      | `/api/health/connections` | Lightweight endpoint that exercises connection pool       |
| **Additional Endpoints** | Various API endpoints     | Test real-world scenarios                                 |
| **Ramp-up Time**         | 10 seconds                | Gradual increase to avoid overwhelming system             |

### Test Phases

**Phase 1: Baseline Measurement** (30 seconds)

- Measure idle connection count before load
- Record baseline metrics from `/api/health/connections`
- Expected: 0-2 active connections

**Phase 2: Load Application** (2-3 minutes)

- Apply 100 concurrent requests
- Monitor connection pool utilization
- Check for "too many connections" errors
- Expected: 80-100% utilization during load, no errors

**Phase 3: Cooldown & Verification** (30 seconds)

- Stop load generation
- Wait for connections to be released
- Measure final connection count
- Expected: Return to baseline (0-2 active connections)

## Success Criteria

### Primary Criteria (MUST PASS)

1. **Zero Connection Leaks**
   - Active connection count returns to baseline after load stops
   - No connections remain held after 30-second cooldown
   - Metric: `activeConnections` should equal baseline ±1

2. **Connection Pool Utilization < 80%**
   - During normal load, utilization stays below warning threshold
   - Metric: `utilizationPercentage` < 80% for 90% of test duration

3. **No "Too Many Connections" Errors**
   - Zero database connection errors during load test
   - All requests complete successfully or fail gracefully
   - Metric: 0 connection pool exhaustion errors

### Secondary Criteria (SHOULD PASS)

4. **Response Time Acceptable**
   - 95th percentile response time < 500ms
   - 99th percentile response time < 1000ms
   - Metric: Response time distribution

5. **Connection Acquisition Time**
   - Average connection acquisition < 100ms
   - Max connection acquisition < 500ms
   - Metric: `averageAcquisitionTime` from health endpoint

6. **No Long-Held Connections**
   - No connections held longer than 60 seconds
   - Metric: `longestHeldConnection` < 60000ms

## Test Scenarios

### Scenario 1: Health Endpoint Load Test

**Purpose**: Verify basic connection management under load

**Configuration**:

```bash
# Apache Bench
ab -n 1000 -c 100 -t 120 http://localhost:3000/api/health/connections

# Artillery
artillery quick --count 100 --num 1000 http://localhost:3000/api/health/connections
```

**Expected Behavior**:

- All requests complete successfully
- Connection pool utilization peaks at 80-90%
- Connections released after each request
- No errors in logs

### Scenario 2: Mixed API Endpoint Load Test

**Purpose**: Test real-world API usage patterns

**Endpoints to Test**:

- GET `/api/patients` (list operation)
- GET `/api/patients/[id]` (single retrieval)
- POST `/api/patients` (creation operation)
- GET `/api/lab-orders` (list with joins)

**Configuration**:

```yaml
# Artillery config (artillery-load-test.yml)
config:
  target: "http://localhost:3003"
  phases:
    - duration: 120
      arrivalRate: 10
      name: "Sustained load"
scenarios:
  - name: "Mixed API calls"
    flow:
      - get:
          url: "/api/patients"
      - get:
          url: "/api/patients/{{ $randomString() }}"
      - post:
          url: "/api/patients"
          json:
            name: "Test Patient"
            email: "test@example.com"
      - get:
          url: "/api/lab-orders"
```

**Expected Behavior**:

- All endpoints maintain proper connection management
- No connection leaks across different operation types
- Consistent connection cleanup

### Scenario 3: Sustained Load Test

**Purpose**: Detect slow leaks that accumulate over time

**Configuration**:

```bash
# Run for 5 minutes with moderate load
ab -n 3000 -c 50 -t 300 http://localhost:3003/api/health/connections
```

**Expected Behavior**:

- Connection count remains stable throughout test
- No gradual increase in active connections
- Memory usage remains stable

## Monitoring During Load Test

### Real-Time Monitoring

**Monitor these metrics every 10 seconds during load**:

1. **Connection Health Endpoint**

   ```bash
   watch -n 10 'curl -s http://localhost:3003/api/health/connections | jq'
   ```

2. **Database Connection Count** (if accessible)

   ```sql
   SELECT count(*) FROM pg_stat_activity WHERE datname = 'healthai_diagnostics';
   ```

3. **Application Logs**
   - Watch for connection warnings
   - Watch for leak detection alerts
   - Watch for error messages

### Metrics to Capture

| Metric                  | Source           | Frequency  | Purpose                 |
| ----------------------- | ---------------- | ---------- | ----------------------- |
| Active Connections      | Health endpoint  | Every 10s  | Track connection usage  |
| Utilization %           | Health endpoint  | Every 10s  | Detect high utilization |
| Response Time           | Load test tool   | Continuous | Performance monitoring  |
| Error Rate              | Load test tool   | Continuous | Detect failures         |
| Longest Held Connection | Health endpoint  | Every 10s  | Detect potential leaks  |
| Warning/Error Logs      | Application logs | Continuous | Identify issues         |

## Test Execution Steps

### Pre-Test Checklist

- [ ] Application is running in development mode
- [ ] Database is accessible and healthy
- [ ] Connection monitoring is enabled
- [ ] Health endpoint is responding
- [ ] Baseline metrics are recorded
- [ ] Log monitoring is set up

### Execution Steps

1. **Record Baseline**

   ```bash
   curl http://localhost:3003/api/health/connections | jq > baseline-metrics.json
   ```

2. **Start Log Monitoring**

   ```bash
   # In separate terminal
   tail -f logs/application.log | grep -i "connection"
   ```

3. **Start Metrics Monitoring**

   ```bash
   # In separate terminal
   watch -n 10 'curl -s http://localhost:3003/api/health/connections | jq'
   ```

4. **Execute Load Test**

   ```bash
   # Apache Bench
   ab -n 1000 -c 100 -t 120 http://localhost:3003/api/health/connections > load-test-results.txt

   # OR Artillery
   artillery run artillery-load-test.yml --output load-test-results.json
   ```

5. **Wait for Cooldown** (30 seconds)

   ```bash
   sleep 30
   ```

6. **Record Final Metrics**

   ```bash
   curl http://localhost:3003/api/health/connections | jq > final-metrics.json
   ```

7. **Compare Baseline vs Final**
   ```bash
   diff baseline-metrics.json final-metrics.json
   ```

### Post-Test Analysis

1. **Verify Zero Leaks**
   - Compare `activeConnections` in baseline vs final
   - Should be equal or within ±1
   - Document any discrepancies

2. **Check Utilization**
   - Review peak utilization during load
   - Should be < 80% for most of test
   - Document any spikes above 80%

3. **Review Errors**
   - Check load test output for errors
   - Review application logs for warnings
   - Document any connection-related errors

4. **Analyze Response Times**
   - Calculate 50th, 95th, 99th percentiles
   - Compare against success criteria
   - Document any performance issues

## Test Results Documentation

### Results Template

```markdown
# Load Test Results - [Date]

## Test Configuration

- Tool: [Apache Bench / Artillery]
- Concurrent Requests: 100
- Total Requests: 1000
- Duration: [X] minutes
- Target Endpoint: [endpoint]

## Baseline Metrics

- Active Connections: [X]
- Idle Connections: [X]
- Total Connections: [X]
- Utilization: [X]%

## Load Test Metrics

- Requests Completed: [X]
- Requests Failed: [X]
- Average Response Time: [X]ms
- 95th Percentile: [X]ms
- 99th Percentile: [X]ms
- Peak Utilization: [X]%
- Max Active Connections: [X]

## Final Metrics (After Cooldown)

- Active Connections: [X]
- Idle Connections: [X]
- Total Connections: [X]
- Utilization: [X]%

## Success Criteria Results

- ✅/❌ Zero Connection Leaks: [baseline vs final]
- ✅/❌ Utilization < 80%: [peak utilization]
- ✅/❌ No Connection Errors: [error count]
- ✅/❌ Response Time < 500ms (95th): [actual time]
- ✅/❌ Connection Acquisition < 100ms: [actual time]
- ✅/❌ No Long-Held Connections: [longest held]

## Issues Found

[List any issues, warnings, or anomalies]

## Conclusion

[PASS / FAIL] - [Summary of results]
```

## Troubleshooting

### Issue: High Connection Utilization (>80%)

**Symptoms**:

- Utilization consistently above 80%
- Warning logs appearing frequently

**Investigation**:

1. Check if connection pool size is too small
2. Review connection acquisition patterns
3. Look for slow queries holding connections

**Resolution**:

- Increase connection pool size if justified
- Optimize slow queries
- Review connection lifecycle in services

### Issue: Connection Leaks Detected

**Symptoms**:

- Active connections don't return to baseline
- Gradual increase in connection count
- Leak warnings in logs

**Investigation**:

1. Review stack traces from leak detection
2. Identify services not releasing connections
3. Check for missing error handling

**Resolution**:

- Fix identified services
- Add proper connection cleanup in error paths
- Re-run load test to verify fix

### Issue: "Too Many Connections" Errors

**Symptoms**:

- 503 errors during load test
- Connection pool exhaustion errors
- Requests timing out

**Investigation**:

1. Check if load is too high for pool size
2. Review connection acquisition time
3. Look for connection leaks

**Resolution**:

- Reduce concurrent load
- Fix any connection leaks
- Consider increasing pool size if appropriate

## Next Steps After Load Testing

1. **If Tests Pass**:
   - Document results
   - Get user approval
   - Proceed to task 7 (Connection Management Checkpoint)

2. **If Tests Fail**:
   - Document failures
   - Identify root causes
   - Fix issues
   - Re-run load tests
   - Repeat until all criteria pass

## References

- Requirements: 25.2, 25.3, 25.4
- Design Document: Connection Management section
- Connection Monitor Implementation: `packages/services/src/infrastructure/connection-monitor.ts`
- Health Endpoint: `apps/diagnostic-center/app/api/health/connections/route.ts`
