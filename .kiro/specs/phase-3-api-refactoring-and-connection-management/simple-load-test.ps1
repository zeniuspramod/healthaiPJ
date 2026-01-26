# Simple Load Test for Connection Leak Verification
# This script performs a basic load test without requiring Apache Bench

param(
    [string]$BaseUrl = "http://localhost:3003",
    [int]$ConcurrentRequests = 100,
    [int]$TotalRequests = 1000,
    [string]$Endpoint = "/api/health/connections"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Simple Connection Leak Load Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$timestamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$resultsDir = ".kiro/specs/phase-3-api-refactoring-and-connection-management/load-test-results"

# Create results directory
if (!(Test-Path $resultsDir)) {
    New-Item -ItemType Directory -Path $resultsDir | Out-Null
}

$baselineFile = "$resultsDir/baseline-$timestamp.json"
$finalFile = "$resultsDir/final-$timestamp.json"
$metricsFile = "$resultsDir/metrics-$timestamp.csv"
$summaryFile = "$resultsDir/summary-$timestamp.txt"

# Function to get connection health
function Get-ConnectionHealth {
    try {
        $response = Invoke-RestMethod -Uri "$BaseUrl$Endpoint" -Method Get -TimeoutSec 5 -ErrorAction Stop
        return $response
    } catch {
        Write-Host "Warning: Could not fetch connection health: $($_.Exception.Message)" -ForegroundColor Yellow
        return $null
    }
}

# Step 1: Record Baseline
Write-Host "Step 1: Recording Baseline Metrics..." -ForegroundColor Green
$baseline = Get-ConnectionHealth

if ($null -ne $baseline) {
    $baseline | ConvertTo-Json -Depth 10 | Out-File $baselineFile
    Write-Host "Baseline Metrics:" -ForegroundColor White
    Write-Host "  Status: $($baseline.status)" -ForegroundColor Gray
    Write-Host "  Active Connections: $($baseline.metrics.activeConnections)" -ForegroundColor Gray
    Write-Host "  Idle Connections: $($baseline.metrics.idleConnections)" -ForegroundColor Gray
    Write-Host "  Total Connections: $($baseline.metrics.totalConnections)" -ForegroundColor Gray
    Write-Host "  Utilization: $($baseline.metrics.utilizationPercentage)%" -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "Could not get baseline metrics. The endpoint may require authentication or the server may not be running." -ForegroundColor Yellow
    Write-Host "Please ensure:" -ForegroundColor Yellow
    Write-Host "  1. The diagnostic-center app is running on port 3003" -ForegroundColor Gray
    Write-Host "  2. The /api/health/connections endpoint is accessible" -ForegroundColor Gray
    Write-Host "  3. No authentication is required for the health endpoint" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Exiting..." -ForegroundColor Red
    exit 1
}

# Step 2: Execute Load Test
Write-Host "Step 2: Executing Load Test..." -ForegroundColor Green
Write-Host "Configuration:" -ForegroundColor White
Write-Host "  Base URL: $BaseUrl" -ForegroundColor Gray
Write-Host "  Endpoint: $Endpoint" -ForegroundColor Gray
Write-Host "  Concurrent Requests: $ConcurrentRequests" -ForegroundColor Gray
Write-Host "  Total Requests: $TotalRequests" -ForegroundColor Gray
Write-Host ""

# Initialize metrics tracking
"Timestamp,ActiveConnections,IdleConnections,TotalConnections,Utilization,AvgAcquisitionTime,LongestHeld" | Out-File $metricsFile

$startTime = Get-Date
$successCount = 0
$errorCount = 0
$responseTimes = @()
$requestsPerJob = [Math]::Ceiling($TotalRequests / $ConcurrentRequests)

# Start monitoring job
Write-Host "Starting connection monitoring..." -ForegroundColor Cyan
$monitorJob = Start-Job -ScriptBlock {
    param($url, $endpoint, $metricsFile, $duration)
    $endTime = (Get-Date).AddSeconds($duration)
    
    while ((Get-Date) -lt $endTime) {
        try {
            $health = Invoke-RestMethod -Uri "$url$endpoint" -Method Get -TimeoutSec 5 -ErrorAction SilentlyContinue
            if ($null -ne $health) {
                $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
                $line = "$timestamp,$($health.metrics.activeConnections),$($health.metrics.idleConnections),$($health.metrics.totalConnections),$($health.metrics.utilizationPercentage),$($health.metrics.averageAcquisitionTime),$($health.metrics.longestHeldConnection)"
                Add-Content -Path $metricsFile -Value $line
            }
        } catch {
            # Silently continue
        }
        Start-Sleep -Seconds 10
    }
} -ArgumentList $BaseUrl, $Endpoint, $metricsFile, 120

# Generate load using parallel jobs
Write-Host "Generating load with $ConcurrentRequests concurrent workers..." -ForegroundColor Cyan
$jobs = @()

for ($i = 0; $i -lt $ConcurrentRequests; $i++) {
    $job = Start-Job -ScriptBlock {
        param($url, $endpoint, $requests)
        $results = @{
            Success = 0
            Errors = 0
            ResponseTimes = @()
        }
        
        for ($j = 0; $j -lt $requests; $j++) {
            try {
                $start = Get-Date
                $response = Invoke-RestMethod -Uri "$url$endpoint" -Method Get -TimeoutSec 30 -ErrorAction Stop
                $end = Get-Date
                $responseTime = ($end - $start).TotalMilliseconds
                
                $results.Success++
                $results.ResponseTimes += $responseTime
            } catch {
                $results.Errors++
            }
            
            # Small delay to avoid overwhelming the system
            Start-Sleep -Milliseconds 50
        }
        
        return $results
    } -ArgumentList $BaseUrl, $Endpoint, $requestsPerJob
    
    $jobs += $job
}

# Wait for jobs to complete
Write-Host "Waiting for load test to complete..." -ForegroundColor Cyan
$jobs | Wait-Job -Timeout 180 | Out-Null

# Collect results
Write-Host "Collecting results..." -ForegroundColor Cyan
foreach ($job in $jobs) {
    if ($job.State -eq "Completed") {
        $result = Receive-Job -Job $job
        $successCount += $result.Success
        $errorCount += $result.Errors
        $responseTimes += $result.ResponseTimes
    }
    Remove-Job -Job $job -Force
}

# Stop monitoring job
Stop-Job -Job $monitorJob -ErrorAction SilentlyContinue
Remove-Job -Job $monitorJob -Force -ErrorAction SilentlyContinue

$endTime = Get-Date
$totalTime = ($endTime - $startTime).TotalSeconds

Write-Host ""
Write-Host "Load test completed in $([Math]::Round($totalTime, 2)) seconds" -ForegroundColor Green
Write-Host ""

# Calculate statistics
$totalRequests = $successCount + $errorCount
$avgResponseTime = if ($responseTimes.Count -gt 0) { ($responseTimes | Measure-Object -Average).Average } else { 0 }
$minResponseTime = if ($responseTimes.Count -gt 0) { ($responseTimes | Measure-Object -Minimum).Minimum } else { 0 }
$maxResponseTime = if ($responseTimes.Count -gt 0) { ($responseTimes | Measure-Object -Maximum).Maximum } else { 0 }

# Calculate percentiles
$sortedTimes = $responseTimes | Sort-Object
$p50 = if ($sortedTimes.Count -gt 0) { $sortedTimes[[Math]::Floor($sortedTimes.Count * 0.50)] } else { 0 }
$p95 = if ($sortedTimes.Count -gt 0) { $sortedTimes[[Math]::Floor($sortedTimes.Count * 0.95)] } else { 0 }
$p99 = if ($sortedTimes.Count -gt 0) { $sortedTimes[[Math]::Floor($sortedTimes.Count * 0.99)] } else { 0 }

# Step 3: Cooldown
Write-Host "Step 3: Waiting for Cooldown (30 seconds)..." -ForegroundColor Green
Start-Sleep -Seconds 30

# Step 4: Record Final Metrics
Write-Host "Step 4: Recording Final Metrics..." -ForegroundColor Green
$final = Get-ConnectionHealth

if ($null -ne $final) {
    $final | ConvertTo-Json -Depth 10 | Out-File $finalFile
    Write-Host "Final Metrics:" -ForegroundColor White
    Write-Host "  Status: $($final.status)" -ForegroundColor Gray
    Write-Host "  Active Connections: $($final.metrics.activeConnections)" -ForegroundColor Gray
    Write-Host "  Idle Connections: $($final.metrics.idleConnections)" -ForegroundColor Gray
    Write-Host "  Total Connections: $($final.metrics.totalConnections)" -ForegroundColor Gray
    Write-Host "  Utilization: $($final.metrics.utilizationPercentage)%" -ForegroundColor Gray
    Write-Host ""
}

# Step 5: Analyze Results
Write-Host "Step 5: Analyzing Results..." -ForegroundColor Green
Write-Host ""

# Build summary
$summary = @"
========================================
Load Test Results Summary
========================================
Test Configuration:
  Base URL: $BaseUrl
  Endpoint: $Endpoint
  Concurrent Requests: $ConcurrentRequests
  Total Requests: $TotalRequests
  Actual Duration: $([Math]::Round($totalTime, 2)) seconds

Request Statistics:
  Total Requests: $totalRequests
  Successful: $successCount
  Failed: $errorCount
  Success Rate: $([Math]::Round(($successCount / $totalRequests) * 100, 2))%
  Requests/sec: $([Math]::Round($totalRequests / $totalTime, 2))

Response Time Statistics:
  Average: $([Math]::Round($avgResponseTime, 2))ms
  Minimum: $([Math]::Round($minResponseTime, 2))ms
  Maximum: $([Math]::Round($maxResponseTime, 2))ms
  50th Percentile: $([Math]::Round($p50, 2))ms
  95th Percentile: $([Math]::Round($p95, 2))ms
  99th Percentile: $([Math]::Round($p99, 2))ms

Connection Leak Analysis:
"@

if ($null -ne $baseline -and $null -ne $final) {
    $baselineActive = $baseline.metrics.activeConnections
    $finalActive = $final.metrics.activeConnections
    $difference = $finalActive - $baselineActive
    $leakDetected = [Math]::Abs($difference) -gt 1
    
    $summary += @"

  Baseline Active Connections: $baselineActive
  Final Active Connections: $finalActive
  Difference: $difference
  Result: $(if ($leakDetected) { "LEAK DETECTED ❌" } else { "NO LEAK ✅" })

"@
    
    Write-Host "Connection Leak Analysis:" -ForegroundColor White
    Write-Host "  Baseline Active Connections: $baselineActive" -ForegroundColor Gray
    Write-Host "  Final Active Connections: $finalActive" -ForegroundColor Gray
    Write-Host "  Difference: $difference" -ForegroundColor Gray
    
    if ($leakDetected) {
        Write-Host "  Result: LEAK DETECTED ❌" -ForegroundColor Red
    } else {
        Write-Host "  Result: NO LEAK ✅" -ForegroundColor Green
    }
    Write-Host ""
}

# Check success criteria
$summary += @"

Success Criteria:
"@

$criteriaResults = @()

# Criterion 1: Zero Connection Leaks
if ($null -ne $baseline -and $null -ne $final) {
    $leakDetected = [Math]::Abs($final.metrics.activeConnections - $baseline.metrics.activeConnections) -gt 1
    $criteriaResults += "  1. Zero Connection Leaks: $(if (!$leakDetected) { "✅ PASS" } else { "❌ FAIL" })"
} else {
    $criteriaResults += "  1. Zero Connection Leaks: ⚠️  UNABLE TO VERIFY"
}

# Criterion 2: No Connection Errors
$noErrors = $errorCount -eq 0
$criteriaResults += "  2. No Connection Errors: $(if ($noErrors) { "✅ PASS" } else { "❌ FAIL ($errorCount errors)" })"

# Criterion 3: Response Time < 500ms (95th percentile)
$responseTimeOk = $p95 -lt 500
$criteriaResults += "  3. Response Time < 500ms (95th): $(if ($responseTimeOk) { "✅ PASS ($([Math]::Round($p95, 2))ms)" } else { "⚠️  WARNING ($([Math]::Round($p95, 2))ms)" })"

$summary += ($criteriaResults -join "`n")
$summary += "`n"

# Overall result
$allPassed = (!$leakDetected) -and $noErrors
$summary += @"

Overall Result: $(if ($allPassed) { "✅ PASS" } else { "❌ FAIL" })

========================================
"@

# Write summary
$summary | Out-File $summaryFile
Write-Host $summary -ForegroundColor White

Write-Host ""
Write-Host "Results saved to:" -ForegroundColor Cyan
Write-Host "  Baseline: $baselineFile" -ForegroundColor Gray
Write-Host "  Final: $finalFile" -ForegroundColor Gray
Write-Host "  Metrics: $metricsFile" -ForegroundColor Gray
Write-Host "  Summary: $summaryFile" -ForegroundColor Gray
Write-Host ""

if ($allPassed) {
    Write-Host "✅ Load test PASSED - No connection leaks detected!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "❌ Load test FAILED - Issues detected!" -ForegroundColor Red
    exit 1
}
