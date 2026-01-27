# Start Full Docker Deployment

## Quick Start

Run this command to deploy all services:

```powershell
docker-compose -f docker-compose.qa.yml up -d --build
```

**Expected Time**: 40-80 minutes for first build

## What This Does

Builds and starts all services:

1. PostgreSQL (Database)
2. Redis (Cache)
3. Auth Gateway (Port 3004)
4. Super Admin (Port 3000)
5. Tenant Portal (Port 3001)
6. Patient Portal (Port 3002)
7. Diagnostic Center (Port 3003)

## Monitor Progress

### Option 1: Watch Build Logs

```powershell
docker-compose -f docker-compose.qa.yml logs -f
```

### Option 2: Check Service Status

```powershell
# Run this every few minutes to see progress
docker-compose -f docker-compose.qa.yml ps
```

### Option 3: Check Docker Build Progress

```powershell
docker ps -a
```

## What to Expect

### Phase 1: Building (30-60 minutes)

You'll see output like:

```
[+] Building 1234.5s (45/120)
=> [super-admin deps 11/11] RUN npm install --legacy-peer-deps
=> [tenant-portal builder 8/8] RUN npx turbo build --filter=tenant-portal
```

### Phase 2: Starting (2-5 minutes)

```
[+] Running 7/7
✔ Container healthai-postgres-qa       Healthy
✔ Container healthai-redis-qa          Healthy
✔ Container healthai-auth-gateway-qa   Started
✔ Container healthai-super-admin-qa    Started
✔ Container healthai-tenant-qa         Started
✔ Container healthai-patient-qa        Started
✔ Container healthai-diagnostic-qa     Started
```

### Phase 3: Ready

All services will be accessible at their respective ports.

## If Build Fails

### Network Timeout Error

If you see "network aborted" or "ECONNRESET":

**Solution**: Build services one at a time:

```powershell
docker-compose -f docker-compose.qa.yml build super-admin
docker-compose -f docker-compose.qa.yml build tenant-portal
docker-compose -f docker-compose.qa.yml build patient-portal
docker-compose -f docker-compose.qa.yml build diagnostic-center

# Then start all
docker-compose -f docker-compose.qa.yml up -d
```

### Out of Memory

If Docker runs out of memory:

**Solution**: Increase Docker memory in Docker Desktop settings:

1. Open Docker Desktop
2. Settings → Resources
3. Increase Memory to at least 8GB
4. Apply & Restart

### Disk Space

If you run out of disk space:

**Solution**: Clean up Docker:

```powershell
docker system prune -a
```

## Check If Services Are Running

```powershell
# Check all services
docker-compose -f docker-compose.qa.yml ps

# Check specific service
docker ps --filter name=healthai-super-admin-qa

# View logs
docker logs healthai-super-admin-qa
```

## Access Services

Once deployment is complete:

- **Super Admin**: http://localhost:3000
- **Tenant Portal**: http://localhost:3001
- **Patient Portal**: http://localhost:3002
- **Diagnostic Center**: http://localhost:3003
- **Auth Gateway**: http://localhost:3004

## Stop Services

```powershell
docker-compose -f docker-compose.qa.yml stop
```

## Remove Services

```powershell
docker-compose -f docker-compose.qa.yml down
```

## Restart Services

```powershell
docker-compose -f docker-compose.qa.yml restart
```

## Tips for Faster Builds

1. **First build is slow** - Subsequent builds are much faster (5-10 minutes)
2. **Build during off-hours** - Less network congestion
3. **Use Docker layer caching** - Don't clean Docker cache between builds
4. **Build one service at a time** - If network is unstable

## Summary

**Command to run**:

```powershell
docker-compose -f docker-compose.qa.yml up -d --build
```

**Time required**: 40-80 minutes (first time)

**What to do**: Let it run in the background, check progress occasionally with `docker-compose -f docker-compose.qa.yml ps`

**When done**: All services will be accessible at their respective URLs

---

**Ready to start?** Just run the command above and wait for the build to complete!
