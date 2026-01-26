# Load Test Execution Script for Connection Leak Verification
# This script runs a comprehensive load test and monitors connection health

param(
    [string]$BaseUrl = "http://localhost:3000",
    [int]$ConcurrentRequests = 100,
    [int]$TotalRequests = 1000,
    [int]$Duration = 120,
    [string]$OutputDir = ".kiro/specs/phase-3-api-refactoring-and-connection-management/load-test-results"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Connection Leak Load Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Create output directory
if (!(Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

$timestamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$baselineFile = "$OutputDir/baseline-$timestamp.json"
$finalFile = "$OutputDir/final-$timestamp.json"
$resultsFile = "$OutputDir/results-$timestamp.txt"
$metricsFile = "$OutputDir/metrics-$timestamp.csv"

# Function to get connection health
function Get-ConnectionHealth {
    try {
        $response = Invoke-RestMethod -Uri "$BaseUrl/api/health/connections" -Method Get -ErrorAction Stop
        return $response
    } catch {
        Write-Host "Warning: Could not fetch connection health: $_" -ForegroundColor Yellow
        return $null
    }
}

# Function to format metrics
function Format-Metrics {
    param($metrics)
    if ($null -eq $metrics) {
        return "N/A"
    }
    return @"
Status: $($metrics.status)
Active Connections: $($metrics.metrics.activeConnections)
Idle Connections: $($metrics.metrics.idleConnections)
Total Connections: $($metrics.metrics.totalConnections)
Utilization: $($metrics.metrics.utilizationPercentage)%
Avg Acquisition Time: $($metrics.metrics.averageAcquisitionTime)ms
Longest Held: $($metrics.metrics.longestHeldConnection)ms
"@
}

Write-Host "Step 1: Recording Baseline Metrics..." -ForegroundColor Green
$baseline = Get-ConnectionHealth
if ($null -ne $baseline) {
    $baseline | ConvertTo-Json -Depth 10 | Out-File $baselineFile
    Write-Host "Baseline Metrics:" -ForegroundColor White
    Write-Host (Format-Metrics $baseline) -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "Failed to get baseline metrics. Continuing anyway..." -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "Step 2: Starting Load Test..." -ForegroundColor Green
Write-Host "Configuration:" -ForegroundColor White
Write-Host "  Base URL: $BaseUrl" -ForegroundColor Gray
Write-Host "  Concurrent Requests: $ConcurrentRequests" -ForegroundColor Gray
Write-Host "  Total Requests: $TotalRequests" -ForegroundColor Gray
Write-Host "  Duration: $Duration seconds" -ForegroundColor Gray
Write-Host ""

# Check if Apache Bench is available
$abPath = Get-Command ab -ErrorAction SilentlyContinue
if ($null -eq $abPath) {
    Write-Host "Apache Bench (ab) not found. Attempting alternative load test..." -ForegroundColor Yellow
    Write-Host ""
    
    # Alternative: Use PowerShell to generate load
    Write-Host "Using PowerShell-based load generation..." -ForegroundColor Cyan
    
    $startTime = Get-Date
    $successCount = 0
    $errorCount = 0
    $responseTimes = @()
    
    # Initialize metrics CSV
    "Timestamp,ActiveConnections,IdleConnections,TotalConnections,Utilization,AvgAcquisitionTime,LongestHeld" | Out-File $metricsFile
    
    # Start monitoring job
    $monitorJob = Start-Job -ScriptBlock {
        param($url, $metricsFile, $duration)
        $endTime = (Get-Date).AddSeconds($duration)
        while ((Get-Date) -lt $endTime) {
            try {
                $health = Invoke-RestMethod -Uri "$url/api/health/connections" -Method Get -ErrorAction SilentlyContinue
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
    } -ArgumentList $BaseUrl, $metricsFile, $Duration
    
    Write-Host "Generating load for $Duration seconds..." -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop early" -ForegroundColor Gray
    Write-Host ""
    
    # Generate load using parallel jobs
    $jobs = @()
    $requestsPerJob = [Math]::Ceiling($TotalRequests / $ConcurrentRequests)
    
    for ($i = 0; $i -lt $ConcurrentRequests; $i++) {
        $job = Start-Job -ScriptBlock {
            param($url, $requests)
            $results = @{
                Success = 0
                Errors = 0
                ResponseTimes = @()
            }
            
            for ($j = 0; $j -lt $requests; $j++) {
                try {
                    $start = Get-Date
                    $response = Invoke-RestMethod -Uri "$url/api/health/connections" -Method Get -TimeoutSec 30 -ErrorAction Stop
                    $end = Get-Date
                    $responseTime = ($end - $start).TotalMilliseconds
                    
                    $results.Success++
                    $results.ResponseTimes += $responseTime
                } catch {
                    $results.Errors++
                }
                
                # Small delay to avoid overwhelming the system
                Start-Sleep -Milliseconds 100
            }
            
            return $results
        } -ArgumentList $BaseUrl, $requestsPerJob
        
        $jobs += $job
    }
    
    # Wait for jobs to complete or timeout
    $timeout = $Duration + 30
    $jobs | Wait-Job -Timeout $timeout | Out-Null
    
    # Collect results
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
    Stop-Job -Job $monitorJob
    Remove-Job -Job $monitorJob -Force
    
    $endTime = Get-Date
    $totalTime = ($endTime - $startTime).TotalSeconds
    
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
    
    # Write results
    $results = @"
Load Test Results
=================
Test Configuration:
  Base URL: $BaseUrl
  Concurrent Requests: $ConcurrentRequests
  Total Requests: $TotalRequests
  Target Duration: $Duration seconds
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
"@
    
    $results | Out-File $resultsFile
    Write-Host $results -ForegroundColor White
    Write-Host ""
    
} else {
    Write-Host "Using Apache Bench for load testing..." -ForegroundColor Cyan
    Write-Host ""
    
    # Initialize metrics CSV
    "Timestamp,ActiveConnections,IdleConnections,TotalConnections,Utilization,AvgAcquisitionTime,LongestHeld" | Out-File $metricsFile
    
    # Start monitoring job
    $monitorJob = Start-Job -ScriptBlock {
        param($url, $metricsFile, $duration)
        $endTime = (Get-Date).AddSeconds($duration)
        while ((Get-Date) -lt $endTime) {
            try {
                $health = Invoke-RestMethod -Uri "$url/api/health/connections" -Method Get -ErrorAction SilentlyContinue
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
    } -ArgumentList $BaseUrl, $metricsFile, $Duration
    
    # Run Apache Bench
    $abOutput = & ab -n $TotalRequests -c $ConcurrentRequests -t $Duration "$BaseUrl/api/health/connections" 2>&1
    $abOutput | Out-File $resultsFile
    
    # Stop monitoring job
    Stop-Job -Job $monitorJob
    Remove-Job -Job $monitorJob -Force
    
    Write-Host $abOutput -ForegroundColor White
    Write-Host ""
}

Write-Host "Step 3: Waiting for Cooldown (30 seconds)..." -ForegroundColor Green
Start-Sleep -Seconds 30

Write-Host "Step 4: Recording Final Metrics..." -ForegroundColor Green
$final = Get-ConnectionHealth
if ($null -ne $final) {
    $final | ConvertTo-Json -Depth 10 | Out-File $finalFile
    Write-Host "Final Metrics:" -ForegroundColor White
    Write-Host (Format-Metrics $final) -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "Failed to get final metrics." -ForegroundColor Red
    Write-Host ""
}

Write-Host "Step 5: Analyzing Results..." -ForegroundColor Green
Write-Host ""

# Compare baseline vs final
if ($null -ne $baseline -and $null -ne $final) {
    $baselineActive = $baseline.metrics.activeConnections
    $finalActive = $final.metrics.activeConnections
    $leakDetected = [Math]::Abs($finalActive - $baselineActive) -gt 1
    
    Write-Host "Connection Leak Analysis:" -ForegroundColor White
    Write-Host "  Baseline Active Connections: $baselineActive" -ForegroundColor Gray
    Write-Host "  Final Active Connections: $finalActive" -ForegroundColor Gray
    Write-Host "  Difference: $($finalActive - $baselineActive)" -ForegroundColor Gray
    
    if ($leakDetected) {
        Write-Host "  Result: LEAK DETECTED ❌" -ForegroundColor Red
    } else {
        Write-Host "  Result: NO LEAK ✅" -ForegroundColor Green
    }
    Write-Host ""
    
    # Check utilization
    Write-Host "Connection Utilization:" -ForegroundColor White
    Write-Host "  Peak Utilization: Check metrics file for details" -ForegroundColor Gray
    Write-Host ""
    
    # Check for errors
    Write-Host "Error Analysis:" -ForegroundColor White
    if ($errorCount -gt 0) {
        Write-Host "  Errors Detected: $errorCount ❌" -ForegroundColor Red
    } else {
        Write-Host "  No Errors ✅" -ForegroundColor Green
    }
    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Load Test Complete!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Results saved to:" -ForegroundColor White
Write-Host "  Baseline: $baselineFile" -ForegroundColor Gray
Write-Host "  Final: $finalFile" -ForegroundColor Gray
Write-Host "  Results: $resultsFile" -ForegroundColor Gray
Write-Host "  Metrics: $metricsFile" -ForegroundColor Gray
Write-Host ""
