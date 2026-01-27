# Auth Gateway - Testing Guide

## Quick Start

The Auth Gateway is already running! Let's verify and test it.

## 1. Check if Services are Running

```powershell
# Check all containers
docker ps

# Check auth-gateway specifically
docker ps --filter name=healthai-auth-gateway-qa
```

Expected output:

```
NAMES                      STATUS                   PORTS
healthai-auth-gateway-qa   Up X minutes (healthy)   0.0.0.0:3004->3004/tcp
healthai-postgres-qa       Up X minutes (healthy)   0.0.0.0:5432->5432/tcp
healthai-redis-qa          Up X minutes (healthy)   0.0.0.0:6379->6379/tcp
```

## 2. View Logs

```powershell
# View auth-gateway logs
docker logs -f healthai-auth-gateway-qa

# View last 50 lines
docker logs healthai-auth-gateway-qa --tail 50

# View PostgreSQL logs
docker logs healthai-postgres-qa --tail 20

# View Redis logs
docker logs healthai-redis-qa --tail 20
```

## 3. Test Health Endpoint

### Using PowerShell

```powershell
# Test health endpoint
Invoke-WebRequest -Uri http://localhost:3004/api/health -UseBasicParsing

# Or using curl (if installed)
curl http://localhost:3004/api/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "2026-01-20T...",
  "service": "auth-gateway"
}
```

### Using Browser

Open your browser and navigate to:

- http://localhost:3004/api/health

## 4. Test Login Page

### Using Browser

1. Open: http://localhost:3004/login
2. You should see the Auth Gateway login page

### Using PowerShell

```powershell
# Check if login page loads
$response = Invoke-WebRequest -Uri http://localhost:3004/login -UseBasicParsing
$response.StatusCode  # Should be 200
```

## 5. Test All Pages

### Available Pages

1. **Home Page**: http://localhost:3004/
2. **Login**: http://localhost:3004/login
3. **Forgot Password**: http://localhost:3004/forgot-password
4. **Reset Password**: http://localhost:3004/reset-password
5. **Activate Account**: http://localhost:3004/activate

### Quick Test Script

```powershell
# Test all endpoints
$endpoints = @(
    "http://localhost:3004/",
    "http://localhost:3004/login",
    "http://localhost:3004/forgot-password",
    "http://localhost:3004/activate",
    "http://localhost:3004/api/health"
)

foreach ($endpoint in $endpoints) {
    try {
        $response = Invoke-WebRequest -Uri $endpoint -UseBasicParsing -TimeoutSec 5
        Write-Host "✓ $endpoint - Status: $($response.StatusCode)" -ForegroundColor Green
    } catch {
        Write-Host "✗ $endpoint - Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}
```

## 6. Test API Endpoints

### Test Login API

```powershell
# Test login endpoint (will fail without valid credentials, but should return 400/401)
$body = @{
    email = "test@example.com"
    password = "testpassword"
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri http://localhost:3004/api/auth/login `
    -Method POST `
    -Body $body `
    -ContentType "application/json" `
    -UseBasicParsing `
    -ErrorAction SilentlyContinue

Write-Host "Status: $($response.StatusCode)"
Write-Host "Response: $($response.Content)"
```

### Test Forgot Password API

```powershell
$body = @{
    email = "test@example.com"
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri http://localhost:3004/api/auth/forgot-password `
    -Method POST `
    -Body $body `
    -ContentType "application/json" `
    -UseBasicParsing `
    -ErrorAction SilentlyContinue

Write-Host "Status: $($response.StatusCode)"
```

## 7. Check Database Connection

```powershell
# Connect to PostgreSQL container
docker exec -it healthai-postgres-qa psql -U healthai -d healthai_qa

# Inside PostgreSQL, run:
# \dt public.*          -- List tables in public schema
# \q                    -- Quit
```

## 8. Check Redis Connection

```powershell
# Connect to Redis container
docker exec -it healthai-redis-qa redis-cli

# Inside Redis, run:
# PING                  -- Should return PONG
# KEYS *                -- List all keys
# exit                  -- Quit
```

## 9. Monitor Container Resources

```powershell
# Check resource usage
docker stats healthai-auth-gateway-qa --no-stream

# Check all services
docker stats --no-stream
```

## 10. Comprehensive Test Script

Save this as `test-auth-gateway.ps1`:

```powershell
# ============================================
# AUTH GATEWAY - COMPREHENSIVE TEST SCRIPT
# ============================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Auth Gateway Testing" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Check if containers are running
Write-Host "[TEST 1] Checking if containers are running..." -ForegroundColor Yellow
$containers = docker ps --filter name=healthai --format "{{.Names}}"
if ($containers -match "healthai-auth-gateway-qa") {
    Write-Host "✓ Auth Gateway container is running" -ForegroundColor Green
} else {
    Write-Host "✗ Auth Gateway container is NOT running" -ForegroundColor Red
    exit 1
}

# Test 2: Check health endpoint
Write-Host ""
Write-Host "[TEST 2] Testing health endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri http://localhost:3004/api/health -UseBasicParsing -TimeoutSec 10
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Health endpoint is responding" -ForegroundColor Green
        Write-Host "  Response: $($response.Content)" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Health endpoint failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Check all pages
Write-Host ""
Write-Host "[TEST 3] Testing all pages..." -ForegroundColor Yellow
$pages = @{
    "Home" = "http://localhost:3004/"
    "Login" = "http://localhost:3004/login"
    "Forgot Password" = "http://localhost:3004/forgot-password"
    "Activate" = "http://localhost:3004/activate"
}

foreach ($page in $pages.GetEnumerator()) {
    try {
        $response = Invoke-WebRequest -Uri $page.Value -UseBasicParsing -TimeoutSec 5
        if ($response.StatusCode -eq 200) {
            Write-Host "✓ $($page.Key) page is accessible" -ForegroundColor Green
        }
    } catch {
        Write-Host "✗ $($page.Key) page failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test 4: Check database connection
Write-Host ""
Write-Host "[TEST 4] Testing database connection..." -ForegroundColor Yellow
try {
    $dbTest = docker exec healthai-postgres-qa pg_isready -U healthai
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ PostgreSQL is ready" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ PostgreSQL connection failed" -ForegroundColor Red
}

# Test 5: Check Redis connection
Write-Host ""
Write-Host "[TEST 5] Testing Redis connection..." -ForegroundColor Yellow
try {
    $redisTest = docker exec healthai-redis-qa redis-cli PING
    if ($redisTest -eq "PONG") {
        Write-Host "✓ Redis is responding" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ Redis connection failed" -ForegroundColor Red
}

# Test 6: Check logs for errors
Write-Host ""
Write-Host "[TEST 6] Checking logs for errors..." -ForegroundColor Yellow
$logs = docker logs healthai-auth-gateway-qa --tail 50 2>&1
$errors = $logs | Select-String -Pattern "error|Error|ERROR" -SimpleMatch
if ($errors.Count -eq 0) {
    Write-Host "✓ No errors found in logs" -ForegroundColor Green
} else {
    Write-Host "⚠ Found $($errors.Count) error(s) in logs" -ForegroundColor Yellow
    Write-Host "  Run 'docker logs healthai-auth-gateway-qa' to view details" -ForegroundColor Gray
}

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Test Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Auth Gateway is running at:" -ForegroundColor White
Write-Host "  http://localhost:3004" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful commands:" -ForegroundColor White
Write-Host "  docker logs -f healthai-auth-gateway-qa" -ForegroundColor Gray
Write-Host "  docker ps --filter name=healthai" -ForegroundColor Gray
Write-Host "  docker-compose -f docker-compose.qa.yml ps" -ForegroundColor Gray
Write-Host ""
```

## 11. Troubleshooting

### Container Not Running

```powershell
# Check why container stopped
docker ps -a --filter name=healthai-auth-gateway-qa

# View logs
docker logs healthai-auth-gateway-qa

# Restart container
docker start healthai-auth-gateway-qa
```

### Port Already in Use

```powershell
# Find what's using port 3004
netstat -ano | findstr :3004

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F

# Restart auth-gateway
docker restart healthai-auth-gateway-qa
```

### Database Connection Issues

```powershell
# Check if PostgreSQL is running
docker ps --filter name=postgres

# Check PostgreSQL logs
docker logs healthai-postgres-qa --tail 50

# Restart PostgreSQL
docker restart healthai-postgres-qa
```

### Redis Connection Issues

```powershell
# Check if Redis is running
docker ps --filter name=redis

# Check Redis logs
docker logs healthai-redis-qa --tail 50

# Restart Redis
docker restart healthai-redis-qa
```

## 12. Performance Testing

### Load Test with PowerShell

```powershell
# Simple load test - 100 requests
$count = 100
$successful = 0
$failed = 0

Write-Host "Running load test with $count requests..."

for ($i = 1; $i -le $count; $i++) {
    try {
        $response = Invoke-WebRequest -Uri http://localhost:3004/api/health -UseBasicParsing -TimeoutSec 5
        if ($response.StatusCode -eq 200) {
            $successful++
        }
    } catch {
        $failed++
    }

    if ($i % 10 -eq 0) {
        Write-Host "Progress: $i/$count requests completed"
    }
}

Write-Host ""
Write-Host "Results:"
Write-Host "  Successful: $successful" -ForegroundColor Green
Write-Host "  Failed: $failed" -ForegroundColor Red
Write-Host "  Success Rate: $([math]::Round(($successful/$count)*100, 2))%"
```

## 13. Stop and Clean Up

### Stop Services

```powershell
# Stop all services
docker-compose -f docker-compose.qa.yml stop

# Or stop individual service
docker stop healthai-auth-gateway-qa
```

### Remove Services

```powershell
# Remove containers (keeps data)
docker-compose -f docker-compose.qa.yml down

# Remove containers and volumes (deletes data)
docker-compose -f docker-compose.qa.yml down -v
```

### Restart Services

```powershell
# Start services again
docker-compose -f docker-compose.qa.yml up -d postgres redis auth-gateway

# Or use the deployment script
.\deploy-auth-gateway-auto.ps1
```

## 14. Next Steps

1. **Set up test users** in the database
2. **Test authentication flow** with real credentials
3. **Test MFA functionality** if enabled
4. **Test password reset flow** end-to-end
5. **Monitor performance** under load
6. **Set up monitoring** (optional: Prometheus, Grafana)

## Quick Reference

```powershell
# View logs
docker logs -f healthai-auth-gateway-qa

# Check status
docker ps --filter name=healthai

# Restart
docker restart healthai-auth-gateway-qa

# Stop all
docker-compose -f docker-compose.qa.yml stop

# Start all
docker-compose -f docker-compose.qa.yml up -d postgres redis auth-gateway

# Run tests
.\test-auth-gateway.ps1
```

---

**Happy Testing! 🚀**
