# Connection Cleanup Verification Guide

## Overview

This guide provides step-by-step instructions for verifying that database connections are properly cleaned up after load testing, ensuring zero connection leaks.

## Prerequisites

- Load test has been executed (Task 6.3)
- Access to the diagnostic-center application
- Access to database monitoring tools (optional but recommended)
- Load test results files available

## Verification Steps

### Step 1: Wait for Cooldown Period

**Purpose**: Allow all connections to be released naturally after load stops.

**Actions**:

1. Ensure all load generation has stopped
2. Wait for 30 seconds minimum (recommended: 60 seconds for thorough verification)
3. Do not perform any operations on the application during cooldown

**Expected Behavior**:

- All active requests should complete
- Connection pool should release unused connections
- Active connection count should decrease to baseline levels

### Step 2: Check Connection Count Returns to Baseline

**Purpose**: Verify that the number of active connections matches the pre-load baseline.

#### Method A: Using Health Endpoint (If Accessible)

```powershell
# Get current connection metrics
$health = Invoke-RestMethod -Uri "http://localhost:3003/api/health/connections" -Method Get

# Display metrics
Write-Host "Current Metrics:"
Write-Host "  Active Connections: $($health.metrics.activeConnections)"
Write-Host "  Idle Connections: $($health.metrics.idleConnections)"
Write-Host "  Total Connections: $($health.metrics.totalConnections)"
Write-Host "  Utilization: $($health.metrics.utilizationPercentage)%"
```

#### Method B: Using Database Query

```sql
-- PostgreSQL: Check active connections
SELECT
    count(*) as total_connections,
    count(*) FILTER (WHERE state = 'active') as active_connections,
    count(*) FILTER (WHERE state = 'idle') as idle_connections
FROM pg_stat_activity
WHERE datname = 'your_database_name';

-- Check for long-running connections
SELECT
    pid,
    usename,
    application_name,
    state,
    query_start,
    state_change,
    EXTRACT(EPOCH FROM (now() - query_start)) as duration_seconds
FROM pg_stat_activity
WHERE datname = 'your_database_name'
AND state != 'idle'
ORDER BY query_start;
```

#### Method C: Using Application Logs

```powershell
# Search for connection-related log entries
Get-Content -Path "path/to/application.log" -Tail 100 | Select-String -Pattern "connection"
```

**Success Criteria**:

- Active connections ≤ Baseline + 1
- No connections in "active" state for > 60 seconds
- Utilization percentage < 20%

**Failure Indicators**:

- Active connections significantly higher than baseline
- Connections stuck in "active" state
- Utilization percentage remains high (> 50%)

### Step 3: Verify Zero Leaked Connections

**Purpose**: Confirm that no connections are being held indefinitely.

#### Check 1: Compare Baseline vs Final Metrics

```powershell
# Load baseline and final metrics
$baseline = Get-Content ".kiro/specs/phase-3-api-refactoring-and-connection-management/load-test-results/baseline-*.json" | ConvertFrom-Json
$final = Get-Content ".kiro/specs/phase-3-api-refactoring-and-connection-management/load-test-results/final-*.json" | ConvertFrom-Json

# Calculate difference
$baselineActive = $baseline.metrics.activeConnections
$finalActive = $final.metrics.activeConnections
$difference = $finalActive - $baselineActive

Write-Host "Connection Leak Analysis:"
Write-Host "  Baseline Active: $baselineActive"
Write-Host "  Final Active: $finalActive"
Write-Host "  Difference: $difference"

if ([Math]::Abs($difference) -le 1) {
    Write-Host "  Result: NO LEAK ✅" -ForegroundColor Green
} else {
    Write-Host "  Result: LEAK DETECTED ❌" -ForegroundColor Red
}
```

#### Check 2: Review Connection Lifecycle Logs

Look for these patterns in application logs:

**Good Patterns** (No Leaks):

```
[ConnectionMonitor] Connection acquired: pool utilization 30%
[ConnectionMonitor] Connection released: pool utilization 20%
[ConnectionMonitor] Connection lifecycle: 250ms
```

**Bad Patterns** (Potential Leaks):

```
[ConnectionMonitor] WARNING: Connection held for 65000ms
[ConnectionMonitor] WARNING: Pool utilization above 80%
[ConnectionMonitor] CRITICAL: Potential connection leak detected
```

#### Check 3: Analyze Metrics CSV

```powershell
# Load and analyze metrics
$metrics = Import-Csv ".kiro/specs/phase-3-api-refactoring-and-connection-management/load-test-results/metrics-*.csv"

# Calculate statistics
$maxUtilization = ($metrics | Measure-Object -Property Utilization -Maximum).Maximum
$avgUtilization = ($metrics | Measure-Object -Property Utilization -Average).Average
$maxLongestHeld = ($metrics | Measure-Object -Property LongestHeld -Maximum).Maximum

Write-Host "Metrics Analysis:"
Write-Host "  Max Utilization: $maxUtilization%"
Write-Host "  Avg Utilization: $([Math]::Round($avgUtilization, 2))%"
Write-Host "  Max Longest Held: $maxLongestHeld ms"

# Check for concerning trends
if ($maxUtilization -gt 95) {
    Write-Host "  ⚠️  WARNING: Utilization exceeded 95%" -ForegroundColor Yellow
}

if ($maxLongestHeld -gt 60000) {
    Write-Host "  ⚠️  WARNING: Connection held > 60 seconds" -ForegroundColor Yellow
}
```

**Success Criteria**:

- Difference between baseline and final ≤ 1 connection
- No connections held > 60 seconds
- No leak warnings in logs

**Failure Indicators**:

- Difference > 1 connection
- Connections held > 60 seconds
- Leak warnings present in logs

### Step 4: Check Logs for Leak Warnings

**Purpose**: Identify any leak detection alerts generated during the test.

```powershell
# Search for leak-related log entries
$logPath = "path/to/application.log"

# Check for warnings
$warnings = Get-Content $logPath | Select-String -Pattern "WARNING.*connection|leak|pool utilization"

if ($warnings.Count -gt 0) {
    Write-Host "⚠️  Found $($warnings.Count) connection warnings:" -ForegroundColor Yellow
    $warnings | ForEach-Object { Write-Host "  $_" -ForegroundColor Gray }
} else {
    Write-Host "✅ No connection warnings found" -ForegroundColor Green
}

# Check for critical errors
$errors = Get-Content $logPath | Select-String -Pattern "CRITICAL.*connection|too many connections|pool exhausted"

if ($errors.Count -gt 0) {
    Write-Host "❌ Found $($errors.Count) critical connection errors:" -ForegroundColor Red
    $errors | ForEach-Object { Write-Host "  $_" -ForegroundColor Gray }
} else {
    Write-Host "✅ No critical connection errors found" -ForegroundColor Green
}
```

**Success Criteria**:

- Zero critical connection errors
- Zero or minimal warnings (< 5)
- No "too many connections" errors

**Failure Indicators**:

- Critical connection errors present
- Multiple leak warnings
- "Too many connections" errors

## Verification Checklist

Use this checklist to ensure all verification steps are completed:

- [ ] **Cooldown Period Complete**
  - [ ] Waited minimum 30 seconds after load stopped
  - [ ] No operations performed during cooldown

- [ ] **Connection Count Verified**
  - [ ] Current active connections recorded
  - [ ] Compared to baseline
  - [ ] Difference ≤ 1 connection

- [ ] **Zero Leaks Confirmed**
  - [ ] Baseline vs final comparison shows no leak
  - [ ] No connections held > 60 seconds
  - [ ] Utilization returned to normal (< 20%)

- [ ] **Logs Reviewed**
  - [ ] No critical connection errors
  - [ ] Minimal or zero warnings
  - [ ] No "too many connections" errors

- [ ] **Metrics Analyzed**
  - [ ] Peak utilization < 95%
  - [ ] Average utilization reasonable
  - [ ] No concerning trends

## Results Documentation Template

```markdown
# Connection Cleanup Verification Results

## Test Information

- Date: [Date]
- Load Test Duration: [Duration]
- Cooldown Period: [Duration]

## Baseline Metrics

- Active Connections: [X]
- Idle Connections: [X]
- Total Connections: [X]
- Utilization: [X]%

## Final Metrics (After Cooldown)

- Active Connections: [X]
- Idle Connections: [X]
- Total Connections: [X]
- Utilization: [X]%

## Leak Analysis

- Difference: [X] connections
- Result: [NO LEAK ✅ / LEAK DETECTED ❌]

## Log Analysis

- Critical Errors: [X]
- Warnings: [X]
- "Too Many Connections" Errors: [X]

## Metrics Analysis

- Max Utilization: [X]%
- Avg Utilization: [X]%
- Max Longest Held: [X]ms

## Overall Result

[✅ PASS / ❌ FAIL]

## Issues Found

[List any issues or concerns]

## Recommendations

[List any recommendations for improvement]
```

## Troubleshooting

### Issue: Active Connections Not Returning to Baseline

**Possible Causes**:

1. Services not releasing connections properly
2. Long-running queries still executing
3. Connection pool not configured correctly

**Actions**:

1. Review service implementations for proper connection cleanup
2. Check for long-running queries in database
3. Verify connection pool configuration
4. Review error handling in services

### Issue: Connections Held > 60 Seconds

**Possible Causes**:

1. Slow queries
2. Missing connection release in error paths
3. Transaction not committed/rolled back

**Actions**:

1. Identify slow queries and optimize
2. Review error handling code paths
3. Ensure transactions are properly closed
4. Add connection lifecycle logging

### Issue: High Utilization After Cooldown

**Possible Causes**:

1. Background jobs holding connections
2. Connection pool size too small
3. Connections not being released

**Actions**:

1. Check for background jobs/workers
2. Review connection pool configuration
3. Audit service methods for connection leaks
4. Increase pool size if justified

## Next Steps

After completing verification:

1. **If All Checks Pass**:
   - Document results using the template above
   - Proceed to Task 6.5 (Present results and wait for approval)

2. **If Issues Found**:
   - Document all issues in detail
   - Identify root causes
   - Fix identified issues
   - Re-run load test (Task 6.3)
   - Re-verify cleanup (Task 6.4)

## References

- Requirements: 25.3
- Design Document: Connection Management section
- Connection Monitor Implementation: `packages/services/src/infrastructure/connection-monitor.ts`
- Load Test Design: `.kiro/specs/phase-3-api-refactoring-and-connection-management/load-testing-design.md`
