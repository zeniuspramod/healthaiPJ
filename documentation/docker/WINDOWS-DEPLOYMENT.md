# Auth Gateway - Windows Deployment Guide

## Prerequisites

1. **Docker Desktop for Windows**
   - Download from: https://www.docker.com/products/docker-desktop
   - Ensure Docker is running (check system tray)

2. **PowerShell**
   - Windows PowerShell 5.1+ or PowerShell 7+
   - Run as Administrator for first-time setup

## Step-by-Step Deployment

### Step 1: Verify Prerequisites

Open PowerShell and run:

```powershell
.\docker\test-deployment.ps1
```

This will check:

- Docker installation
- Docker running status
- .env file existence
- Required environment variables
- Dockerfile presence

### Step 2: Configure Environment

If `.env` file doesn't exist, create it:

```powershell
Copy-Item .env.example .env
notepad .env
```

Edit the following required variables:

```env
MANAGEMENT_DATABASE_URL=postgresql://user:password@host:5432/database?schema=public
SESSION_SECRET=your-secure-session-secret-min-32-chars
NEXTAUTH_SECRET=your-secure-nextauth-secret-min-32-chars
JWT_SECRET=your-secure-jwt-secret-base64-32-bytes
```

### Step 3: Create Docker Network (First Time Only)

```powershell
docker network create healthai-network
```

If network already exists, you'll see an error - that's okay!

### Step 4: Deploy Auth Gateway

```powershell
.\docker\deploy-auth-gateway.ps1
```

The script will:

1. Build the Docker image
2. Stop any existing container
3. Start a new container
4. Display status and logs

### Step 5: Verify Deployment

**Check container status:**

```powershell
docker ps --filter name=healthai-auth-gateway
```

**View logs:**

```powershell
docker logs -f healthai-auth-gateway
```

**Test health endpoint:**

```powershell
curl http://localhost:3004/api/health
```

Or open in browser: http://localhost:3004/api/health

**Access login page:**
Open browser: http://localhost:3004/login

## Common Issues and Solutions

### Issue 1: "Docker is not running"

**Solution:**

1. Open Docker Desktop from Start Menu
2. Wait for Docker to start (whale icon in system tray)
3. Run deployment script again

### Issue 2: "Port 3004 is already in use"

**Solution:**

```powershell
# Find process using port 3004
netstat -ano | findstr :3004

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F

# Or stop the existing container
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway
```

### Issue 3: "Network healthai-network not found"

**Solution:**

```powershell
docker network create healthai-network
```

### Issue 4: "Cannot connect to database"

**Solution:**

1. Verify database is running
2. Check `MANAGEMENT_DATABASE_URL` in .env
3. Test connection:

```powershell
# If using PostgreSQL locally
psql -h localhost -U postgres -d healthai_super_admin
```

### Issue 5: "Build failed" or "Module not found"

**Solution:**

```powershell
# Clean Docker cache
docker system prune -a

# Rebuild
.\docker\deploy-auth-gateway.ps1
```

### Issue 6: "Execution Policy" Error

**Solution:**

```powershell
# Run PowerShell as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Then run deployment script
.\docker\deploy-auth-gateway.ps1
```

## Container Management

### View Logs

```powershell
# Follow logs (Ctrl+C to exit)
docker logs -f healthai-auth-gateway

# Last 100 lines
docker logs --tail 100 healthai-auth-gateway

# Logs since specific time
docker logs --since 2026-01-19T12:00:00 healthai-auth-gateway
```

### Restart Container

```powershell
docker restart healthai-auth-gateway
```

### Stop Container

```powershell
docker stop healthai-auth-gateway
```

### Start Container

```powershell
docker start healthai-auth-gateway
```

### Remove Container

```powershell
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway
```

### View Container Stats

```powershell
docker stats healthai-auth-gateway
```

### Access Container Shell

```powershell
docker exec -it healthai-auth-gateway sh
```

## Updating to Latest Version

```powershell
# Pull latest code
git pull origin main

# Stop and remove old container
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway

# Remove old image
docker rmi healthai-auth-gateway:latest

# Deploy new version
.\docker\deploy-auth-gateway.ps1
```

## Backup and Restore

### Backup Container Configuration

```powershell
docker inspect healthai-auth-gateway > auth-gateway-config.json
```

### Export Container

```powershell
docker export healthai-auth-gateway > auth-gateway-backup.tar
```

### Save Image

```powershell
docker save healthai-auth-gateway:latest -o auth-gateway-image.tar
```

### Load Image

```powershell
docker load -i auth-gateway-image.tar
```

## Performance Monitoring

### View Resource Usage

```powershell
docker stats healthai-auth-gateway --no-stream
```

### View Container Processes

```powershell
docker top healthai-auth-gateway
```

### Inspect Container

```powershell
docker inspect healthai-auth-gateway
```

## Cleanup

### Remove Stopped Containers

```powershell
docker container prune
```

### Remove Unused Images

```powershell
docker image prune -a
```

### Remove Unused Networks

```powershell
docker network prune
```

### Complete Cleanup (WARNING: Removes all unused Docker resources)

```powershell
docker system prune -a --volumes
```

## Integration with Other Services

### Deploy Full Stack with Docker Compose

```powershell
# Deploy all services
docker-compose -f docker-compose.qa.yml up -d

# Deploy only auth-gateway
docker-compose -f docker-compose.qa.yml up -d auth-gateway

# View logs
docker-compose -f docker-compose.qa.yml logs -f auth-gateway

# Stop all services
docker-compose -f docker-compose.qa.yml down
```

## Troubleshooting Commands

```powershell
# Check Docker version
docker --version

# Check Docker info
docker info

# List all containers
docker ps -a

# List all images
docker images

# List all networks
docker network ls

# Inspect network
docker network inspect healthai-network

# Check container logs for errors
docker logs healthai-auth-gateway 2>&1 | Select-String -Pattern "error|Error|ERROR"

# Test network connectivity
docker exec healthai-auth-gateway ping -c 3 postgres
docker exec healthai-auth-gateway ping -c 3 redis
```

## Environment Variables Reference

| Variable                  | Required | Description                         | Example                               |
| ------------------------- | -------- | ----------------------------------- | ------------------------------------- |
| `MANAGEMENT_DATABASE_URL` | Yes      | PostgreSQL connection string        | `postgresql://user:pass@host:5432/db` |
| `SESSION_SECRET`          | Yes      | Session encryption key (32+ chars)  | `your-secure-secret-here`             |
| `NEXTAUTH_SECRET`         | Yes      | NextAuth.js secret (32+ chars)      | `your-nextauth-secret-here`           |
| `NEXTAUTH_URL`            | No       | Auth gateway URL                    | `http://localhost:3004`               |
| `JWT_SECRET`              | Yes      | JWT token secret (base64, 32 bytes) | `base64-encoded-secret`               |
| `REDIS_HOST`              | No       | Redis hostname                      | `redis` or `localhost`                |
| `REDIS_PORT`              | No       | Redis port                          | `6379`                                |
| `REDIS_PASSWORD`          | No       | Redis password                      | `your-redis-password`                 |

## Security Best Practices

1. **Never commit .env file to version control**

   ```powershell
   # Add to .gitignore
   echo ".env" >> .gitignore
   ```

2. **Use strong secrets**

   ```powershell
   # Generate random secret (32 bytes)
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```

3. **Restrict container resources**

   ```powershell
   docker update --memory="512m" --cpus="1.0" healthai-auth-gateway
   ```

4. **Regular updates**
   - Keep Docker Desktop updated
   - Update base images regularly
   - Apply security patches

## Support

For additional help:

- Check logs: `docker logs healthai-auth-gateway`
- Review [AUTH-GATEWAY-DEPLOYMENT.md](./AUTH-GATEWAY-DEPLOYMENT.md)
- Test prerequisites: `.\docker\test-deployment.ps1`
- Contact development team

## Quick Reference

```powershell
# Deploy
.\docker\deploy-auth-gateway.ps1

# Test prerequisites
.\docker\test-deployment.ps1

# View logs
docker logs -f healthai-auth-gateway

# Restart
docker restart healthai-auth-gateway

# Health check
curl http://localhost:3004/api/health

# Access login
start http://localhost:3004/login
```
